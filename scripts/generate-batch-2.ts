
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const words = [
    "Pluviophile",
    "Clinomania",
    "Tsundoku",
    "Thalassophile",
    "Nemophilist",
    "Astrophile",
    "Nyctophilia"
];

const AURORA_STYLE_PROMPT = (word: string) => `
You are the "Dictionary of Reality". We de-romanticize pretty words with science, history, and cynicism.

Word: "${word}"

Structure Requirement:
1. Title: ${word}: [Short Definition]. Period.
2. [Paragraph 1]: Etymology + The romantic/mythological view. Write this like a standard encyclopedia entry but slightly elevated.
3. What it actually is (no romance):
   - [Bullet point 1: Biological/Evolutionary reason or cynical observation]
   - [Bullet point 2]
   - [Bullet point 3]
4. Reality check: [Paragraph explaining the harsh truth, e.g. dopamine loops, depression, danger, etc.]
5. Why it still matters: [A slightly more positive but grounded conclusion].

Tone: Witty, scientific, slightly cynical but undeniably true.
Example for "Aurora":
"Aurora: Dawn. Period.
Aurora, meaning 'dawn' in Latin...
What it actually did (no romance):
- Gave artists a really cool lighting effect...
Reality check:
It's essentially just space weather colliding with our planet's magnetic bubble...
Why it still matters:
...reminds us that some natural phenomena retain an inherent mystique..."

Output: Plain text, no markdown blocks.
`;

async function generateBatch2() {
    console.log("🌧️ Generating Batch 2 'Reality Check' Descriptions...");

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GOOGLE_GEMINI_API_KEY");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const outDir = path.join(process.cwd(), 'out', 'descriptions', 'batch2');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    for (const word of words) {
        console.log(`   Generating for "${word}"...`);
        try {
            const result = await model.generateContent(AURORA_STYLE_PROMPT(word));
            const text = result.response.text().trim();

            const safeWord = word.toLowerCase().replace(/[^a-z0-9]/g, '_');
            fs.writeFileSync(path.join(outDir, `${safeWord}.txt`), text);
        } catch (e) {
            console.error(`Error for ${word}:`, e);
        }
    }
    console.log("✅ All descriptions generated in out/descriptions/batch2/");
}

generateBatch2();
