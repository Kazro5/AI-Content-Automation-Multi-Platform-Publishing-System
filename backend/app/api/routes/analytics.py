from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.users import User
from app.models.posts import Post
from app.models.analytics import Analytics
from app.models.published_posts import PublishedPost
from app.schemas.analytics import AnalyticsResponse
from app.core.security import get_current_user, require_n8n_secret

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/collect", dependencies=[Depends(require_n8n_secret)])
def get_published_posts_for_analytics(db: Session = Depends(get_db)):
    """Fetch published posts for n8n analytics collector cron worker."""
    posts = db.query(PublishedPost).filter(PublishedPost.status == "success").all()
    return [{"id": p.id} for p in posts]


@router.get("/", response_model=List[AnalyticsResponse])
def get_user_analytics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get analytics for all published posts of the current user."""
    # Join Analytics with PublishedPost and Post to filter by user_id
    analytics = (
        db.query(Analytics)
        .join(PublishedPost)
        .join(Post, PublishedPost.post_id == Post.id)
        .filter(Post.user_id == current_user.id)
        .all()
    )
    return analytics


@router.get("/{published_post_id}", response_model=AnalyticsResponse)
def get_analytics_for_post(
    published_post_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Get analytics for a specific published post."""
    analytics = (
        db.query(Analytics)
        .join(PublishedPost)
        .join(Post, PublishedPost.post_id == Post.id)
        .filter(
            Analytics.published_post_id == published_post_id,
            Post.user_id == current_user.id
        )
        .first()
    )
    
    if not analytics:
        raise HTTPException(status_code=404, detail="Analytics not found for this post")
        
    return analytics
