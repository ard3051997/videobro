# AI Video Generation Pipeline Guide

This project automates the creation of "Word of the Day" style videos for social media (Instagram Reels/TikTok). It uses AI to select words, define them, and pick matching visual/audio assets from stock libraries.

## 1. Prerequisites

You need API keys for the third-party services used in this pipeline.

Create a `.env` file in the root directory with the following keys:

```env
# Google Gemini (for Creative Direction, Word Selection, Enrichment)
# Get key: https://aistudio.google.com/app/apikey
GOOGLE_GEMINI_API_KEY=your_gemini_key

# Pixabay (for Background Videos/Images)
# Get key: https://pixabay.com/api/docs/
PIXABAY_API_KEY=your_pixabay_key

# Freesound (for Background Ambient Audio)
# Get key: https://freesound.org/help/developers/
FREESOUND_API_KEY=your_freesound_key
```

## 2. Installation

Install the Node.js dependencies:

```bash
npm install
```

## 3. Running the System

To start the system, run the development command. This starts two services:
1. **Director Server** (Port 3001): An API to handle generation and rendering tasks.
2. **Remotion Studio** (Port 3000): A visual editor to preview the generated video.

```bash
npm run dev
```

## 4. Workflow

### Step A: Generate Content
You can generate a new video configuration (images, audio, text) using the API or the CLI.

**Option 1: Using the API (while `npm run dev` is running)**
Open a new terminal and run:

```bash
# Generate for a random/AI-selected word
curl -X POST http://localhost:3001/api/generate

# Generate for a specific word
curl -X POST -H "Content-Type: application/json" -d '{"word":"petrichor"}' http://localhost:3001/api/generate
```

**Option 2: Using the CLI (Manual)**
```bash
# Random/AI Word
npx tsx scripts/generate-daily.ts

# Specific Word
npx tsx scripts/generate-daily.ts --word=petrichor
```

*This process downloads assets to `public/downloads` and creates a `public/daily.json` file.*

### Step B: Preview
Once generation is complete, the **Remotion Studio** (http://localhost:3000) will automatically update to show the new video. You can play it to see if the timing and assets look good.

### Step C: Render Video
To produce the final MP4 file:

**Option 1: Using the API**
```bash
# This will render the current configuration to out/word.mp4
curl -X POST -H "Content-Type: application/json" -d '{"word":"petrichor"}' http://localhost:3001/api/render
```

**Option 2: Using the CLI**
```bash
# Render the 'Minimal' composition
npx remotion render Minimal out/video.mp4
```

The output video will be saved in the `out/` directory.

## System Architecture

- **`server.ts`**: The backend server that orchestrates the workflow.
- **`scripts/generate-daily.ts`**: The main script that:
    1. Picks a word (or accepts one).
    2. Fetches definitions (Dictionary API + AI enrichment).
    3. Consults Gemini AI for "Creative Direction" (Mood, Search Queries).
    4. Downloads media from Pixabay and Freesound.
    5. Saves `daily.json`.
- **`src/main.tsx`**: The Remotion entry point. It reads `daily.json` and renders the video.
- **`src/templates/Minimal.tsx`**: The React component that defines the video layout and animations.
