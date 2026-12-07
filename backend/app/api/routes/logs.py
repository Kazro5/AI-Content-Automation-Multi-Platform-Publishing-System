from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.users import User
from app.models.posts import Post
from app.models.publishing_logs import PublishingLog
from app.models.published_posts import PublishedPost
from app.schemas.publishing_logs import PublishingLogResponse
from app.core.security import get_current_user

router = APIRouter(prefix="/logs", tags=["Logs"])


@router.get("/", response_model=List[PublishingLogResponse])
def get_user_logs(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get publishing logs for all posts of the current user."""
    logs = (
        db.query(PublishingLog)
        .join(PublishedPost)
        .join(Post, PublishedPost.post_id == Post.id)
        .filter(Post.user_id == current_user.id)
        .order_by(PublishingLog.created_at.desc())
        .all()
    )
    return logs
