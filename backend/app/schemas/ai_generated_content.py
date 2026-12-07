from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional

class AIGeneratedContentBase(BaseModel):
    platform: str
    generated_caption: str
    hashtags: Optional[str] = None
    recommended_time: Optional[datetime] = None

class AIGeneratedContentCreate(AIGeneratedContentBase):
    post_id: int

class AIGeneratedContentUpdate(BaseModel):
    generated_caption: Optional[str] = None
    hashtags: Optional[str] = None
    recommended_time: Optional[datetime] = None

class AIGeneratedContentResponse(AIGeneratedContentBase):
    id: int
    post_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
