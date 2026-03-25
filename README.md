# AuraVoice TTS

AuraVoice TTS is a premium, production-ready Text-to-Speech application powered by Google's Gemini AI. It features a futuristic dark glassmorphism design, real-time audio generation, cost tracking, and advanced voice controls including SSML and emotion presets.

## Key Features
- **High-Quality TTS**: Powered by `gemini-2.5-flash-preview-tts`.
- **Async Job Queue**: Robust background processing using BullMQ and Redis to prevent UI blocking during generation.
- **Text Optimizer**: Non-destructive text cleaning using `gemini-3-flash-preview` to improve speech flow without altering meaning.
- **Advanced Voice Controls**: Support for SSML, emotion presets, speed adjustment, and multiple languages.
- **Zero-Config Database**: Embedded PostgreSQL and Redis via Docker for persistent storage, cost tracking, history management, and job queuing.
- **Cost Tracking**: Live dashboard monitoring character usage and estimated API costs, stored securely in the database.
- **Local History**: Server-side audio generation and local filesystem storage for saving and replaying past audio generations.
- **Premium UI**: 4K-ready, futuristic dark theme with gold/silver accents and glassmorphism.

## Prerequisites
- **Docker Desktop** (Recommended for Windows/Mac)
- **Node.js 22+** (For local development without Docker)
- **Gemini API Key**: You need an active API key from Google AI Studio.

## Recommended Setup (Windows One-Click)

1. Clone or download this repository.
2. Rename `.env.example` to `.env` and insert your `GEMINI_API_KEY`.
3. Double-click `start.bat`.

The script will automatically check for Docker, build the images, start the containers (App, PostgreSQL, Redis), run database migrations, and open the application in your default browser (`http://localhost:3478`).

## Local Setup (Without Docker)

If you prefer to run the application natively:

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Configure Environment**:
   Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`. You will also need a running PostgreSQL instance and configure `DATABASE_URL`.
3. **Run Migrations**:
   ```bash
   npx prisma db push
   ```
4. **Start Development Server**:
   ```bash
   npm run dev
   ```
5. **Build for Production**:
   ```bash
   npm run build
   npm start
   ```

## Usage Instructions
1. **Input Text**: Type or paste your text into the main text area.
2. **Optimize (Optional)**: Click "Text Optimieren" to automatically clean up markdown or special characters that might disrupt the TTS engine.
3. **Configure Voice**: Use the right-hand panel to select the language, voice, speed, and emotional preset. Toggle "SSML Modus" if you are using raw SSML tags.
4. **Generate**: Click "Audio Generieren". The audio will play automatically once ready.
5. **History**: Switch to the "Verlauf" tab to view, replay, or delete past generations.

## Troubleshooting

- **Docker fails to start**: Ensure Docker Desktop is running and you have virtualization enabled in your BIOS.
- **API Errors / Audio not generating**: Check your `.env` file to ensure the `GEMINI_API_KEY` is correct and has not exceeded its quota.
- **Port 3478 is in use**: If another application is using port 3478, modify the `docker-compose.yml` port mapping (e.g., `"8080:3000"`).

## API Keys and Cost
This application uses the Google Gemini API. While there is a free tier available, high-volume usage may incur costs. The application includes a built-in cost tracker that estimates usage based on character count. Please monitor your Google Cloud Console for actual billing metrics.
