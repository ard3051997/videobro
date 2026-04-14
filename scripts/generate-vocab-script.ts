
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

async function generateSynonymsScript() {
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing API Key");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    I need a script for a "Carousel" educational post.
    Title: "4 Words To Not Sound Repetitive"
    
    Target Audience: Professionals who want to sound smarter in emails.
    Tone: Professional, helpful, concise.

    I have 4 specific advanced words I want to teach:
    1. Compelling (Instead of Interesting)
    2. Cognizant (Instead of Aware)
    3. Efficacious (Instead of Effective)
    4. Noteworthy (Instead of Important)

    Structure:
    1. Slide 1: Title ("4 Words To Not Sound Repetitive") + Subtitle ("Upgrade your professional vocabulary.")
    2. Slide 2: Focus on "Compelling". Content should be explaining "Instead of 'Interesting', use 'Compelling'" with a brief example.
    3. Slide 3: Focus on "Cognizant". Content should be explaining what it replaces (Aware) with a brief example.
    4. Slide 4: Focus on "Efficacious". Content should be explaining what it replaces (Effective) with a brief example.
    5. Slide 5: Focus on "Noteworthy". Content should be explaining what it replaces (Important) with a brief example.
    6. Slide 6: Outro ("Save this for your next meeting.")

    Output strictly in this JSON format:
    [
        { "type": "title", "title": "...", "content": "..." },
        { "type": "text", "title": "1. Compelling", "content": "Instead of 'Interesting'...\n\nExample: ..." },
        { "type": "text", "title": "2. Cognizant", "content": "Instead of 'Aware'...\n\nExample: ..." },
        { "type": "text", "title": "3. Efficacious", "content": "Instead of 'Effective'...\n\nExample: ..." },
        { "type": "text", "title": "4. Noteworthy", "content": "Instead of 'Important'...\n\nExample: ..." },
        { "type": "text", "title": "Save This", "content": "..." }
    ]
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();

    console.log(text);

    // Save to a file for review
    fs.writeFileSync(path.join(process.cwd(), 'out', 'script_vocabulary.json'), text);
}

generateSynonymsScript();
