from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any


class PostBase(BaseModel):
    title: Optional[str] = None
    original_caption: Optional[str] = None
    media_url: Optional[str] = None
    content_type: Optional[str] = None  # 'image', 'video', 'text'
    status: Optional[str] = "draft"


class PostCreate(PostBase):
    """Used when uploading new content."""
    pass


class PostGenerate(BaseModel):
    """Used to trigger AI caption generation for a post."""
    title: str
    caption: str
    media_url: Optional[str] = None
    platforms: Optional[List[str]] = None
    tone: Optional[str] = "professional"


class PostUpdate(BaseModel):
    title: Optional[str] = None
    original_caption: Optional[str] = None
    media_url: Optional[str] = None
    content_type: Optional[str] = None
    status: Optional[str] = None


class PostResponse(PostBase):
    id: int
    user_id: int
    media_type: Optional[str] = None
    media_summary: Optional[str] = None
    media_tags: Optional[str] = None  # JSON-serialized list
    transcript: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PostPublish(BaseModel):
    """Used when publishing to platforms."""
    platforms: List[str]


class PostSchedule(BaseModel):
    """Used when scheduling a post."""
    platforms: List[str]
    publish_at: datetime


class AIGenerateResponse(BaseModel):
    """Response format from the AI generation endpoint."""
    platforms: List[str]
    captions: Dict[str, str]
    hashtags: List[str]
    category: str
    recommended_times: Dict[str, str]
