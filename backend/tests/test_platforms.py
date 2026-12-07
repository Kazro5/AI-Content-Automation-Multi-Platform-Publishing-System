import json

import pytest

from app.services.openai_service import OpenAIService, parse_model_output
from app.services.platforms import PLATFORMS, fit, get_platform


@pytest.mark.parametrize("value", ["X", "twitter", " Twitter/X "])
def test_aliases_resolve_to_one_canonical_platform(value):
    assert get_platform(value).name == "twitter/x"


def test_unknown_platform_is_rejected_with_the_supported_names():
    with pytest.raises(ValueError, match="instagram"):
        get_platform("myspace")


def test_fit_cuts_at_a_word_boundary():
    assert fit("one two three four", 12) == "one two…"
    assert fit("short", 12) == "short"


@pytest.mark.parametrize("platform", [p.name for p in PLATFORMS])
def test_fallback_caption_respects_each_platform_limit(platform):
    result = OpenAIService.generate_copy_for_platforms(
        title="T" * 255,
        caption="word " * 3000,
        media_analysis={"tags": [f"tag{i}" for i in range(40)], "summary": "s " * 500},
        platforms=[platform],
    )
    assert len(result["captions"][platform]) <= get_platform(platform).max_length


def test_long_title_still_gives_a_valid_x_post_with_its_hashtags():
    result = OpenAIService.generate_copy_for_platforms(
        title="A very long product announcement title " * 6,
        caption="We shipped.",
        media_analysis={"tags": ["alpha", "beta", "gamma", "delta"]},
        platforms=["twitter/x"],
    )
    text = result["captions"]["twitter/x"]
    assert len(text) <= 280
    assert text.endswith("#alpha #beta #gamma")


def test_model_captions_over_the_limit_are_shortened():
    raw = json.dumps({
        "platforms": ["twitter/x"],
        "captions": {"twitter/x": "word " * 200},
        "hashtags": [],
        "category": "Announcement",
        "recommended_times": {},
    })
    assert len(parse_model_output(raw, ["twitter/x"])["captions"]["twitter/x"]) <= 280


def test_captions_generated_under_an_alias_are_found_when_publishing(client, user, post_id, n8n):
    client.post(
        f"/api/v1/posts/{post_id}/generate",
        headers=user,
        json={"title": "Launch", "caption": "We shipped", "platforms": ["twitter"]},
    )
    response = client.post(f"/api/v1/posts/{post_id}/publish", headers=user, json={"platforms": ["X"]})

    assert response.json()["platforms"] == ["twitter/x"]
    assert n8n.calls[0]["json"]["captions"]["twitter/x"].startswith("🚀 Launch")
