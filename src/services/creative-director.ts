import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

export interface VisualPlan {
    pixabayQuery: string;
    pixabayVideoType: 'all' | 'film' | 'animation';
    mood: string;
    colorPalette: {
        primary: string;
        secondary: string;
    };
    soundQuery: string;
    soundMood: string;
    reasoning: string;
}

export class CreativeDirectorService {
    private genAI: GoogleGenerativeAI;
    private model: any;

    constructor() {
        const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error("Missing GOOGLE_GEMINI_API_KEY");
        }
        this.genAI = new GoogleGenerativeAI(apiKey);
        // Use gemini-2.0-flash-exp if available, or gemini-pro (1.5-flash is also stable)
        // trying gemini-1.5-flash for speed and reliability
        this.model = this.genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    }

    async generateVisualPlan(word: string, definition: string): Promise<VisualPlan> {
        const prompt = `
    You are an expert video director for Instagram Reels.
    I have a word: "${word}".
    Definition: "${definition}".

    I need you to design the visual aesthetic for a 15-second quote video.
    
    Output a JSON object with the following fields:
    1. pixabayQuery: A search term for Pixabay to find a background video. MUST be 1 or 2 words maximum. (e.g., "blur rain", "forest mist", "abstract gold"). It should be visually stunning and related to the mood.
    2. pixabayVideoType: "film" or "animation".
    3. mood: A single adjective describing the vibe (e.g., "calm", "energetic", "melancholic").
    4. colorPalette: An object with "primary" (hex code for background overlay, usually dark) and "secondary" (hex code for text, usually light/white) colors. Ensure high contrast.
    5. soundQuery: A search term for Freesound.org to find background audio/music. MUST be 1 or 2 words. (e.g. "ambient drone", "nature calm", "city noise").
    6. soundMood: A short phrase describing the audio vibe.
    7. reasoning: A short sentence explaining your choice.

    Return ONLY the valid JSON string. Do not include markdown formatting.
    `;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // Clean up potential markdown code blocks
            const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

            return JSON.parse(jsonString) as VisualPlan;

        } catch (error: any) {
            console.error("Creative Director (Gemini) failed:", error);
            // Fallback
            return {
                pixabayQuery: "abstract aesthetic",
                pixabayVideoType: "all",
                mood: "neutral",
                colorPalette: { primary: "#000000", secondary: "#ffffff" },
                soundQuery: "ambient",
                soundMood: "neutral",
                reasoning: "Fallback due to AI error."
            };
        }
    }
    async generateInterestingWord(history: string[]): Promise<string> {
        const recentHistory = history.slice(-50).join(", ");

        const prompt = `
        You are a linguistics expert. Generate ONE interesting, obscure, beautiful, or rare English word.
        Crucial: It must NOT be one of these words: [${recentHistory}]
        
        The word should be suitable for a short 15s educational video. 
        Avoid very common words.
        Prefer words like "Petrichor", "Sonder", "Vellichor".

        Return ONLY the word as a string. No punctuation, no quotes.
        `;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim().replace(/['"]/g, '');
        } catch (error) {
            console.error("AI Word Gen failed:", error);
            const fallbacks = ["Serendipity", "Ebullience", "Halcyon"];
            return fallbacks[Math.floor(Math.random() * fallbacks.length)];
        }
    }

    async enrichWordData(word: string, currentData: any): Promise<any> {
        const prompt = `
        Word: "${word}".
        Current Data: ${JSON.stringify(currentData)}

        Fill MISSING fields:
        - definition (max 15 words)
        - pronunciation (IPA)
        - etymology (short origin)
        - example (short sentence)

        Output valid JSON only.
        `;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
            const enriched = JSON.parse(jsonString);

            return { ...currentData, ...enriched };
        } catch (error) {
            console.error("AI Enrichment failed:", error);
            return currentData;
        }
    }
}
