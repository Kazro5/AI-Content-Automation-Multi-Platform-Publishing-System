import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

from app.services.openai_service import OpenAIService, parse_model_output


def generate(platforms, tags=("alpha", "beta", "gamma", "delta"), caption="We shipped"):
    return OpenAIService.generate_copy_for_platforms(
        title="Launch",
        caption=caption,
        media_analysis={"tags": list(tags), "summary": None},
        platforms=platforms,
    )


def test_fallback_returns_a_caption_for_every_platform():
    result = generate(["instagram", "twitter/x", "linkedin", "tiktok"])
    assert set(result["captions"]) == {"instagram", "twitter/x", "linkedin", "tiktok"}
    assert "None" not in result["captions"]["instagram"]


def test_short_form_caption_keeps_three_whole_hashtags():
    text = generate(["twitter/x"], caption="word " * 100)["captions"]["twitter/x"]
    assert text.endswith("#alpha #beta #gamma")
    assert len(text) < 280


VALID = {
    "platforms": ["instagram"],
    "captions": {"instagram": "hi"},
    "hashtags": ["#a"],
    "category": "Announcement",
    "recommended_times": {"instagram": "Today 6:00 PM"},
}


def test_well_formed_model_output_is_accepted():
    assert parse_model_output(json.dumps(VALID), ["instagram"])["captions"] == {"instagram": "hi"}


@pytest.mark.parametrize(
    "raw, platforms",
    [
        ("not json", ["instagram"]),
        (json.dumps({"captions": {"instagram": "hi"}}), ["instagram"]),
        (json.dumps(VALID), ["instagram", "linkedin"]),
    ],
)
def test_malformed_model_output_is_rejected(raw, platforms):
    with pytest.raises(ValueError):
        parse_model_output(raw, platforms)


def test_app_starts_when_the_optional_openai_package_is_installed(tmp_path):
    (tmp_path / "openai.py").write_text("class OpenAI:\n    def __init__(self, **kwargs):\n        pass\n")
    backend = Path(__file__).resolve().parents[1]
    env = {**os.environ, "PYTHONPATH": os.pathsep.join([str(tmp_path), str(backend)])}

    result = subprocess.run(
        [sys.executable, "-c", "import app.main"], env=env, cwd=tmp_path, capture_output=True, text=True
    )

    assert result.returncode == 0, result.stderr
