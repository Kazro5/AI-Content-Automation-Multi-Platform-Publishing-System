"""Publishing logic shared by "publish now" and scheduled publishing."""
import logging
from typing import Dict, List, Optional

import requests
from fastapi import BackgroundTasks
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import SessionLocal
from app.models.ai_generated_content import AIGeneratedContent
from app.models.posts import Post
from app.models.published_posts import PublishedPost
from app.models.publishing_logs import PublishingLog

logger = logging.getLogger(__name__)


class MissingCaption(Exception):
    def __init__(self, platform: str):
        super().__init__(f"No AI content or manual caption found for {platform}")


def save_captions(db: Session, post: Post, captions: Dict[str, str]) -> None:
    """Store captions the user reviewed or edited, replacing earlier versions."""
    for platform, caption in captions.items():
        db.query(AIGeneratedContent).filter(
            AIGeneratedContent.post_id == post.id,
            AIGeneratedContent.platform == platform,
        ).delete(synchronize_session=False)
        db.add(AIGeneratedContent(post_id=post.id, platform=platform, generated_caption=caption))
    db.flush()


def _captions_for(db: Session, post: Post, platforms: List[str]) -> Dict[str, str]:
    contents = db.query(AIGeneratedContent).filter(
        AIGeneratedContent.post_id == post.id,
        AIGeneratedContent.platform.in_(platforms),
    ).all()
    captions = {content.platform: content.generated_caption for content in contents}

    for platform in platforms:
        if platform not in captions:
            if not post.original_caption:
                raise MissingCaption(platform)
            captions[platform] = post.original_caption
    return captions


def queue_publish(
    db: Session, post: Post, platforms: List[str], background_tasks: BackgroundTasks
) -> None:
    """Create 'pending' records and hand the post to n8n after the response is sent.

    The caller is responsible for committing the session.
    """
    captions = _captions_for(db, post, platforms)

    records = [PublishedPost(post_id=post.id, platform=p, status="pending") for p in platforms]
    db.add_all(records)
    db.flush()

    payload = {
        "post_id": post.id,
        "media_url": post.media_url,
        "platforms": platforms,
        "captions": captions,
    }
    background_tasks.add_task(trigger_n8n_publish, payload, [r.id for r in records])


def mark_failed(published_ids: List[int], message: str, status_code: Optional[int]) -> None:
    """Fail records that are still pending, so they do not stay pending forever."""
    db = SessionLocal()
    try:
        records = db.query(PublishedPost).filter(
            PublishedPost.id.in_(published_ids), PublishedPost.status == "pending"
        ).all()
        for record in records:
            record.status = "failed"
            db.add(PublishingLog(
                published_post_id=record.id,
                action="n8n_webhook_trigger",
                response_message=message,
                status_code=status_code,
            ))
        db.commit()
    finally:
        db.close()


def trigger_n8n_publish(payload: dict, published_ids: List[int]) -> None:
    """Background task: send the publish request to the n8n webhook."""
    headers = {}
    if settings.N8N_SHARED_SECRET:
        headers["X-Webhook-Secret"] = settings.N8N_SHARED_SECRET

    try:
        response = requests.post(
            settings.N8N_WEBHOOK_URL_PUBLISH, json=payload, headers=headers, timeout=10
        )
    except requests.ReadTimeout:
        # n8n may have received the request, so leave the records pending.
        logger.warning("Timed out waiting for n8n (post %s)", payload["post_id"])
        return
    except requests.RequestException as exc:
        logger.error("Failed to reach n8n: %s", exc)
        mark_failed(published_ids, "Could not reach the n8n webhook.", None)
        return

    if not response.ok:
        logger.error("n8n webhook returned HTTP %s", response.status_code)
        mark_failed(
            published_ids,
            f"n8n rejected the publish request (HTTP {response.status_code}).",
            response.status_code,
        )
