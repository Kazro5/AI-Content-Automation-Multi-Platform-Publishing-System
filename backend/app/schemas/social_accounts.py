from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional

class SocialAccountBase(BaseModel):
    platform: str
    platform_user_id: str

class SocialAccountCreate(SocialAccountBase):
    access_token: str
    refresh_token: Optional[str] = None
    token_expiry: Optional[datetime] = None

class SocialAccountUpdate(BaseModel):
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_expiry: Optional[datetime] = None

class SocialAccountResponse(SocialAccountBase):
    id: int
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
