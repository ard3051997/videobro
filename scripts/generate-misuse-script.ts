
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

async function generateMisuseScript() {
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing API Key");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    I need a script for a "Carousel" post about commonly misused words.
    
    Format Logic:
    Slide 1: Title "STOP MISUSING THESE WORDS" + subtitle "You might be using these wrong."
    Slides 2-5: The Words.
    Slide 6: Outro.

    The first word MUST be "Notorious".
    Pick 3 other words that are commonly misused in a similar way (e.g. Enormity, Bemused, Disinterested, Ironically, Effect/Affect, etc.).

    For each word slide, I need strictly this structure in the JSON object:
    - type: "misuse"
    - title: [The Word]
    - pronunciation: [IPA or phonetic]
    - meaning: [The actual correct definition]
    - misuse: [How people wrongly use it]
    - alternative: [The word they SHOULD use for that wrong context]

    Output strictly in this JSON format:
    [
        { "type": "title", "title": "...", "content": "..." },
        { 
            "type": "misuse", 
            "title": "Notorious", 
            "pronunciation": "/noʊˈtɔːriəs/", 
            "meaning": "Famous or well known, typically for some bad quality or deed.", 
            "misuse": "Used to simply mean 'Famous' or 'Well-known' in a neutral/positive way.", 
            "alternative": "Use 'Renowned', 'Famous', or 'Notable' instead." 
        },
        ... (3 other words) ...
        { "type": "text", "title": "Save This", "content": "Save this post to avoid future embarrassment." }
    ]
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();

    console.log(text);

    fs.writeFileSync(path.join(process.cwd(), 'out', 'script_misuse.json'), text);
}

generateMisuseScript();
