import json
import os
import sys

# Add app to path to run directly
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.media_processor import MediaProcessor
from app.services.openai_service import OpenAIService

def test_media_pipeline():
    print("==================================================")
    print("   RUNNING MEDIA INTELLIGENCE PIPELINE TEST")
    print("==================================================")

    # 1. Simulate video processing
    print("\n[STEP 1] Running Media Processor on 'fitness_app_demo.mp4'...")
    media_analysis = MediaProcessor.process_media(
        file_path="fitness_app_demo.mp4", 
        media_type="video"
    )
    
    print("\nMedia Processor Structured JSON Output:")
    print(json.dumps(media_analysis, indent=2))

    # 2. Run OpenAI/Local Model prompt builder and generator
    print("\n\n[STEP 2] Dispatching structured metadata to OpenAI/Local LLM Prompt Builder...")
    platforms = ["LinkedIn", "Twitter/X", "Instagram", "TikTok"]
    
    generated_copies = OpenAIService.generate_copy_for_platforms(
        title="AI Fitness App Launch",
        original_caption="Check out our brand new workout tracker application!",
        media_type="video",
        media_summary=media_analysis["media_summary"],
        media_tags=media_analysis["media_tags"],
        transcript=media_analysis["transcript"],
        platforms=platforms,
        tone="viral"
    )

    print("\nGenerated Multi-Platform Post Variations:")
    print(json.dumps(generated_copies, indent=2))
    print("==================================================")
    print("   TEST PIPELINE RUN COMPLETED SUCCESSFULLY")
    print("==================================================")

if __name__ == "__main__":
    test_media_pipeline()
