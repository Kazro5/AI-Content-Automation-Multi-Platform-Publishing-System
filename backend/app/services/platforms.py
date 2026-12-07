"""Supported social platforms and their caption rules.

This is the one place to change when adding a platform: give it a name, any
aliases users may type, its caption length limit and a fallback template.
See docs/developer_guide.md for a worked example.
"""
from dataclasses import dataclass, field
from typing import Callable, Dict, List, Optional, Tuple

# Template inputs: title, caption, summary, hashtags (already prefixed with #).
Template = Callable[[str, str, str, List[str]], str]


def _join(*parts: str) -> str:
    return "\n\n".join(part.strip() for part in parts if part and part.strip())


@dataclass(frozen=True)
class Platform:
    name: str                   # canonical name used in the API and database
    max_length: int             # caption limit enforced before publishing
    template: Template          # used by the rule-based fallback generator
    recommended_time: str
    aliases: Tuple[str, ...] = field(default_factory=tuple)
    max_hashtags: Optional[int] = None


PLATFORMS: Tuple[Platform, ...] = (
    Platform(
        name="instagram",
        max_length=2200,
        template=lambda title, caption, summary, tags: _join(f"✨ {title} ✨", caption, summary, " ".join(tags)),
        recommended_time="Today 6:00 PM",
        aliases=("insta",),
        max_hashtags=30,
    ),
    Platform(
        name="twitter/x",
        max_length=280,
        template=lambda title, caption, summary, tags: _join(f"🚀 {title}: {caption}", " ".join(tags)),
        recommended_time="Tomorrow 10:00 AM",
        aliases=("twitter", "x"),
        max_hashtags=3,
    ),
    Platform(
        name="linkedin",
        max_length=3000,
        template=lambda title, caption, summary, tags: _join(
            f"💼 {title}",
            f"I'm sharing our latest project update: {caption}",
            f"Technical context: {summary}" if summary else "",
            "What are your thoughts?",
        ),
        recommended_time="Tomorrow 8:30 AM",
    ),
    Platform(
        name="tiktok",
        # Conservative: TikTok has raised its limit over time.
        max_length=2200,
        template=lambda title, caption, summary, tags: " ".join(
            part for part in (f"🔥 {title}! {caption} 💥", "#fyp #viral", " ".join(tags)) if part
        ),
        recommended_time="Today 8:00 PM",
    ),
    Platform(
        name="facebook",
        max_length=63206,
        template=lambda title, caption, summary, tags: _join(
            f"📣 Update: {title}", caption, f"Check it out! {' '.join(tags)}".strip()
        ),
        recommended_time="Today 4:00 PM",
        aliases=("fb",),
    ),
)

_BY_NAME: Dict[str, Platform] = {}
for _platform in PLATFORMS:
    for _key in (_platform.name, *_platform.aliases):
        _BY_NAME[_key] = _platform


def get_platform(value: str) -> Platform:
    """Look up a platform by name or alias, ignoring case. Raises ValueError."""
    platform = _BY_NAME.get(value.strip().lower())
    if platform is None:
        names = ", ".join(p.name for p in PLATFORMS)
        raise ValueError(f"Unsupported platform. Use one of: {names}")
    return platform


def fit(text: str, limit: int) -> str:
    """Shorten text to at most ``limit`` characters, cutting at a word boundary."""
    text = text.strip()
    if len(text) <= limit:
        return text
    cut = text[: limit - 1]
    if " " in cut:
        cut = cut[: cut.rindex(" ")]
    return cut.rstrip(" ,.;:-") + "…"


def fit_caption(platform: Platform, body: str, hashtags: List[str]) -> str:
    """Build ``body`` + hashtags within the platform limit, keeping hashtags whole."""
    tags = hashtags[: platform.max_hashtags] if platform.max_hashtags is not None else hashtags
    tag_text = " ".join(tags)
    if tag_text:
        room = platform.max_length - len(tag_text) - 2  # two newlines
        if room >= 20:
            return f"{fit(body, room)}\n\n{tag_text}"
    return fit(body, platform.max_length)
