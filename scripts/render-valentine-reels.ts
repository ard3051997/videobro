
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { PexelsService } from '../src/services/pexels';
import { DictionaryService } from '../src/services/dictionary';
import { FreesoundService } from '../src/services/freesound';
import https from 'https';

// --- Reusing download logic from compare-aurora.ts ---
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

// Parse description to extract meaningful bits for Video
function parseDescriptionForVideo(text: string) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    // 1. Definition = The Subtitle (Punchy, cynical definition)
    // Find line starting with Subtitle:
    const subtitleLine = lines.find(l => l.startsWith('Subtitle:')) || "";
    // If found, strip prefix. If not found, fallback to line 1 (if line 0 is title)
    let definition = subtitleLine ? subtitleLine.replace('Subtitle:', '').trim() : (lines[1] || "");

    // 2. Example = "What it actually is" (The detailed reality check)
    // We need to robustly find this content even if it's on the same line.
    let example = "Reading deeper into reality...";

    const realityHeaderIndex = lines.findIndex(l => l.toLowerCase().includes("what it actually is"));
    if (realityHeaderIndex !== -1) {
        let realityText = "";

        // Check inline content
        const headerLine = lines[realityHeaderIndex];
        const sepIndex = headerLine.indexOf(':');
        if (sepIndex !== -1 && sepIndex < headerLine.length - 1) {
            realityText += headerLine.substring(sepIndex + 1).trim() + " ";
        }

        // Check subsequent lines
        for (let i = realityHeaderIndex + 1; i < lines.length; i++) {
            if (lines[i].includes("Why it") || lines[i].includes("Reality Check")) break;
            realityText += lines[i] + " ";
        }

        // Truncate for video readability (~2 sentences max)
        const sentences = realityText.split('. ');
        if (sentences.length > 0) {
            example = sentences[0] + ".";
            if (sentences[1]) example += " " + sentences[1] + ".";
        }
    }

    const titleLine = lines.find(l => l.startsWith('Title:')) || lines[0];
    return { title: titleLine.replace('Title:', '').trim(), definition, example };
}

async function renderValentineReels() {
    console.log("🎬 Starting Valentine Reels Batch Render...");

    const projectRoot = process.cwd();
    const sourceDir = path.join(projectRoot, 'out', 'descriptions', 'valentine');
    const downloadDir = path.join(projectRoot, 'public', 'downloads');
    if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });

    if (!fs.existsSync(sourceDir)) {
        console.error("No descriptions found! Run generate-valentine-descriptions first.");
        return;
    }

    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.txt'));
    const pexels = new PexelsService();
    const dictionary = new DictionaryService();
    // const freesound = new FreesoundService(); // Optional, skipping for speed/silence preference

    for (const file of files) {
        const word = file.replace('.txt', ''); // e.g. "limerence"
        console.log(`\n🌹 Processing Reel: ${word.toUpperCase()}`);

        // 1. Parse Text
        const textContent = fs.readFileSync(path.join(sourceDir, file), 'utf-8');
        const { title, definition, example } = parseDescriptionForVideo(textContent);

        // 2. Fetch Dictionary Data (Pronunciation/Etymology)
        console.log("   Fetching Dictionary info...");
        let pronunciation = "";
        let etymology = "";
        try {
            const dictData = await dictionary.getWordDetails(word);
            pronunciation = dictData?.phonetic || "";
            etymology = dictData?.origin || "";
        } catch (e) {
            console.warn("   Dictionary fetch failed, using defaults.");
        }

        // 3. Fetch "Dark Romantic" Video
        // To ensure variety, we mix the word itself with aesthetic keywords
        const aesthetics = ["dark red", "cinematic shadow", "gothic", "moody abstract", "ink in water"];
        const randomAesthetic = aesthetics[Math.floor(Math.random() * aesthetics.length)];
        const query = `${word} ${randomAesthetic} vertical`;

        console.log(`   Fetching Video for '${query}'...`);

        let mediaUrl = "";
        let mediaType = "video";
        let duration = 15; // Default

        // Force Pexels Video
        const videoResult = await pexels.searchVideos(query);
        if (videoResult) {
            console.log(`   Found video: ${videoResult.url}`);
            const videoFilename = `val-reel-${word}-${Date.now()}.mp4`;
            const videoPath = path.join(downloadDir, videoFilename);
            await downloadFile(videoResult.url, videoPath);
            mediaUrl = `staticFile("/downloads/${videoFilename}")`;
            duration = videoResult.duration;
        } else {
            console.warn("   No specific video found, trying generic backup.");
            const backupQuery = `dark red cinematic abstract`;
            const backupResult = await pexels.searchVideos(backupQuery);
            if (backupResult) {
                console.log(`   Found backup video: ${backupResult.url}`);
                const videoFilename = `val-reel-${word}-backup-${Date.now()}.mp4`;
                const videoPath = path.join(downloadDir, videoFilename);
                await downloadFile(backupResult.url, videoPath);
                mediaUrl = `staticFile("/downloads/${videoFilename}")`;
                duration = backupResult.duration;
            } else {
                // Final fallback to image
                console.warn("   No video found, falling back to image.");
                const imgUrl = await pexels.searchImages(`${word} dark aesthetic`);
                if (imgUrl) {
                    const imgFilename = `val-reel-img-${word}-${Date.now()}.jpg`;
                    const imgPath = path.join(downloadDir, imgFilename);
                    await downloadFile(imgUrl, imgPath);
                    mediaUrl = `staticFile("/downloads/${imgFilename}")`;
                    mediaType = 'image';
                }
            }
        }

        if (!mediaUrl) {
            console.error("   Skipping, no media.");
            continue;
        }

        // 4. Construct Data for Minimal Template
        const videoRequest = {
            videoId: `val-reel-${word}`,
            content: {
                word: title,
                definition: definition, // From our "Actually means"
                pronunciation: pronunciation,
                etymology: etymology,
                example: example // From our "Why it's dangerous"
            },
            media: {
                backgroundType: mediaType,
                backgroundUrl: mediaUrl,
                audioUrl: 'staticFile("audio.mp3")', // Default placeholder (silent/ambient)
                audioVolume: 0 // Muted as requested for manual Instagram add
            },
            styling: {
                template: 'minimal',
                primaryColor: '#8B0000', // Deep Red
                secondaryColor: '#FFD700', // Gold
                fontFamily: 'Serif' // Attempt to force serif if template supports it? Minimal uses Inter by default.
            },
            timing: {
                durationInSeconds: Math.min(duration, 15), // Max 15s for Shorts/Reels
                wordDisplayStart: 0,
                definitionDisplayStart: 2
            }
        };

        // Write temp Daily JSON
        const outputPath = path.join(projectRoot, 'public', 'daily.json');
        fs.writeFileSync(outputPath, JSON.stringify(videoRequest, null, 2));

        // 5. Render
        const outFile = `out/reels/valentine_${word}.mp4`;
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
            console.error(`   ❌ Failed to render ${word}`);
        }
    }

    console.log("\n🏁 Reels Batch Complete!");
}

renderValentineReels();
