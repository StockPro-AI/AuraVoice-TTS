# Context for AI Agents

## Project Goal
AuraVoice TTS is a premium, production-ready Text-to-Speech application. It aims to provide high-quality voice synthesis with advanced controls (SSML, emotion presets) wrapped in a visually stunning, futuristic glassmorphism UI.

## System Overview
- **Stack**: React 19, Vite, Tailwind CSS v4, Express, Node.js.
- **AI Integration**: `@google/genai` SDK.
- **Storage**: IndexedDB for audio history, LocalStorage for cost tracking.
- **Infrastructure**: Docker, Docker Compose, Windows BAT script.

## Key Files and Responsibilities
- `server.ts`: Express backend. Handles API routes (`/api/tts`, `/api/optimize`), Vite middleware, and secure Gemini API communication.
- `src/App.tsx`: Main React component. Manages state, API calls, and layout.
- `src/utils/errors.ts`: Centralized error handling definitions and parsers.
- `src/store/audioStore.ts`: IndexedDB wrapper for saving/loading audio history.
- `src/store/costStore.ts`: LocalStorage wrapper for tracking API usage costs.
- `src/index.css`: Tailwind imports and custom CSS variables defining the glassmorphism and gold/silver design system.

## Build and Run Instructions
- **Local Dev**: `npm run dev` (starts `tsx server.ts`).
- **Production Build**: `npm run build` then `npm start`.
- **Docker**: `docker-compose up -d --build`.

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
- **Custom Express Server**: Chosen over a pure SPA to securely hide the `GEMINI_API_KEY` and handle complex prompt formatting (SSML/Presets) server-side.
- **IndexedDB**: Chosen for history storage because base64 audio strings easily exceed `localStorage` quota limits (5MB).

## Guidance for Future Extensions
When adding new features:
1. Maintain the dark/gold glassmorphism aesthetic.
2. Ensure any new API calls are routed through `server.ts` to protect secrets.
3. Update the `CostDashboard` if new models with different pricing are introduced.
4. Always implement structured error handling using `src/utils/errors.ts`.
