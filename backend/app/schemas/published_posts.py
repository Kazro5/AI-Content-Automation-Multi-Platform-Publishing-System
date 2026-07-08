from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class PublishedPostBase(BaseModel):
    platform_post_id: Optional[str] = None
    platform_url: Optional[str] = None
    status: str  # 'success', 'failed'

class PublishedPostCreate(PublishedPostBase):
    post_id: int
    social_account_id: int

class PublishedPostUpdate(BaseModel):
    platform_post_id: Optional[str] = None
    platform_url: Optional[str] = None
    status: Optional[str] = None

class PublishedPostResponse(PublishedPostBase):
    id: int
    post_id: int
    social_account_id: int
    published_at: datetime

    class Config:
        from_attributes = True
