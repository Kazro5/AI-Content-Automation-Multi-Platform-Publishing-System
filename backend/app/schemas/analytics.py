from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class AnalyticsResponse(BaseModel):
    id: int
    published_post_id: int
    likes: int = 0
    comments: int = 0
    shares: int = 0
    views: int = 0
    last_updated: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class AnalyticsUpdate(BaseModel):
    likes: Optional[int] = None
    comments: Optional[int] = None
    shares: Optional[int] = None
    views: Optional[int] = None
