# API Documentation

Base URL: `http://localhost:9000/api/v1`

## Authentication

### `POST /auth/register`
Register a new user account.
- **Request Body:**
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "securepassword123"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1...",
    "token_type": "bearer",
    "user": {
      "id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "user"
    }
  }
  ```

### `POST /auth/login`
Authenticate a user and retrieve a JWT.
- **Request Body:**
  ```json
  {
    "email": "jane@example.com",
    "password": "securepassword123"
  }
  ```
- **Response (200 OK):**
  Same as `/register`.

### `GET /auth/me`
Retrieve the currently authenticated user's profile.
- **Headers:** `Authorization: Bearer <token>`
- **Response (200 OK):**
  ```json
  {
    "id": 1,
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user"
  }
  ```

---

## Posts

*Note: All Post endpoints require the `Authorization: Bearer <token>` header.*

### `POST /posts/upload`
Upload a draft post and process its media contents.
- **Request Body:**
  ```json
  {
    "title": "Summer Campaign",
    "original_caption": "Check out our new summer collection!",
    "media_url": "summer_promo.mp4",
    "content_type": "video"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "id": 15,
    "user_id": 1,
    "title": "Summer Campaign",
    "original_caption": "Check out our new summer collection!",
    "media_type": "video",
    "media_summary": "Video of models at the beach...",
    "media_tags": "[\"beach\", \"summer\", \"fashion\"]",
    "status": "draft",
    "created_at": "2024-05-10T14:00:00Z"
  }
  ```

### `POST /posts/{id}/generate`
Trigger AI caption generation for a specific post.
- **Request Body:**
  ```json
  {
    "title": "Summer Campaign",
    "caption": "Check out our new summer collection!",
    "platforms": ["instagram", "twitter"],
    "tone": "viral"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "platforms": ["instagram", "twitter"],
    "captions": {
      "instagram": "✨ Summer Campaign ✨\n\nCheck out our new summer collection!...",
      "twitter": "🚀 Summer Campaign: Check out our new summer collection!..."
    },
    "hashtags": ["#beach", "#summer", "#fashion"],
    "category": "Announcement",
    "recommended_times": {
      "instagram": "Today 6:00 PM",
      "twitter": "Tomorrow 10:00 AM"
    }
  }
  ```

### `POST /posts/{id}/publish`
Trigger immediate publishing via the n8n workflow engine.
- **Request Body:**
  ```json
  {
    "platforms": ["instagram", "twitter"]
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "message": "Publishing initiated",
    "platforms": ["instagram", "twitter"]
  }
  ```

### `GET /posts/`
List all posts for the authenticated user.
- **Response (200 OK):** Array of Post objects.

---

## Webhooks

### `POST /webhooks/publish-result`
Internal callback triggered by n8n when publishing completes.
- **Request Body:**
  ```json
  {
    "post_id": 15,
    "platform": "instagram",
    "status": "success",
    "post_url": "https://instagram.com/p/mock-post"
  }
  ```
