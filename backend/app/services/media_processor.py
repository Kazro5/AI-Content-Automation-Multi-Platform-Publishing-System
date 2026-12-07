import os
import json
import logging
from typing import Dict, List, Any

logger = logging.getLogger("media_processor")

# Try to import llama_cpp for the requested local model integration
try:
    from llama_cpp import Llama
    HAS_LLAMA_CPP = True
except ImportError:
    HAS_LLAMA_CPP = False
    logger.warning("llama-cpp-python is not installed. Using mock/OpenAI fallback for local generation.")

class LocalModelLoader:
    _instance = None
    llm = None

    @classmethod
    def get_llm(cls):
        if not HAS_LLAMA_CPP:
            return None
        if cls._instance is None:
            cls._instance = cls()
            try:
                logger.info("Initializing local GGUF model: mkit/Yuan3.0-Flash-GGUF")
                cls._instance.llm = Llama.from_pretrained(
                    repo_id="mkit/Yuan3.0-Flash-GGUF",
                    filename="Yuan3.0-Flash-Q4_K_M.gguf",
                    verbose=False
                )
                logger.info("Local model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load local GGUF model: {e}. Falling back to simulated metadata.")
                cls._instance.llm = None
        return cls._instance.llm

class MediaProcessor:
    @staticmethod
    def process_image(file_path: str) -> Dict[str, Any]:
        """
        Processes an image. In production, this would call GPT-4o vision or similar.
        For this local model setup, we read image properties or mock inputs,
        then format using our local LLM or a default template.
        """
        logger.info(f"Processing image asset: {file_path}")
        
        # Simulated extraction of features (mocking a vision preprocessing pass)
        detected_objects = ["computer screen", "office desk", "analytics chart", "team meeting"]
        filename = os.path.basename(file_path).lower()
        if "workout" in filename or "fitness" in filename:
            detected_objects = ["gym equipment", "barbell", "sneakers", "person exercising"]
            mood = "motivational"
        else:
            mood = "professional"
            
        summary_base = f"An image showcasing an active workspace with {', '.join(detected_objects)}."
        
        # Leverage local LLM to enhance description/summary if available
        llm = LocalModelLoader.get_llm()
        if llm:
            try:
                prompt = (
                    f"Instruction: Generate a JSON with media_summary and tags for an image containing: {', '.join(detected_objects)} with a {mood} vibe.\n"
                    f"Format: {{\"media_summary\": \"...\", \"media_tags\": [\"...\"], \"mood\": \"...\", \"objects\": [...]}}\n"
                    f"Response:"
                )
                response = llm(prompt, max_tokens=150)
                text = response["choices"][0]["text"].strip()
                # Simple parser helper
                parsed = json.loads(text)
                return {
                    "media_summary": parsed.get("media_summary", summary_base),
                    "media_tags": parsed.get("media_tags", ["productivity", "technology", "dashboard"]),
                    "transcript": "",
                    "mood": parsed.get("mood", mood),
                    "objects": parsed.get("objects", detected_objects)
                }
            except Exception as e:
                logger.error(f"Local LLM formatting error: {e}. Using standard schema.")

        return {
            "media_summary": f"A clean, visual layout containing {', '.join(detected_objects)}.",
            "media_tags": ["innovation", "development", "dashboard", mood],
            "transcript": "",
            "mood": mood,
            "objects": detected_objects
        }

    @staticmethod
    def process_video(file_path: str) -> Dict[str, Any]:
        """
        Returns SIMULATED video analysis. No file is opened: ``file_path`` is a
        client-supplied string and must never be passed to the filesystem or to
        an external program. Only its base name is inspected.
        """
        logger.info(f"Processing video asset: {file_path}")
        
        # 1. Whisper Transcription / Speech-to-Text mock
        # In production, we would invoke: whisper.transcribe(file_path)
        mock_transcript = "Welcome everyone, today we are demonstrating our new automated publishing pipeline. We can manage posts, generate custom platform copy, and execute webhooks seamlessly."
        
        filename = os.path.basename(file_path).lower()
        if "fitness" in filename or "gym" in filename:
            mock_transcript = "Let's get this workout started! Push your limits today with our automated fitness tracking routine."
            mood = "motivational"
            objects = ["gym", "mobile app", "training"]
            summary = "AI fitness app demo showing workout tracking and trainer dashboard interfaces."
            tags = ["fitness", "motivation", "applaunch", "training"]
        else:
            mood = "professional"
            objects = ["workspace", "software demo", "automation flow"]
            summary = "Software platform demonstration showcasing automated marketing pipelines and server integration logs."
            tags = ["devops", "automation", "n8n", "productivity"]

        # 2. Summarize and format using local GGUF model
        llm = LocalModelLoader.get_llm()
        if llm:
            try:
                prompt = (
                    f"Instruction: Summarize this audio transcript: '{mock_transcript}'.\n"
                    f"Format: {{\"media_summary\": \"...\", \"media_tags\": [\"...\"], \"mood\": \"...\", \"objects\": [...]}}\n"
                    f"Response:"
                )
                response = llm(prompt, max_tokens=150)
                text = response["choices"][0]["text"].strip()
                parsed = json.loads(text)
                return {
                    "media_summary": parsed.get("media_summary", summary),
                    "media_tags": parsed.get("media_tags", tags),
                    "transcript": mock_transcript,
                    "mood": parsed.get("mood", mood),
                    "objects": parsed.get("objects", objects)
                }
            except Exception as e:
                logger.error(f"Local LLM video formatting error: {e}")

        return {
            "media_summary": summary,
            "media_tags": tags,
            "transcript": mock_transcript,
            "mood": mood,
            "objects": objects
        }

    @classmethod
    def process_media(cls, file_path: str, media_type: str) -> Dict[str, Any]:
        """
        Dispatches media processing depending on detected media_type.
        """
        if media_type == "image":
            return cls.process_image(file_path)
        elif media_type == "video":
            return cls.process_video(file_path)
        else:
            return {
                "media_summary": "Text-only post context.",
                "media_tags": ["textonly", "update"],
                "transcript": "",
                "mood": "informative",
                "objects": []
            }
