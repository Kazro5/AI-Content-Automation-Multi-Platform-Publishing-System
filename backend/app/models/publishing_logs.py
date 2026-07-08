from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.db.database import Base

class PublishingLog(Base):
    __tablename__ = "publishing_logs"

    id = Column(Integer, primary_key=True, index=True)
    published_post_id = Column(Integer, ForeignKey("published_posts.id", ondelete="CASCADE"), nullable=False)
    action = Column(String(100), nullable=False)  # e.g., 'n8n_webhook_trigger', 'api_call'
    response_message = Column(Text, nullable=True)  # Response details or error payloads
    status_code = Column(Integer, nullable=True)     # HTTP status code (200, 400, 403, etc.)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    published_post = relationship("PublishedPost", back_populates="logs")
