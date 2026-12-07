import logging
import json
import requests
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks

from sqlalchemy.orm import Session
from app.db.database import get_db
from app.models.users import User
from app.models.posts import Post
from app.models.ai_generated_content import AIGeneratedContent
from app.models.published_posts import PublishedPost
from app.models.publishing_logs import PublishingLog
from app.models.scheduled_posts import ScheduledPost
from app.schemas.posts import (
    PostCreate,
    PostGenerate,
    PostResponse,
    PostSchedule,
    PostPublish,
    PostUpdate
)
from app.schemas.published_posts import PublishedPostDetail
from app.core.security import get_current_user, require_n8n_secret
from app.core.config import settings
from app.services.media_processor import MediaProcessor
from app.services.openai_service import OpenAIService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/posts", tags=["Posts"])


@router.get("/", response_model=List[PostResponse])
def get_posts(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all posts for the currently authenticated user."""
    posts = db.query(Post).filter(Post.user_id == current_user.id).all()
    return posts


@router.get("/scheduled/due", dependencies=[Depends(require_n8n_secret)])
def get_due_scheduled_posts(db: Session = Depends(get_db)):
    """Fetch due scheduled posts for n8n cron worker."""
    now = datetime.now(timezone.utc)
    due_posts = (
        db.query(ScheduledPost)
        .filter(ScheduledPost.status == "pending", ScheduledPost.scheduled_time <= now)
        .all()
    )
    results = []
    for sp in due_posts:
        sp.status = "processing"
        results.append({
            "id": sp.id,
            "post_id": sp.post_id,
            "platform": sp.platform
        })
    db.commit()
    return results


@router.get("/published", response_model=List[PublishedPostDetail])
def get_published_posts(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Real publishing status per platform (pending/success/failed) for the Logs dashboard."""
    rows = (
        db.query(PublishedPost, Post.title)
        .join(Post, PublishedPost.post_id == Post.id)
        .filter(Post.user_id == current_user.id)
        .order_by(PublishedPost.published_at.desc())
        .all()
    )

    results = []
    for pub, title in rows:
        latest_log = (
            db.query(PublishingLog)
            .filter(PublishingLog.published_post_id == pub.id)
            .order_by(PublishingLog.created_at.desc())
            .first()
        )
        results.append(
            PublishedPostDetail(
                id=pub.id,
                post_id=pub.post_id,
                title=title,
                platform=pub.platform,
                status=pub.status,
                platform_url=pub.platform_url,
                published_at=pub.published_at,
                response_message=latest_log.response_message if latest_log else None,
                status_code=latest_log.status_code if latest_log else None,
            )
        )
    return results


@router.get("/{post_id}", response_model=PostResponse)
def get_post(post_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific post."""
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@router.post("/upload", response_model=PostResponse)
def upload_post(
    post_data: PostCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """
    Create a new post campaign. 
    (In a real app, this would handle multipart form data for file uploads. 
    Here we expect the media_url to be provided if it's already uploaded.)
    """
    processor = MediaProcessor()
    
    # Simulate processing the media
    media_analysis = processor.process_media(
        file_path=post_data.media_url or "placeholder.jpg", 
        media_type=post_data.content_type
    )

    new_post = Post(
        user_id=current_user.id,
        title=post_data.title,
        original_caption=post_data.original_caption,
        media_url=post_data.media_url,
        content_type=post_data.content_type,
        media_type=post_data.content_type,
        media_summary=media_analysis.get("media_summary"),
        media_tags=json.dumps(media_analysis.get("media_tags", [])),
        transcript=media_analysis.get("transcript"),
        status="draft"
    )
    
    db.add(new_post)
    db.commit()
    db.refresh(new_post)
    
    return new_post


@router.post("/{post_id}/generate")
def generate_ai_content(
    post_id: int,
    generate_data: PostGenerate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generate platform-specific AI captions for a post."""
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    ai_service = OpenAIService()
    
    # Parse existing tags if they exist
    media_tags = []
    if post.media_tags:
        try:
            media_tags = json.loads(post.media_tags)
        except Exception:
            pass
            
    media_analysis = {
        "summary": post.media_summary,
        "tags": media_tags,
        "transcript": post.transcript
    }
    
    # Generate content using the new free local format
    generated_content = ai_service.generate_copy_for_platforms(
        title=generate_data.title,
        caption=generate_data.caption,
        media_analysis=media_analysis,
        platforms=generate_data.platforms or ["instagram", "twitter", "linkedin", "tiktok"],
        tone=generate_data.tone
    )
    
    # Save to database
    # First, clear existing ones for these platforms
    db.query(AIGeneratedContent).filter(
        AIGeneratedContent.post_id == post.id,
        AIGeneratedContent.platform.in_(generated_content["platforms"])
    ).delete(synchronize_session=False)
    
    # Then add the new ones
    for platform, caption in generated_content["captions"].items():
        ai_content = AIGeneratedContent(
            post_id=post.id,
            platform=platform,
            generated_caption=caption,
            hashtags=" ".join(generated_content["hashtags"]),
            recommended_time=None # In a real scenario, parse the string to datetime
        )
        db.add(ai_content)
        
    db.commit()
    return generated_content


def trigger_n8n_publish(webhook_url: str, payload: dict):
    """Background task to trigger n8n."""
    try:
        logger.info(f"Sending webhook to {webhook_url}")
        response = requests.post(webhook_url, json=payload, timeout=10)
        logger.info(f"n8n webhook response: {response.status_code}")
    except Exception as e:
        logger.error(f"Failed to trigger n8n webhook: {e}")


@router.post("/{post_id}/publish")
def publish_post(
    post_id: int, 
    publish_data: PostPublish,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Publish post to selected platforms immediately via n8n automation."""
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    # Get captions
    captions = {}
    ai_contents = db.query(AIGeneratedContent).filter(
        AIGeneratedContent.post_id == post.id,
        AIGeneratedContent.platform.in_(publish_data.platforms)
    ).all()
    
    for content in ai_contents:
        captions[content.platform] = content.generated_caption
        
    # Fallback to original caption for platforms missing AI content (manual mode)
    for platform in publish_data.platforms:
        if platform not in captions:
            if post.original_caption:
                captions[platform] = post.original_caption
            else:
                raise HTTPException(status_code=400, detail=f"No AI content or manual caption found for {platform}")

    # Create published post records with 'pending' status
    for platform in publish_data.platforms:
        pub_post = PublishedPost(
            post_id=post.id,
            platform=platform,
            status="pending"
        )
        db.add(pub_post)
        
    db.commit()
    
    # Trigger n8n webhook
    webhook_payload = {
        "post_id": post.id,
        "media_url": post.media_url,
        "platforms": publish_data.platforms,
        "captions": captions
    }
    
    background_tasks.add_task(
        trigger_n8n_publish, 
        settings.N8N_WEBHOOK_URL_PUBLISH, 
        webhook_payload
    )

    return {"message": "Publishing initiated", "platforms": publish_data.platforms}


@router.post("/{post_id}/schedule")
def schedule_post(
    post_id: int, 
    schedule_data: PostSchedule,
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Schedule a post for multiple platforms."""
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    for platform in schedule_data.platforms:
        sched = ScheduledPost(
            post_id=post.id,
            platform=platform,
            scheduled_time=schedule_data.publish_at,
            status="pending"
        )
        db.add(sched)
        
    post.status = "scheduled"
    db.commit()
    
    return {"message": "Post scheduled successfully", "platforms": schedule_data.platforms, "time": schedule_data.publish_at}


@router.put("/{post_id}", response_model=PostResponse)
def update_post(
    post_id: int, 
    update_data: PostUpdate,
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Update a post."""
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(post, key, value)
        
    db.commit()
    db.refresh(post)
    return post


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(
    post_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Delete a post."""
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    db.delete(post)
    db.commit()
    return None
