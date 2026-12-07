# Developer guide

How the code fits together, and step-by-step examples of the most common changes. Start
with the [README](../../README.md) to get the stack running, and read
[CONTRIBUTING.md](../../CONTRIBUTING.md) for the pull request process.

## How a post flows through the system

1. **Upload** (`POST /posts/upload`, `app/api/routes/posts.py`). The dashboard creates a
   draft post. `MediaProcessor` (`app/services/media_processor.py`) adds a summary and
   tags; today these are placeholders and no file is read.
2. **Generate** (`POST /posts/{id}/generate`). `OpenAIService.generate_copy_for_platforms`
   (`app/services/openai_service.py`) tries a local GGUF model, then OpenAI, then the
   rule-based templates in `app/services/platforms.py`. Model output is validated with
   `parse_model_output` and shortened to each platform's limit. Captions are stored in
   `ai_generated_content`, one row per platform.
3. **Review.** The dashboard (`frontend/src/pages/Preview.jsx`) lets the user edit the
   caption. The edited text is sent with the publish request.
4. **Publish** (`POST /posts/{id}/publish`) or **schedule** (`POST /posts/{id}/schedule`).
   `queue_publish` (`app/services/publishing.py`) creates one `published_posts` row per
   platform with status `pending` and, after the HTTP response is sent, calls the n8n
   webhook. If n8n is unreachable or answers with an error, the rows become `failed`.
   Scheduled posts are stored in `scheduled_posts`; the n8n timer calls
   `POST /posts/scheduled/dispatch` every five minutes, which runs the same
   `queue_publish`.
5. **Result.** The n8n publish workflow calls `POST /webhooks/publish-result` for each
   platform. The backend updates the row, writes a `publishing_logs` entry and, on
   success, creates an `analytics` row. The Logs page reads `GET /posts/published`.

Every endpoint is either for logged-in users (`Depends(get_current_user)`, always filtered
by `current_user.id`) or for n8n (`Depends(require_n8n_secret)`). Keep it that way.

## Example: adding a platform

Say you want to support Threads, with a 500-character limit.

**1. Register it** in `backend/app/services/platforms.py`:

```python
Platform(
    name="threads",
    max_length=500,
    template=lambda title, caption, summary, tags: _join(f"🧵 {title}", caption),
    recommended_time="Today 7:00 PM",
    max_hashtags=1,
),
```

This is enough for the API to accept `"threads"`, for the fallback generator to write a
caption, and for the length limit to be enforced on every engine's output. Aliases go in
`aliases=("...",)`.

**2. Test it.** `backend/tests/test_platforms.py` already checks every registered platform
against its limit (the parametrised `test_fallback_caption_respects_each_platform_limit`).
Add a test for anything specific to the new platform.

**3. Show it in the dashboard.** Add an entry to the `platforms` list in
`frontend/src/pages/Upload.jsx` (its `id` lower-cased must equal the backend name) and,
if you want a device preview, a mock-up block in `frontend/src/pages/Preview.jsx`.

**4. Publish to it for real** (optional, see below).

## Example: connecting a real platform API

Real posting happens in n8n, not in the backend, so credentials for social networks stay
in n8n's encrypted credential store.

1. In n8n, open **Publish Content Flow**. After **One Item Per Platform**, add a **Switch**
   node on `{{ $json.platform }}`.
2. For the platform's branch, add the platform's n8n node (n8n ships nodes for X, LinkedIn
   and Facebook, among others) or an **HTTP Request** node. Use `$json.post_id` and fetch
   the caption from the incoming webhook data (`$('Webhook').first().json.body.captions`).
3. End the branch with an HTTP Request to `/webhooks/publish-result` using the
   `Backend webhook secret` credential, sending `status: "success"` and the real
   `post_url`, or `status: "failed"` with an `error_message` (use the node's error output).
4. Export the workflow (**Download**) over `backend/n8n/workflows/workflow_1_publish_content.json`,
   remove any credential values, and describe the platform setup in the pull request.

## Example: adding a generation engine

Engines are tried in order in `OpenAIService.generate_copy_for_platforms`. To add one
(for example a self-hosted model behind an HTTP API):

- Make the client optional: import it in a `try/except ImportError` and read its settings
  from `app/core/config.py` (never hardcode keys).
- Build the prompt from `prompt_instruction`, then pass the raw text to
  `parse_model_output(raw_text, platforms)`. It validates the JSON shape, checks that every
  platform has a caption, and enforces length limits; on `ValueError`, log and fall
  through to the next engine.
- Do not log the post content or the API response; they may contain user data.
- Add tests with a fake client (see `test_app_starts_when_the_optional_openai_package_is_installed`
  for how optional packages are faked).

## Testing

```bash
cd backend
python -m pytest                       # SQLite, no services needed
python -m pytest tests/test_platforms.py -k threads
```

To run against PostgreSQL like CI does, start a throwaway database and point the tests at
it. **The tests empty the database**, so never use one with real data.

```bash
docker run -d --rm --name pgtest -e POSTGRES_PASSWORD=test -e POSTGRES_DB=test \
  -p 127.0.0.1:55433:5432 postgres:16-alpine
TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:55433/test python -m pytest
docker stop pgtest
```

Useful fixtures in `tests/conftest.py`:

| Fixture | Gives you |
| --- | --- |
| `client` | a FastAPI test client |
| `user`, `other_user` | auth headers for two separate accounts |
| `post_id` | a draft post owned by `user` |
| `n8n` | the fake n8n; inspect `n8n.calls`, or set `status_code` / `error` to simulate failures |
| `webhook_headers` | headers with the n8n shared secret |

## Changing the database schema

There is no migration tool yet. Change the model in `app/models/`, make the same change in
`backend/init_db.sql`, and run the PostgreSQL tests: `tests/test_schema.py` fails if the
two disagree. Describe the `ALTER TABLE` needed for existing installations in your pull
request and in `CHANGELOG.md`.

## Debugging n8n

- **Executions** (left menu in n8n) shows every run, with the input and output of each
  node.
- Webhooks and timers only use the **published** version of a workflow. If an edit has no
  effect, publish again.
- From inside Docker, the backend is `http://backend:9000`, not `localhost`.
- A 401 from the backend means the `Backend webhook secret` credential does not match
  `N8N_SHARED_SECRET` in `.env`.
