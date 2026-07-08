from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.db.database import Base

class AIGeneratedContent(Base):
    __tablename__ = "ai_generated_content"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("posts.id", ondelete="CASCADE"), nullable=False)
    platform = Column(String(50), nullable=False)  # e.g., 'Instagram', 'Twitter/X', etc.
    generated_caption = Column(Text, nullable=False)
    hashtags = Column(Text, nullable=True)
    recommended_time = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    post = relationship("Post", back_populates="ai_contents")
