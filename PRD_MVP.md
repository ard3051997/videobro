# PRD: Content Generation Engine (Web App)

## 1. Executive Summary
The **Content Generation Engine** is a standalone web application designed to democratize video creation. Users can generate high-quality, short-form videos from open-ended text prompts or by uploading reference images/videos to guide the style.

## 2. Core Objectives
- **Generic Content Scope**: Move beyond quotes/vocabulary to support any topic (e.g., history, news, storytelling, facts).
- **Visual Template Generation**: Ability to reverse-engineer a video template from a provided reference image or video.
- **Isolation**: Built as a separate Next.js web app to ensure stability of the core Remotion project.
- **Aesthetic Excellence**: High-quality UI using **shadcn/ui** with a "New York" or "Default" style (clean, professional).

## 3. Targeted MVP Features

### 3.1 The "Magic Box" (Prompt Interface)
- **Input**: A central text area for the prompt (e.g., "Explain quantum computing in 30 seconds").
- **Reference Upload**: A drag-and-drop zone for reference images/videos to influence the generated template.
- **Style Selector**: Dropdown to choose broad styles (Documentary, Minimalist, Fast-Paced).

### 3.2 Template Generation Engine (The "Vision")
- **Analysis**: Use a Vision LLM (e.g., Gemini Pro Vision, GPT-4o) to analyze uploaded reference media.
- **Extraction**: Identify key visual elements (font styles, color palettes, animation types).
- **Code Generation**: Automatically generate a Remotion composition (React component) that mimics the reference style.

### 3.3 Dashboard & Library
- **Project View**: See all generated videos with their prompts and status.
- **Player**: Integrated video player to preview generated content.
- **Export**: Download or directly publish (future).

## 4. Technical Stack
| Component | Technology |
| :--- | :--- |
| **Framework** | Next.js 14+ (App Router) |
| **Styling** | Tailwind CSS + **shadcn/ui** |
| **State Management** | Zustand or React Context |
| **Backend Integration** | API Routes to communicate with local Remotion renderer |
| **AI (LLM)** | Google Gemini (Gemini Pro Vision for image analysis) |
| **Video Engine** | Remotion (running in separate process/server) |

## 5. Implementation Plan
1.  **Initialize Web App**: specific Next.js setup with shadcn/ui.
2.  **UI Construction**: Build the Dashboard, Prompt Input, and File Upload components.
3.  **Backend Bridge**: Create API endpoints in Next.js to trigger the local Remotion rendering server.
4.  **Template Logic**: Implement the "Image-to-Template" analysis using Gemini Vision.

## 6. Questions & Next Steps
- **Reference**: How strictly should the "Template Generation" match the reference? (e.g., just colors/fonts vs. exact layout replication).
- **Data**: Where should we store the generated templates? (JSON metadata vs. actual TSX files).
