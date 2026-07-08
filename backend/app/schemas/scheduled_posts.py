from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class ScheduledPostCreate(BaseModel):
    post_id: int
    platform: str
    scheduled_time: datetime


class ScheduledPostResponse(BaseModel):
    id: int
    post_id: int
    platform: str
    scheduled_time: datetime
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class ScheduledPostUpdate(BaseModel):
    scheduled_time: Optional[datetime] = None
    status: Optional[str] = None
