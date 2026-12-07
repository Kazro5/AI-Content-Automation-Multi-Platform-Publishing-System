from pydantic import BaseModel, ConfigDict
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

    model_config = ConfigDict(from_attributes=True)
