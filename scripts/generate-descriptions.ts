
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const words = [
    "Serendipity",
    "Petrichor",
    "Ephemeral",
    "Luminous",
    "Solitude",
    "Aurora",
    "Velocity",
    "Qualia"
];

const PROMPT_TEMPLATE = (word: string) => `
You are a witty, factual, and slightly cynical historian/linguist.
I need a social media caption for the word: "${word}".

Follow this EXACT format structure (do not change the headers):

${word}: [Definition]. Period.

[A short paragraph explaining its historical use, scientific context, or poetic significance. Explain what it was used for or why it matters.]

What it actually did (no romance):
[Bullet point 1: A dry factual statement about its function or nature]
[Bullet point 2: Another fact]
[Bullet point 3: Another fact]
[Bullet point 4: Another fact]

Reality check:
[A paragraph demystifying it. If people romanticize it, explain why it's actually mundane or practical. Or explain its scientific grounding. Use a "slide rule of the medieval world" type analogy if applicable.]

Why it still matters:
[A concluding paragraph about why this concept is still relevant today, perhaps contrasting it with modern technology or mindset.]

Tone: Educational, slightly dry, authoritative, but engaging.
No markdown code blocks. Just the plain text.
`;

async function generateDescriptions() {
    console.log("📝 Generating Descriptions for Instagram/YouTube...");

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GOOGLE_GEMINI_API_KEY");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const outDir = path.join(process.cwd(), 'out', 'descriptions');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    for (const [index, word] of words.entries()) {
        console.log(`[${index + 1}/${words.length}] Writing description for "${word}"...`);

        try {
            const prompt = PROMPT_TEMPLATE(word);
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text().trim();

            const safeWord = word.toLowerCase().replace(/[^a-z0-9]/g, '_');
            const filePath = path.join(outDir, `${safeWord}.txt`);

            fs.writeFileSync(filePath, text);
            console.log(`✅ Saved to out/descriptions/${safeWord}.txt`);

        } catch (error) {
            console.error(`❌ Failed to generate for "${word}":`, error);
        }
    }

    console.log("\n🎉 All descriptions generated!");
}

generateDescriptions();
