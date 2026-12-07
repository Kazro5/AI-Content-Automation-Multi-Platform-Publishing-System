import json
import logging
from typing import List, Dict, Any
from app.core.config import settings
from app.schemas.posts import AIGenerateResponse
from app.services.media_processor import LocalModelLoader

logger = logging.getLogger("openai_service")

# Try to initialize the real OpenAI client
try:
    from openai import OpenAI
    
    if settings.OPENAI_API_KEY and settings.OPENAI_API_KEY != "sk-placeholder-key":
        openai_client = OpenAI(api_key=settings.OPENAI_API_KEY, timeout=30)
        logger.info("Real OpenAI client initialized successfully.")
    else:
        openai_client = None
        logger.warning("No valid OPENAI_API_KEY found. Real OpenAI calls will be skipped.")
except ImportError:
    openai_client = None
    logger.warning("openai package not installed. Real OpenAI calls will be skipped.")


def parse_model_output(raw_text: str, platforms: List[str]) -> Dict[str, Any]:
    """Accept model output only if it has the expected shape for every platform.

    Raises ValueError otherwise, so the caller can fall back to the next engine.
    """
    result = AIGenerateResponse.model_validate_json(raw_text).model_dump()
    missing = [p for p in platforms if not result["captions"].get(p)]
    if missing:
        raise ValueError(f"Model returned no caption for: {', '.join(missing)}")
    result["platforms"] = platforms
    result["captions"] = {p: result["captions"][p] for p in platforms}
    return result


class OpenAIService:
    @staticmethod
    def generate_copy_for_platforms(
        title: str,
        caption: str,
        media_analysis: Dict[str, Any],
        platforms: List[str],
        tone: str = "viral"
    ) -> Dict[str, Any]:
        """
        Builds a structured prompt and generates platform-specific content.
        Returns the exact JSON schema expected by the frontend.
        """
        structured_input = {
            "title": title,
            "caption": caption,
            "media_analysis": media_analysis,
            "platforms": [p.lower() for p in platforms],
            "tone": tone
        }

        logger.info("Generating copy for platforms: %s", ", ".join(platforms))

        prompt_instruction = (
            f"You are an expert copywriter. Generate tailored social media posts based on this structured input:\n"
            f"{json.dumps(structured_input, indent=2)}\n\n"
            f"Requirements:\n"
            f"- Generate a specific caption for each target platform.\n"
            f"- Extract relevant hashtags.\n"
            f"- Categorize the content (e.g., Product, Tutorial, Meme, Announcement, Educational).\n"
            f"- Recommend best posting times for each platform.\n\n"
            f"Respond EXACTLY with this JSON structure and nothing else:\n"
            f"{{\n"
            f"  \"platforms\": [\"instagram\", \"twitter\"],\n"
            f"  \"captions\": {{\"instagram\": \"...\", \"twitter\": \"...\"}},\n"
            f"  \"hashtags\": [\"#example\"],\n"
            f"  \"category\": \"Announcement\",\n"
            f"  \"recommended_times\": {{\"instagram\": \"Today 6:45 PM\", \"twitter\": \"Tomorrow 10:15 AM\"}}\n"
            f"}}"
        )

        # 1. Attempt GGUF model
        llm = LocalModelLoader.get_llm()
        if llm:
            try:
                logger.info("Generating platform copies using local Yuan3.0-Flash GGUF model...")
                response = llm(
                    f"Instruction: {prompt_instruction}\nResponse:",
                    max_tokens=500,
                    temperature=0.7
                )
                raw_text = response["choices"][0]["text"].strip()
                return parse_model_output(raw_text, platforms)
            except Exception as e:
                logger.error(f"Local GGUF model inference failed: {e}.")

        # 2. Attempt real OpenAI API
        if openai_client:
            try:
                logger.info("Generating copies using real OpenAI GPT API...")
                completion = openai_client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": "You are a professional social media manager that outputs raw JSON objects matching the user's schema."},
                        {"role": "user", "content": prompt_instruction}
                    ],
                    response_format={"type": "json_object"}
                )
                raw_text = completion.choices[0].message.content.strip()
                return parse_model_output(raw_text, platforms)
            except Exception as e:
                logger.error(f"OpenAI API call failed: {e}")

        # 3. Fallback: Dynamic mock generator (Free Local Processing)
        logger.info("Using fallback engine to generate platform copies...")
        
        captions = {}
        recommended_times = {}
        
        tags = [f"#{t}" for t in media_analysis.get("tags") or []]
        tags_str = " ".join(tags)
        summary = media_analysis.get("summary") or ""
        
        for p in platforms:
            clean_platform = p.lower().replace("/x", "")
            if clean_platform in ["instagram", "insta"]:
                captions[p] = f"✨ {title} ✨\n\n{caption}\n\n{summary}\n\n{tags_str}"
                recommended_times[p] = "Today 6:00 PM"
            elif clean_platform in ["twitter", "x"]:
                short_cap = caption[:140]
                captions[p] = f"🚀 {title}: {short_cap}...\n\n{' '.join(tags[:3])}"
                recommended_times[p] = "Tomorrow 10:00 AM"
            elif clean_platform in ["linkedin"]:
                captions[p] = f"💼 {title}\n\nI'm sharing our latest project update: {caption}\n\nTechnical context: {summary}\n\nWhat are your thoughts?"
                recommended_times[p] = "Tomorrow 8:30 AM"
            elif clean_platform in ["tiktok"]:
                captions[p] = f"🔥 {title}! {caption} 💥 #fyp #viral {tags_str}"
                recommended_times[p] = "Today 8:00 PM"
            elif clean_platform in ["facebook", "fb"]:
                captions[p] = f"📣 Update: {title}\n\n{caption}\n\nCheck it out! {tags_str}"
                recommended_times[p] = "Today 4:00 PM"
            else:
                captions[p] = f"New update: {title} - {caption}"
                recommended_times[p] = "Today 12:00 PM"

        return {
            "platforms": platforms,
            "captions": captions,
            "hashtags": tags or ["#automation", "#content", "#ai"],
            "category": "Announcement",
            "recommended_times": recommended_times
        }
