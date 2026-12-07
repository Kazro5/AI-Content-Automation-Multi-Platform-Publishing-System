from typing import Literal, Optional

from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import require_n8n_secret
from app.db.database import get_db
from app.models.posts import Post
from app.models.published_posts import PublishedPost
from app.models.publishing_logs import PublishingLog
from app.models.analytics import Analytics
from app.schemas.posts import Platform

router = APIRouter(
    prefix="/webhooks",
    tags=["Webhooks"],
    dependencies=[Depends(require_n8n_secret)],
)


class PublishResultPayload(BaseModel):
    post_id: int
    platform: Platform
    status: Literal["success", "failed"]
    # Shown as a link in the dashboard, so only web addresses are accepted.
    post_url: Optional[str] = Field(default=None, max_length=2048, pattern=r"^https?://")
    error_message: Optional[str] = Field(default=None, max_length=2000)


class AnalyticsUpdatePayload(BaseModel):
    published_post_id: int
    likes: int = Field(default=0, ge=0)
    comments: int = Field(default=0, ge=0)
    shares: int = Field(default=0, ge=0)
    views: int = Field(default=0, ge=0)


@router.post("/publish-result")
def n8n_publish_callback(payload: PublishResultPayload, db: Session = Depends(get_db)):
    """Webhook callback triggered by n8n after a publishing attempt finishes."""
    if db.get(Post, payload.post_id) is None:
        raise HTTPException(status_code=404, detail="Post not found")

    # Find the pending published post
    pub_post = (
        db.query(PublishedPost)
        .filter(
            PublishedPost.post_id == payload.post_id,
            PublishedPost.platform == payload.platform,
            PublishedPost.status == "pending",
        )
        .first()
    )

    if pub_post:
        pub_post.status = payload.status
        pub_post.platform_url = payload.post_url
        if payload.status == "success":
            # Initialize analytics for successful post
            analytics = Analytics(published_post_id=pub_post.id)
            db.add(analytics)
    else:
        # If no pending post found, create one
        pub_post = PublishedPost(
            post_id=payload.post_id,
            platform=payload.platform,
            status=payload.status,
            platform_url=payload.post_url,
        )
        db.add(pub_post)
        db.flush()
        if payload.status == "success":
            analytics = Analytics(published_post_id=pub_post.id)
            db.add(analytics)

    # Log the action
    log = PublishingLog(
        published_post_id=pub_post.id,
        action="n8n_publish",
        response_message=payload.error_message or (
            "Published successfully" if payload.status == "success" else "Publishing failed"
        ),
        status_code=200 if payload.status == "success" else 500,
    )
    db.add(log)
    db.commit()

    return {"message": "Webhook processed"}


@router.put("/analytics")
def n8n_analytics_callback(payload: AnalyticsUpdatePayload, db: Session = Depends(get_db)):
    """Webhook callback triggered by n8n cron job to update metrics."""
    analytics = db.query(Analytics).filter(Analytics.published_post_id == payload.published_post_id).first()
    
    if analytics:
        analytics.likes = payload.likes
        analytics.comments = payload.comments
        analytics.shares = payload.shares
        analytics.views = payload.views
        db.commit()
        return {"message": "Analytics updated"}

    raise HTTPException(status_code=404, detail="Analytics record not found")
