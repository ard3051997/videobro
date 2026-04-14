
import { WordSource } from '../src/services/word-source';
import { DictionaryService } from '../src/services/dictionary';
import { CreativeDirectorService } from '../src/services/creative-director';
import { PixabayService } from '../src/services/pixabay';
import { PexelsService } from '../src/services/pexels';
import { FreesoundService } from '../src/services/freesound';
import fs from 'fs';
import path from 'path';
import https from 'https';
import { execSync } from 'child_process';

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

// History Handling
const HISTORY_FILE = path.join(process.cwd(), 'src', 'data', 'history.json');
async function getHistory(): Promise<string[]> {
    if (fs.existsSync(HISTORY_FILE)) {
        return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    }
    return [];
}
async function addToHistory(word: string) {
    const history = await getHistory();
    if (!history.includes(word)) {
        history.push(word);
        fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
    }
}

async function generateComparison(provider: 'pexels' | 'pixabay') {
    const word = "aurora";
    console.log(`\n\n🎬 Starting Generation for "${word}" using [${provider.toUpperCase()}]...`);

    try {
        const wordData = { word: word };

        // 2. Get Dictionary Data
        const dictService = new DictionaryService();
        let dictData = await dictService.getWordDetails(wordData.word);

        let definition = dictData?.meanings[0]?.definitions[0]?.definition || "Searching...";
        let pronunciation = dictData?.phonetic;
        let etymology = dictData?.origin;
        let example = dictData?.meanings[0]?.definitions[0]?.example;

        // 3. Creative Director
        console.log("🧠 Consulting Creative Director (AI)...");
        const director = new CreativeDirectorService();

        // Use a cached or enriched data if possible, for comparison consistency
        // But for simply regenerating, we run the flow.
        const currentData = { word: wordData.word, definition, pronunciation, etymology, example };
        const enriched = await director.enrichWordData(wordData.word, currentData);

        definition = enriched.definition || definition;
        pronunciation = enriched.pronunciation || pronunciation;
        etymology = enriched.etymology || etymology;
        example = enriched.example || example;

        const visualPlan = await director.generateVisualPlan(wordData.word, definition);
        console.log(`✅ Visual Plan: "${visualPlan.pixabayQuery}" (${visualPlan.mood})`);

        // 4. Fetch Assets
        console.log(`🎨 Fetching Assets from ${provider.toUpperCase()}...`);
        const pexels = new PexelsService();
        const pixabay = new PixabayService();

        const downloadDir = path.join(process.cwd(), 'public', 'downloads');
        if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });

        // Force provider selection
        let searchResult = null;
        if (provider === 'pexels') {
            searchResult = await pexels.searchVideos(visualPlan.pixabayQuery);
        } else {
            searchResult = await pixabay.searchVideos(visualPlan.pixabayQuery, 'all');
        }

        let mediaUrl = null;
        let mediaType = 'video';
        let mediaDuration = 15;

        if (searchResult && typeof searchResult === 'object' && searchResult.url) {
            const videoData = searchResult as { url: string, duration: number };
            console.log(`   found video: ${videoData.url} (${videoData.duration}s)`);
            mediaDuration = videoData.duration;

            const videoFilename = `compare-${provider}-${Date.now()}.mp4`;
            const videoPath = path.join(downloadDir, videoFilename);
            await downloadFile(videoData.url, videoPath);
            mediaUrl = `staticFile("/downloads/${videoFilename}")`;
        } else {
            console.warn(`   No video found on ${provider}.`);
            // Try image?
            let imageUrl = null;
            if (provider === 'pexels') imageUrl = await pexels.searchImages(visualPlan.pixabayQuery);
            else imageUrl = await pixabay.searchImages(visualPlan.pixabayQuery);

            if (imageUrl) {
                const imageFilename = `compare-img-${provider}-${Date.now()}.jpg`;
                const imagePath = path.join(downloadDir, imageFilename);
                await downloadFile(imageUrl, imagePath);
                mediaUrl = `staticFile("/downloads/${imageFilename}")`;
                mediaType = 'image';
            }
        }

        if (!mediaUrl) throw new Error("No assets found");

        // 5. Audio (reuse Freesound)
        console.log("🎵 Fetching Audio...");
        let audioUrl = null;
        try {
            const freesound = new FreesoundService();
            const rawAudioUrl = await freesound.searchSound(visualPlan.soundQuery);
            if (rawAudioUrl) {
                const audioFilename = `audio-${Date.now()}.mp3`;
                await downloadFile(rawAudioUrl, path.join(downloadDir, audioFilename));
                audioUrl = `staticFile("/downloads/${audioFilename}")`;
            }
        } catch (e) {
            console.warn("Audio failed, default.");
        }

        const finalDuration = Math.min(15, mediaDuration);

        // 7. Write Data
        const finalVideoRequest = {
            videoId: `compare-${provider}`,
            content: {
                word: wordData.word,
                definition, pronunciation, etymology, example
            },
            media: {
                backgroundType: mediaType,
                backgroundUrl: mediaUrl,
                audioUrl: audioUrl || 'staticFile("audio.mp3")',
                audioVolume: 0.5
            },
            styling: {
                template: 'minimal',
                primaryColor: visualPlan.colorPalette.primary,
                secondaryColor: visualPlan.colorPalette.secondary,
                fontFamily: 'Inter'
            },
            timing: {
                durationInSeconds: finalDuration,
                wordDisplayStart: 0,
                definitionDisplayStart: 2
            }
        };

        const outputPath = path.join(process.cwd(), 'public', 'daily.json');
        fs.writeFileSync(outputPath, JSON.stringify(finalVideoRequest, null, 2));

        // Render
        const outFile = `out/aurora_${provider}.mp4`;
        console.log(`🚀 Rendering to ${outFile}...`);
        execSync(`npx remotion render Minimal ${outFile} --props='{"isRendering":true}'`, {
            cwd: process.cwd(),
            stdio: 'inherit'
        });
        console.log(`✅ Done: ${outFile}`);

    } catch (error) {
        console.error(`❌ Failed ${provider}:`, error);
    }
}

async function run() {
    await generateComparison('pexels');
    await generateComparison('pixabay');
}

run();
