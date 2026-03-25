# Architecture Overview

AuraVoice TTS is built as a Full-Stack application using a modern, containerized architecture. It leverages React for the frontend, Express for the backend, and Google's Gemini API for AI-driven text processing and speech synthesis.

## System Components

### 1. Frontend (Client)
- **Framework**: React 19 + Vite.
- **Styling**: Tailwind CSS v4 with custom CSS variables for a glassmorphism design system.
- **State Management**: React Hooks (`useState`, `useEffect`) combined with local storage and IndexedDB.
- **Storage**: `IndexedDB` (via `src/store/audioStore.ts`) is used to store large base64 audio strings and generation metadata locally, ensuring privacy and fast retrieval. `localStorage` is used for the cost tracker.

### 2. Backend (Server)
- **Framework**: Node.js + Express (`server.ts`).
- **Role**: Acts as a secure proxy to the Gemini API. It prevents the `GEMINI_API_KEY` from being exposed to the client browser.
- **Integration**: In development, it uses Vite's middleware mode to serve the frontend. In production, it serves the static files from the `dist/` directory.

### 3. AI & TTS Pipeline
- **Text Optimizer (`/api/optimize`)**: Uses `gemini-3-flash-preview` with strict system instructions to perform non-destructive text cleaning.
- **Speech Synthesis (`/api/tts`)**: Uses `gemini-2.5-flash-preview-tts`. It dynamically constructs prompts based on user settings (SSML vs. Presets) and requests audio modality output.

## Data Flow

1. **Input**: User enters text in the React UI.
2. **Optimization (Optional)**: Text is sent to `/api/optimize`. The Express server calls the Gemini API, which returns cleaned text.
3. **Generation**: Text and voice configurations are sent to `/api/tts`.
4. **Synthesis**: The Express server formats the request (handling SSML or Presets) and calls the Gemini TTS model.
5. **Response**: The model returns base64 encoded audio. The server forwards this to the client.
6. **Playback & Storage**: The client converts the base64 string to a Blob/URL, plays the audio, updates the cost tracker, and saves the payload to IndexedDB.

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
- **Authentication**: Can be extended with Firebase Auth or NextAuth.
- **Cloud Storage**: IndexedDB can be swapped for AWS S3 or Google Cloud Storage for cross-device history syncing.
- **Voice Cloning**: The architecture supports adding new API endpoints for custom voice cloning models once available in the Gemini ecosystem.
