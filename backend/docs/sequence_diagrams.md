# Sequence Diagrams

## 1. Content Upload & AI Generation

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant MediaProcessor
    participant OpenAIService
    participant Database

    User->>Frontend: Upload Image & enter caption
    Frontend->>Backend: POST /api/v1/posts/upload
    Backend->>MediaProcessor: process_media()
    MediaProcessor-->>Backend: extracted metadata & tags
    Backend->>Database: INSERT INTO posts
    Backend-->>Frontend: 200 OK (Post ID & Metadata)

    Frontend->>Backend: POST /api/v1/posts/{id}/generate
    Backend->>Database: Fetch Post metadata
    Backend->>OpenAIService: generate_copy_for_platforms()
    Note over OpenAIService: Local GGUF model, then OpenAI, then rule-based fallback
    OpenAIService-->>Backend: JSON platform captions
    Backend->>Database: INSERT INTO ai_generated_content
    Backend-->>Frontend: 200 OK (AI Content JSON)
    Frontend-->>User: Display platform previews
```

## 2. Publishing via n8n

```mermaid
sequenceDiagram
    participant Frontend
    participant Backend
    participant n8n Workflow
    participant Social APIs
    participant Database

    Frontend->>Backend: POST /api/v1/posts/{id}/publish (reviewed captions)
    Backend->>Database: Save captions, INSERT published_posts (status='pending')
    Backend-->>Frontend: 200 OK (Publishing Initiated)
    Backend->>n8n Workflow: HTTP POST webhook (X-Webhook-Secret)
    alt n8n unreachable or returns an error
        Backend->>Database: UPDATE published_posts (status='failed') + log
    end

    Note over n8n Workflow: One item per platform
    n8n Workflow-->>Social APIs: Not implemented yet (simulated success)

    n8n Workflow->>Backend: POST /api/v1/webhooks/publish-result (X-Webhook-Secret)
    Backend->>Database: UPDATE published_posts (status from n8n)
    Backend->>Database: INSERT INTO publishing_logs
    Backend->>Database: INSERT INTO analytics (on success, all 0)
    Backend-->>n8n Workflow: 200 OK
```

## 3. Scheduled Publishing

```mermaid
sequenceDiagram
    participant n8n Timer
    participant Backend
    participant Database
    participant n8n Publish Flow

    n8n Timer->>Backend: POST /api/v1/posts/scheduled/dispatch (every 5 min, X-Webhook-Secret)
    Backend->>Database: Lock due scheduled_posts (status='pending', time <= now)
    loop For each due post
        Backend->>Database: INSERT published_posts (pending), scheduled status='dispatched'
    end
    Backend-->>n8n Timer: {"dispatched": [...], "failed": [...]}
    Backend->>n8n Publish Flow: Same publish webhook as "publish now"
```

## 4. Analytics Collection

```mermaid
sequenceDiagram
    participant n8n Cron
    participant Backend
    participant Social APIs
    participant Database

    n8n Cron->>Backend: GET /api/v1/analytics/collect (hourly, X-Webhook-Secret)
    Backend->>Database: Fetch all successful published_posts
    Backend-->>n8n Cron: List of active posts

    loop For each post
        n8n Cron-->>Social APIs: Not implemented yet (random numbers)
        n8n Cron->>Backend: PUT /api/v1/webhooks/analytics (X-Webhook-Secret)
        Backend->>Database: UPDATE analytics
    end
```
