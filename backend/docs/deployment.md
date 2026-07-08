# Production Deployment Guide

## Prerequisites
1. **Docker Desktop**: Must be installed and running on your Windows machine.
2. **Node.js**: Recommended v20+ for the frontend.

## 1. Start the Backend Infrastructure
The backend relies on PostgreSQL and the n8n Workflow Engine. We use Docker Compose to spin everything up in isolated containers.

```powershell
cd C:\Users\hamod\Desktop\InterShip
docker-compose up -d --build
```

This starts:
- **ai_content_db**: PostgreSQL running on `localhost:5432`
- **ai_content_n8n**: Workflow engine running on `localhost:5678`
- **ai_content_backend**: FastAPI backend running on `localhost:9000`

## 2. Import n8n Workflows
1. Open your browser and navigate to `http://localhost:5678`.
2. Login with the credentials defined in `docker-compose.yml` (default `admin` / `admin123`).
3. Click "Workflows" -> "Add Workflow".
4. Use the "Import from File" option (or copy/paste the JSON).
5. Import all three JSON files from `backend/n8n/workflows/`:
   - `workflow_1_publish_content.json`
   - `workflow_2_scheduled_publishing.json`
   - `workflow_3_analytics_collector.json`
6. Make sure to **Activate** the workflows.

## 3. Run the Frontend
In a new terminal window:

```powershell
cd C:\Users\hamod\Desktop\InterShip\frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173`.

## 4. Testing the System
1. Go to `http://localhost:5173/signup` and create a free account.
2. Navigate to "Upload Content".
3. Add a sample image, type a caption, and select "AI Auto-Writer".
4. Click Publish. The AI will generate platform-specific content (running entirely on your CPU for free).
5. Review the AI content in the Preview room and click "Send to Automation (n8n)".
6. Navigate to the Logs dashboard to see the simulated success response from the n8n webhook.

## Troubleshooting

- **Socket Errors (WinError 10048/10013):** If `docker-compose` fails because a port is in use, ensure you've killed any lingering Uvicorn or n8n processes on your host machine.
- **Database Connection Refused:** Make sure Docker Desktop is fully booted before running `docker-compose up`.
- **AI Generator Failed:** The system uses a built-in mock fallback that costs $0. If you wish to use the real GGUF model, ensure `llama-cpp-python` is successfully built using Visual Studio Build Tools, then download the Yuan3.0-Flash `.gguf` file to your models directory.
