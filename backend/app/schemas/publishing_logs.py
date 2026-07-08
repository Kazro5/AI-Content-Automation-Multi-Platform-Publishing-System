from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class PublishingLogBase(BaseModel):
    action: str  # e.g., 'n8n_webhook_trigger', 'api_call'
    response_message: Optional[str] = None
    status_code: Optional[int] = None

class PublishingLogCreate(PublishingLogBase):
    published_post_id: int

class PublishingLogResponse(PublishingLogBase):
    id: int
    published_post_id: int
    created_at: datetime

    class Config:
        from_attributes = True
