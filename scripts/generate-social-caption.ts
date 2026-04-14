
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const word = "Aurora";

async function generateSocialCaption() {
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing API Key");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    I have created a "Dictionary of Reality" post about the word: "${word}".
    The vibe is: Anti-romantic, factual, scientific, slightly cynical but educational. "Stop mythologizing, start understanding."

    Write a social media caption (Instagram/TikTok) for this post.
    
    Structure:
    1. A short, catchy hook (1 sentence).
    2. A brief summary of why the "romantic" view is wrong (1-2 sentences).
    3. A "Swipe to learn" or "Watch to see" call to action.
    4. 5-7 relevant hashtags.
    
    Do NOT include the full definition. The post itself has the details.
    `;

    const result = await model.generateContent(prompt);
    console.log(result.response.text());
}

generateSocialCaption();
