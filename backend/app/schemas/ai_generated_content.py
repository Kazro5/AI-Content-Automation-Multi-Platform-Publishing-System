from pydantic import BaseModel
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

    class Config:
        from_attributes = True
