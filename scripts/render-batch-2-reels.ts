import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { PexelsService } from '../src/services/pexels';
import { DictionaryService } from '../src/services/dictionary';
import { CreativeDirectorService } from '../src/services/creative-director';
import { FreesoundService } from '../src/services/freesound';
import https from 'https';

// --- Helper Functions ---
async function downloadFile(url: string, dest: string) {
    console.log(`⬇️ Downloading ${url} to ${dest}...`);
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download '${url}' (${response.statusCode})`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve(true);
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => { });
            reject(err);
        });
    });
}

function parseBatch2ForVideo(text: string) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    // Line 1: Word: Definition. Period.
    const line1 = lines[0];
    const colonIndex = line1.indexOf(':');
    const word = line1.substring(0, colonIndex).trim();
    const definition = line1.substring(colonIndex + 1).trim();

    // Line 2: Etymology paragraph (Paragraph 1)
    const etymologyText = lines[1] || "";
    // Get first sentence of etymology
    const firstEtymologySentence = etymologyText.split(/[.!?]/)[0] + ".";

    // Reality check paragraph (Usually line 10 or searching for "Reality check:")
    let realityCheck = "";
    const realityHeaderIndex = lines.findIndex(l => l.toLowerCase().startsWith("reality check:"));
    if (realityHeaderIndex !== -1) {
        realityCheck = lines[realityHeaderIndex].replace(/reality check:/i, "").trim();
    } else {
        // Fallback: look for a paragraph that isn't a list or the title
        for (let i = 2; i < lines.length; i++) {
            if (lines[i].length > 50 && !lines[i].startsWith("-")) {
                realityCheck = lines[i];
                break;
            }
        }
    }

    // Truncate example for video readability (max 2 sentences)
    const sentences = realityCheck.split('. ');
    let example = sentences[0];
    if (sentences[1]) example += ". " + sentences[1];
    if (!example.endsWith(".")) example += ".";

    return { word, definition, etymology: firstEtymologySentence, example };
}

async function renderBatch2Reels() {
    console.log("🎬 Starting Batch 2 Reels Rendering (Restored Logic)...");

    const projectRoot = process.cwd();
    const sourceDir = path.join(projectRoot, 'out', 'descriptions', 'batch2');
    const downloadDir = path.join(projectRoot, 'public', 'downloads');
    if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });

    if (!fs.existsSync(sourceDir)) {
        console.error("No descriptions found! Run generate-batch-2 first.");
        return;
    }

    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.txt'));
    const pexels = new PexelsService();
    const dictionary = new DictionaryService();
    const director = new CreativeDirectorService();
    const freesound = new FreesoundService();

    for (const file of files) {
        const wordKey = file.replace('.txt', '');
        console.log(`\n📦 Processing Reel: ${wordKey.toUpperCase()}`);

        const textContent = fs.readFileSync(path.join(sourceDir, file), 'utf-8');
        const { word, definition, etymology, example } = parseBatch2ForVideo(textContent);

        console.log(`   Word: ${word}`);
        console.log(`   Def: ${definition}`);

        // 1. Consultation with AI Director for visuals/sound
        console.log("   🧠 Consulting Creative Director...");
        const visualPlan = await director.generateVisualPlan(word, definition);
        console.log(`   - Prompt: "${visualPlan.pixabayQuery}"`);
        console.log(`   - Sound: "${visualPlan.soundQuery}"`);

        // 2. Fetch Dictionary Data (Pronunciation)
        let pronunciation = "";
        try {
            const dictData = await dictionary.getWordDetails(wordKey);
            pronunciation = dictData?.phonetic || "";
        } catch (e) {
            console.warn("   Dictionary fetch failed.");
        }

        // 3. Fetch Video (Using AI Query)
        const query = `${visualPlan.pixabayQuery} vertical`;
        console.log(`   Fetching Video for '${query}'...`);

        let mediaUrl = "";
        let mediaType = "video";
        let duration = 15;

        const videoResult = await pexels.searchVideos(query);
        if (videoResult) {
            const videoFilename = `b2-v-${wordKey}-${Date.now()}.mp4`;
            const videoPath = path.join(downloadDir, videoFilename);
            await downloadFile(videoResult.url, videoPath);
            mediaUrl = `staticFile("/downloads/${videoFilename}")`;
            duration = videoResult.duration;
        } else {
            console.warn("   No video found, falling back to image.");
            const imgUrl = await pexels.searchImages(visualPlan.pixabayQuery);
            if (imgUrl) {
                const imgFilename = `b2-i-${wordKey}-${Date.now()}.jpg`;
                const imgPath = path.join(downloadDir, imgFilename);
                await downloadFile(imgUrl, imgPath);
                mediaUrl = `staticFile("/downloads/${imgFilename}")`;
                mediaType = 'image';
            }
        }

        if (!mediaUrl) continue;

        // 4. Fetch Audio
        console.log("   🎵 Fetching Audio...");
        let audioUrl = 'staticFile("audio.mp3")'; // Default audio
        try {
            const rawAudioUrl = await freesound.searchSound(visualPlan.soundQuery);
            if (rawAudioUrl) {
                const audioFilename = `b2-a-${wordKey}-${Date.now()}.mp3`;
                const audioPath = path.join(downloadDir, audioFilename);
                await downloadFile(rawAudioUrl, audioPath);
                audioUrl = `staticFile("/downloads/${audioFilename}")`;
            }
        } catch (e) {
            console.warn("   Audio fetch failed.");
        }

        // 5. Construct Data
        const videoRequest = {
            videoId: `batch2-${wordKey}`,
            content: {
                word,
                definition,
                pronunciation,
                etymology,
                example
            },
            media: {
                backgroundType: mediaType,
                backgroundUrl: mediaUrl,
                audioUrl,
                audioVolume: 0.5
            },
            styling: {
                template: 'minimal',
                primaryColor: visualPlan.colorPalette.primary || '#111111',
                secondaryColor: visualPlan.colorPalette.secondary || '#FFFFFF',
                fontFamily: 'sans-serif'
            },
            timing: {
                durationInSeconds: Math.min(duration, 15),
                wordDisplayStart: 0,
                definitionDisplayStart: 2
            }
        };

        const outputPath = path.join(projectRoot, 'public', 'daily.json');
        fs.writeFileSync(outputPath, JSON.stringify(videoRequest, null, 2));

        // 6. Render
        const outFile = `out/reels/batch2_${wordKey}.mp4`;
        const outDirP = path.dirname(outFile);
        if (!fs.existsSync(outDirP)) fs.mkdirSync(outDirP, { recursive: true });

        console.log(`   🚀 Rendering to ${outFile}...`);
        try {
            execSync(`npx remotion render Minimal ${outFile} --props='{"isRendering":true}'`, {
                cwd: projectRoot,
                stdio: 'inherit'
            });
            console.log(`   ✅ Done: ${outFile}`);
        } catch (e) {
            console.error(`   ❌ Failed to render ${wordKey}`);
        }
    }

    console.log("\n🏁 Batch 2 Reels Complete!");
}

renderBatch2Reels();
