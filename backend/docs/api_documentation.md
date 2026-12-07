# API Documentation

Base URL: `http://localhost:9000/api/v1`

Interactive documentation generated from the code is available at
`http://localhost:9000/docs` while the backend is running.

Errors use FastAPI's format: `{"detail": "message"}`, or for invalid input (HTTP 422)
`{"detail": [{"loc": [...], "msg": "..."}]}`.

## Authentication

### `POST /auth/register`
Register a new user account. `email` must be a valid address, `password` 8 to 72 bytes.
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
Authenticate a user and retrieve a JWT. After 5 failed attempts for the same email from
the same address within 15 minutes, further attempts return **429** with a `Retry-After`
header (seconds). The limits are set by `LOGIN_MAX_FAILURES` and `LOGIN_WINDOW_SECONDS`
and kept in memory, per backend process.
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
Create a draft post. `content_type` is `image`, `video` or `text` (default). `media_url`
is stored as given; no file is read. Media analysis is simulated.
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
Generate a caption per platform. Supported platforms: `instagram` (alias `insta`),
`tiktok`, `twitter/x` (aliases `twitter`, `x`), `linkedin`, `facebook` (alias `fb`). Names
are case-insensitive; aliases are converted to the canonical name in every response and
in the database. Captions are shortened to each platform's limit (for example 280
characters for X, 2,200 for Instagram, 3,000 for LinkedIn).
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
Send the post to the n8n publish workflow. A `pending` record is created per platform.
If n8n cannot be reached or answers with an error, the records become `failed`.

`captions` is optional. When given, it replaces the stored caption for those platforms
(for example after the user edited it). Platforms without a stored or given caption use
`original_caption`; if that is empty too, the request fails with 400.
- **Request Body:**
  ```json
  {
    "platforms": ["instagram", "twitter/x"],
    "captions": {"instagram": "Edited caption #launch"}
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "message": "Publishing initiated",
    "platforms": ["instagram", "twitter"]
  }
  ```

### `POST /posts/{id}/schedule`
Publish later. `publish_at` must be ISO 8601 **with a timezone** (`Z` or an offset); it is
stored in UTC. `captions` works as for `/publish`.
- **Request Body:**
  ```json
  {
    "platforms": ["linkedin"],
    "publish_at": "2030-01-15T09:00:00+01:00"
  }
  ```

### `GET /posts/published`
Publishing status per platform for the user's posts, newest first.
- **Response (200 OK):**
  ```json
  [
    {
      "id": 7,
      "post_id": 15,
      "title": "Summer Campaign",
      "platform": "instagram",
      "status": "failed",
      "platform_url": null,
      "published_at": "2030-01-15T08:00:00Z",
      "response_message": "Could not reach the n8n webhook.",
      "status_code": null
    }
  ]
  ```

### `GET /posts/`, `GET /posts/{id}`, `PUT /posts/{id}`, `DELETE /posts/{id}`
List, read, update and delete the user's own posts. `status` in `PUT` accepts `draft`,
`scheduled` or `published`.

### `GET /logs/` and `GET /analytics/`
Publishing log entries and metrics for the user's published posts.

---

## Endpoints for n8n

These require the header `X-Webhook-Secret: <N8N_SHARED_SECRET>`. A missing or wrong
secret returns 401; if the server has no secret configured, they return 503.

### `POST /webhooks/publish-result`
Result of one publishing attempt. `status` is `success` or `failed`. `post_url`, if given,
must start with `http://` or `https://`. Returns 404 if the post does not exist.
- **Request Body:**
  ```json
  {
    "post_id": 15,
    "platform": "instagram",
    "status": "failed",
    "error_message": "Token expired"
  }
  ```

### `PUT /webhooks/analytics`
Update the metrics of a published post. All counts must be 0 or more. Returns 404 if the
post has no analytics record (it was not published successfully).
- **Request Body:**
  ```json
  {"published_post_id": 7, "likes": 12, "comments": 3, "shares": 1, "views": 240}
  ```

### `POST /posts/scheduled/dispatch`
Publishes every scheduled post that is due, once. Called by the Scheduled Publishing Flow.
- **Response (200 OK):** `{"dispatched": [3, 4], "failed": []}` (scheduled post IDs)

### `GET /analytics/collect`
IDs of successfully published posts, for the Analytics Collector Flow.
- **Response (200 OK):** `[{"id": 7}]`
