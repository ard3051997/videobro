
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const words = [
    "Limerence",
    "Redamancy",
    "Ethereal",
    "Ineffable",
    "Serendipity",
    "Sonder",
    "Yūgen"
];

const VALENTINE_REALITY_PROMPT = (word: string) => `
You are a witty, factual, and cynical historian/linguist.
The context is Valentine's Day, but we are the "Dictionary of Reality".
We de-romanticize concepts. We explain the biological, historical, or harsh truth behind pretty words.

Word: "${word}"

Structure:
Title: ${word}
Subtitle: [Short cynical definition]

What we think it means:
[The romanticized view]

What it actually is:
[The biological/psychological/historical reality. key is to be "Anti-Romance" but scientifically accurate.]

Why it's dangerous (or just mundane):
[A paragraph explaining why getting lost in this concept is a bad idea or just silly physics.]

Reality Check:
[A concluding punchy sentence or two.]

Tone: Dry, witty, "Love is a chemical defect" vibe.
Output: Plain text, no markdown blocks.
`;

async function generateValentineDescriptions() {
    console.log("💔 Generating Reality-Check Valentine Descriptions...");

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GOOGLE_GEMINI_API_KEY");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const outDir = path.join(process.cwd(), 'out', 'descriptions', 'valentine');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    for (const word of words) {
        console.log(`   Generating for "${word}"...`);
        try {
            const result = await model.generateContent(VALENTINE_REALITY_PROMPT(word));
            const text = result.response.text().trim();

            const safeWord = word.toLowerCase().replace(/[^a-z0-9]/g, '_');
            fs.writeFileSync(path.join(outDir, `${safeWord}.txt`), text);
        } catch (e) {
            console.error(`Error for ${word}:`, e);
        }
    }
    console.log("✅ All descriptions generated in out/descriptions/valentine/");
}

generateValentineDescriptions();
