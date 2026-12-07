from pydantic import BaseModel, ConfigDict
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

    model_config = ConfigDict(from_attributes=True)


class PublishedPostDetail(BaseModel):
    """Used by the dashboard Logs page to show real publishing status per platform."""
    id: int
    post_id: int
    title: Optional[str] = None
    platform: str
    status: str  # 'pending', 'success', 'failed'
    platform_url: Optional[str] = None
    published_at: datetime
    response_message: Optional[str] = None
    status_code: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)
