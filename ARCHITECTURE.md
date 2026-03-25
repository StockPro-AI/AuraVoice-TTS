# Architecture Overview

AuraVoice TTS is built as a Full-Stack application using a modern, containerized architecture. It leverages React for the frontend, Express for the backend, and Google's Gemini API for AI-driven text processing and speech synthesis.

## System Components

### 1. Frontend (Client)
- **Framework**: React 19 + Vite.
- **Styling**: Tailwind CSS v4 with custom CSS variables for a glassmorphism design system.
- **State Management**: React Hooks (`useState`, `useEffect`) combined with API polling for history and costs.
- **Storage**: The frontend no longer relies on `IndexedDB` or `localStorage`. All state (history, costs) is fetched securely from the backend API.

### 2. Backend (Server)
- **Framework**: Node.js + Express (`server.ts`).
- **Database ORM**: Prisma Client for type-safe database access and zero-config migrations.
- **Role**: Acts as a secure proxy to the Gemini API, manages database records, and serves static audio files from the local filesystem.
- **Integration**: In development, it uses Vite's middleware mode to serve the frontend. In production, it serves the static files from the `dist/` directory.

### 3. Database Layer (PostgreSQL + Redis)
- **Primary Database**: PostgreSQL 15 (embedded via Docker). Stores users, voice configurations, TTS requests, audio file metadata, usage costs, and error logs.
- **Caching/Queue**: Redis 7 (embedded via Docker). Used for caching history requests and rate limiting, with a graceful fallback if unavailable.
- **Audio Storage**: Audio files are saved to the local filesystem (`/app/uploads` mapped to a Docker volume), and only their file paths are stored in PostgreSQL.

### 4. AI & TTS Pipeline
- **Text Optimizer (`/api/optimize`)**: Uses `gemini-3-flash-preview` with strict system instructions to perform non-destructive text cleaning.
- **Speech Synthesis (`/api/tts`)**: Uses `gemini-2.5-flash-preview-tts`. It dynamically constructs prompts based on user settings (SSML vs. Presets) and requests audio modality output.

## Data Flow

1. **Input**: User enters text in the React UI.
2. **Optimization (Optional)**: Text is sent to `/api/optimize`. The Express server calls the Gemini API, which returns cleaned text.
3. **Generation**: Text and voice configurations are sent to `/api/tts`.
4. **Database Pre-flight**: The server creates a `VoiceConfig` and a `TtsRequest` (status: PENDING) in PostgreSQL.
5. **Synthesis**: The Express server formats the request (handling SSML or Presets) and calls the Gemini TTS model.
6. **Storage**: The model returns base64 encoded audio. The server saves it to the local filesystem (`/uploads`), creates an `AudioFile` record, and updates the `TtsRequest` to COMPLETED. Usage costs are also updated in the database.
7. **Response**: The server returns the URL of the saved audio file.
8. **Playback & UI**: The client plays the audio via the URL and triggers a refresh of the history and cost dashboards.

## Error Handling Concept

AuraVoice uses a centralized, cross-app error handling strategy:
- **Structured Errors**: The backend returns errors in a standardized `{ error: { code, message, action } }` format.
- **Error Categories**: Errors are classified (e.g., `VALIDATION_ERROR`, `API_ERROR`, `TTS_GENERATION_ERROR`).
- **UI Presentation**: The frontend catches these structured errors and displays them in a user-friendly, glassmorphism-styled banner, providing clear "next steps" (actions) to the user rather than raw stack traces.

## Deployment Strategy
- **Containerization**: The application is fully dockerized (`Dockerfile`, `docker-compose.yml`).
- **Environment**: Designed to run statelessly in cloud environments (like Google Cloud Run or Vercel/Render for the backend) or locally via Docker Desktop.
- **Port Binding**: Hardcoded to port 3000 to comply with specific infrastructure constraints (e.g., AI Studio sandboxes).

## Extensibility and Future Modules
- **Authentication**: Can be extended with Firebase Auth or NextAuth (currently uses a default user).
- **Cloud Storage**: Local filesystem storage can be swapped for AWS S3 or Google Cloud Storage for cross-device history syncing.
- **Vector Database**: The architecture is prepared for an optional Vector DB extension (e.g., pgvector, Pinecone) for semantic text search or similar content retrieval.
- **Voice Cloning**: The architecture supports adding new API endpoints for custom voice cloning models once available in the Gemini ecosystem.
