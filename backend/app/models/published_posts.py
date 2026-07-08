from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.db.database import Base


class PublishedPost(Base):
    __tablename__ = "published_posts"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("posts.id", ondelete="CASCADE"), nullable=False)
    social_account_id = Column(
        Integer,
        ForeignKey("social_accounts.id", ondelete="SET NULL"),
        nullable=True,
    )
    platform = Column(String(50), nullable=False)
    platform_post_id = Column(String(255), nullable=True)
    platform_url = Column(Text, nullable=True)
    status = Column(String(50), nullable=False)  # 'success', 'failed', 'pending'
    published_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    post = relationship("Post", back_populates="published_posts")
    social_account = relationship("SocialAccount", back_populates="published_posts")
    logs = relationship("PublishingLog", back_populates="published_post", cascade="all, delete-orphan")
    analytics = relationship("Analytics", back_populates="published_post", uselist=False, cascade="all, delete-orphan")
