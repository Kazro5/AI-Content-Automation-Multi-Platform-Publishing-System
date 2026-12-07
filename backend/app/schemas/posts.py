from datetime import datetime, timezone
from typing import Annotated, Dict, List, Literal, Optional

from pydantic import AfterValidator, AwareDatetime, BaseModel, ConfigDict, Field

SUPPORTED_PLATFORMS = ("instagram", "tiktok", "twitter/x", "twitter", "x", "linkedin", "facebook")


def _normalise_platform(value: str) -> str:
    value = value.strip().lower()
    if value not in SUPPORTED_PLATFORMS:
        raise ValueError(f"Unsupported platform. Use one of: {', '.join(SUPPORTED_PLATFORMS)}")
    return value


Platform = Annotated[str, AfterValidator(_normalise_platform)]
PlatformList = Annotated[
    List[Platform],
    Field(min_length=1),
    AfterValidator(lambda items: list(dict.fromkeys(items))),
]
Captions = Dict[Platform, Annotated[str, Field(min_length=1, max_length=10_000)]]
ContentType = Literal["image", "video", "text"]
Title = Annotated[str, Field(max_length=255)]
Caption = Annotated[str, Field(max_length=10_000)]
MediaUrl = Annotated[str, Field(max_length=2048)]


class PostBase(BaseModel):
    title: Optional[str] = None
    original_caption: Optional[str] = None
    media_url: Optional[str] = None
    content_type: Optional[str] = None  # 'image', 'video', 'text'
    status: Optional[str] = "draft"


class PostCreate(PostBase):
    """Used when uploading new content."""
    title: Optional[Title] = None
    original_caption: Optional[Caption] = None
    media_url: Optional[MediaUrl] = None
    content_type: ContentType = "text"


class PostGenerate(BaseModel):
    """Used to trigger AI caption generation for a post."""
    title: Title
    caption: Caption
    media_url: Optional[MediaUrl] = None
    platforms: Optional[PlatformList] = None
    tone: Optional[str] = Field(default="professional", max_length=50)


class PostUpdate(BaseModel):
    title: Optional[Title] = None
    original_caption: Optional[Caption] = None
    media_url: Optional[MediaUrl] = None
    content_type: Optional[ContentType] = None
    status: Optional[Literal["draft", "scheduled", "published"]] = None


class PostResponse(PostBase):
    id: int
    user_id: int
    media_type: Optional[str] = None
    media_summary: Optional[str] = None
    media_tags: Optional[str] = None  # JSON-serialized list
    transcript: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PostPublish(BaseModel):
    """Used when publishing to platforms."""
    platforms: PlatformList
    # Captions the user reviewed or edited; they replace the stored ones.
    captions: Optional[Captions] = None


class PostSchedule(PostPublish):
    """Used when scheduling a post. The time must include a timezone."""
    publish_at: Annotated[AwareDatetime, AfterValidator(lambda d: d.astimezone(timezone.utc))]


class AIGenerateResponse(BaseModel):
    """Response format from the AI generation endpoint."""
    platforms: List[str]
    captions: Dict[str, str]
    hashtags: List[str]
    category: str
    recommended_times: Dict[str, str]
