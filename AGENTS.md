# Context for AI Agents

## Project Goal
AuraVoice TTS is a premium, production-ready Text-to-Speech application. It aims to provide high-quality voice synthesis with advanced controls (SSML, emotion presets) wrapped in a visually stunning, futuristic glassmorphism UI.

## System Overview
- **Stack**: React 19, Vite, Tailwind CSS v4, Express, Node.js.
- **Database**: PostgreSQL (Prisma ORM), Redis (Caching).
- **AI Integration**: `@google/genai` SDK.
- **Storage**: Local filesystem for audio files, PostgreSQL for metadata and cost tracking.
- **Infrastructure**: Docker, Docker Compose, Windows BAT script.

## Key Files and Responsibilities
- `server.ts`: Express backend. Handles API routes (`/api/tts`, `/api/optimize`, `/api/history`, `/api/costs`, `/api/jobs/status/:id`), Vite middleware, and secure Gemini API communication.
- `src/server/worker.ts`: BullMQ worker process. Consumes jobs from the `tts-generation` queue, calls the Gemini API, saves audio, and updates the database.
- `src/server/queue.ts`: BullMQ queue initialization and Redis connection for the queue.
- `prisma/schema.prisma`: Database schema defining Users, VoiceConfigs, TtsRequests, AudioFiles, UsageCosts, and ErrorLogs.
- `src/server/db.ts`: Prisma client initialization and default user management.
- `src/server/redis.ts`: Redis client initialization with graceful fallback.
- `src/App.tsx`: Main React component. Manages state, API calls, job polling, and layout.
- `src/utils/errors.ts`: Centralized error handling definitions and parsers.
- `src/store/audioStore.ts`: API wrapper for fetching/deleting audio history from the backend.
- `src/store/costStore.ts`: API wrapper for fetching API usage costs from the backend.
- `src/index.css`: Tailwind imports and custom CSS variables defining the glassmorphism and gold/silver design system.

## Build and Run Instructions
- **Local Dev**: `npm run dev` (starts `tsx server.ts`). You also need to run `npx tsx src/server/worker.ts` in a separate terminal.
- **Production Build**: `npm run build` then `npm start`.
- **Docker**: `docker-compose up -d --build` (starts app, db, redis, and worker).

## Coding Standards
- **Language**: All code, variables, and technical comments MUST be in English.
- **UI Text**: All user-facing text MUST be in German.
- **Styling**: Use Tailwind utility classes. For complex glass/glow effects, use the predefined classes in `index.css` (e.g., `.glass-panel`, `.gold-text`).
- **Error Handling**: Never fail silently. Always use the structured `AppError` format defined in `src/utils/errors.ts`.

## Known Constraints or Quirks
- **Port 3000**: The application MUST run on port 3000 due to infrastructure reverse-proxy constraints. Do not change this.
- **HMR**: Hot Module Replacement is disabled by default via environment variables in the AI Studio environment.
- **Audio Modality**: The Gemini TTS model returns audio via `responseModalities: [Modality.AUDIO]`. The response is base64 encoded inside `inlineData.data`.

## Important Technical Decisions
- **Custom Express Server**: Chosen over a pure SPA to securely hide the `GEMINI_API_KEY`, manage the database connection, and handle complex prompt formatting server-side.
- **PostgreSQL & Prisma**: Chosen as the primary database for robust, relational data storage. Prisma's `db push` is used in the Dockerfile for a zero-config setup.
- **Local Filesystem Storage**: Audio files are saved to disk (`/uploads`) rather than storing base64 strings in the DB, preventing database bloat.
- **Redis Fallback**: Redis is used for caching, but the app is designed to gracefully fall back to direct DB queries if Redis is unavailable.
- **Asynchronous Processing**: BullMQ and Redis are used to decouple TTS generation from the main API thread, preventing UI blocking and improving scalability.

## Guidance for Future Extensions
When adding new features:
1. Maintain the dark/gold glassmorphism aesthetic.
2. Ensure any new API calls are routed through `server.ts` to protect secrets.
3. Update the `prisma/schema.prisma` and run `npx prisma db push` if data models change.
4. If implementing Vector DB features (e.g., semantic search), consider using `pgvector` to keep PostgreSQL as the single source of truth.
5. Always implement structured error handling using `src/utils/errors.ts` and log critical errors to the `ErrorLog` table.
