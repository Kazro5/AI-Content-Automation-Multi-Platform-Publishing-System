from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.db.database import Base


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=True)
    original_caption = Column(Text, nullable=True)
    media_url = Column(Text, nullable=True)
    content_type = Column(String(50), nullable=True)   # 'image', 'video', 'text'
    media_type = Column(Text, nullable=True)            # 'image', 'video', 'text'
    media_summary = Column(Text, nullable=True)
    media_tags = Column(Text, nullable=True)            # JSON-serialized list of tags
    transcript = Column(Text, nullable=True)
    status = Column(String(50), default="draft")        # 'draft', 'scheduled', 'published'
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="posts")
    ai_contents = relationship("AIGeneratedContent", back_populates="post", cascade="all, delete-orphan")
    published_posts = relationship("PublishedPost", back_populates="post", cascade="all, delete-orphan")
    scheduled_posts = relationship("ScheduledPost", back_populates="post", cascade="all, delete-orphan")
