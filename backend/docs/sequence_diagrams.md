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
    Note over OpenAIService: Uses free local generator fallback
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

    Frontend->>Backend: POST /api/v1/posts/{id}/publish
    Backend->>Database: Fetch AI content
    Backend->>Database: INSERT INTO published_posts (status='pending')
    Backend->>n8n Workflow: HTTP POST (Webhook)
    Backend-->>Frontend: 200 OK (Publishing Initiated)

    Note over n8n Workflow: Split platforms
    n8n Workflow->>Social APIs: Execute API request
    Social APIs-->>n8n Workflow: Success (URL/ID)
    
    n8n Workflow->>Backend: POST /api/v1/webhooks/publish-result
    Backend->>Database: UPDATE published_posts (status='success')
    Backend->>Database: INSERT INTO publishing_logs
    Backend->>Database: INSERT INTO analytics (Initialize 0)
    Backend-->>n8n Workflow: 200 OK
```

## 3. Scheduled Publishing

```mermaid
sequenceDiagram
    participant n8n Cron
    participant Backend
    participant n8n Publish Flow
    participant Database

    n8n Cron->>Backend: GET /api/v1/posts/scheduled/due (Every 5 mins)
    Backend->>Database: SELECT WHERE time <= NOW
    Backend-->>n8n Cron: Return list of due posts
    
    loop For each due post
        n8n Cron->>n8n Publish Flow: Trigger Publish Webhook
    end
```

## 4. Analytics Collection

```mermaid
sequenceDiagram
    participant n8n Cron
    participant Backend
    participant Social APIs
    participant Database

    n8n Cron->>Backend: GET /api/v1/analytics/collect (Hourly)
    Backend->>Database: Fetch all successful published_posts
    Backend-->>n8n Cron: List of active posts

    loop For each post
        n8n Cron->>Social APIs: Fetch metrics
        Social APIs-->>n8n Cron: likes, comments, shares
        n8n Cron->>Backend: PUT /api/v1/webhooks/analytics
        Backend->>Database: UPDATE analytics
    end
```
