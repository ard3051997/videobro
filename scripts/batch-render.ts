
import { execSync } from 'child_process';
import path from 'path';

const words = [
    "Serendipity",
    "Petrichor",
    "Ephemeral",
    "Luminous",
    "Solitude",
    "Aurora",
    "Velocity"
];

async function runBatch() {
    console.log(`🚀 Starting batch render for ${words.length} videos...`);
    const projectRoot = process.cwd();

    for (const [index, word] of words.entries()) {
        const wordClean = word.trim();
        const wordSafe = wordClean.toLowerCase().replace(/[^a-z0-9]/g, '_');

        console.log(`\n--------------------------------------------------`);
        console.log(`🎬 Processing ${index + 1}/${words.length}: "${wordClean}"`);
        console.log(`--------------------------------------------------`);

        try {
            // 1. Generate Data
            console.log(`[1/2] Generating content for "${wordClean}"...`);
            // We use stdio: 'inherit' to show the output of the generation script
            execSync(`npx tsx scripts/generate-daily.ts --word=${wordClean}`, {
                cwd: projectRoot,
                stdio: 'inherit'
            });

            // 2. Render Video
            console.log(`\n[2/2] Rendering video to out/${wordSafe}.mp4...`);
            execSync(`npx remotion render Minimal out/${wordSafe}.mp4 --props='{"isRendering":true}'`, {
                cwd: projectRoot,
                stdio: 'inherit'
            });

            console.log(`✅ Completed "${wordClean}"`);

        } catch (error) {
            console.error(`❌ Failed to process "${wordClean}"`);
            console.error(error);
            // Continue to next word even if one fails
        }
    }

    console.log(`\n🎉 Batch processing complete! Check the /out directory.`);
}

runBatch();
