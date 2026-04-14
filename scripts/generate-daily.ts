import { WordSource } from '../src/services/word-source';
import { DictionaryService } from '../src/services/dictionary';
import { CreativeDirectorService } from '../src/services/creative-director';
import { PixabayService } from '../src/services/pixabay';
import { PexelsService } from '../src/services/pexels';
import { FreesoundService } from '../src/services/freesound';
import fs from 'fs';
import path from 'path';
import https from 'https';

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

async function generateDailyVideoData() {
    console.log("🎬 Starting Daily Video Generation Pipeline...");

    try {
        // 0. Check History
        const history = await getHistory();
        console.log(`📚 History loaded (${history.length} words).`);

        // 1. Get Word (Check for CLI argument)
        let wordArg = process.argv[2]; // e.g. "npx tsx scripts/generate-daily.ts --word=astrolabe"

        // Remove "--word=" if present
        if (wordArg && wordArg.startsWith('--word=')) {
            wordArg = wordArg.split('=')[1];
        }

        let wordData: { word: string };

        if (wordArg) {
            console.log(`🔧 Manual Override: Using word "${wordArg}"`);
            wordData = { word: wordArg.toLowerCase() };
        } else {
            const wordSource = new WordSource();
            wordData = await wordSource.getWordOfTheDay();

            // RETRY/SMART GEN LOGIC:
            // If word is used OR we want a smart AI word (could default to AI if we wanted)
            if (history.includes(wordData.word)) {
                console.warn(`⚠️ Word "${wordData.word}" has been used before! Asking Creative Director for a better word...`);
                // Use AI Director instead of random-word-api
                const director = new CreativeDirectorService();
                const aiWord = await director.generateInterestingWord(history);
                if (aiWord) {
                    wordData = { word: aiWord.toLowerCase() };
                }
            }
        }

        console.log(`✅ Word Source: ${wordData.word}`);

        // 2. Get Dictionary Data
        const dictService = new DictionaryService();
        let dictData = await dictService.getWordDetails(wordData.word);

        let definition: string;
        let pronunciation: string | undefined;
        let etymology: string | undefined;
        let example: string | undefined;

        if (dictData) {
            definition = dictData.meanings[0].definitions[0].definition;
            pronunciation = dictData.phonetic;
            etymology = dictData.origin;
            example = dictData.meanings[0].definitions[0].example;
        } else {
            console.warn("⚠️ Dictionary API failed. Using AI to generate definition...");
            definition = "Searching..."; // Placeholder, will be enriched
        }

        // 3. Creative Director: Visuals + ENRICHMENT
        console.log("🧠 Consulting Creative Director (AI)...");
        const director = new CreativeDirectorService();

        // Check for missing fields
        if (!dictData || !etymology || !example || !pronunciation) {
            console.log("✨ Data incomplete. Asking AI to enrich...");
            const currentData = { word: wordData.word, definition, pronunciation, etymology, example };
            const enriched = await director.enrichWordData(wordData.word, currentData);

            definition = enriched.definition || definition;
            pronunciation = enriched.pronunciation || pronunciation;
            etymology = enriched.etymology || etymology;
            example = enriched.example || example;

            console.log("   -> Enriched Data:", enriched);
        }

        const visualPlan = await director.generateVisualPlan(wordData.word, definition);
        console.log(`✅ Visual Plan Created:`);
        console.log(`   - Query: "${visualPlan.pixabayQuery}"`);
        console.log(`   - Mood: ${visualPlan.mood}`);

        // 4. Fetch Assets
        console.log("🎨 Fetching Assets...");
        const pexels = new PexelsService();
        const pixabay = new PixabayService();

        // PREFETCH SETUP
        const downloadDir = path.join(process.cwd(), 'public', 'downloads');
        if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });

        // Phase 1: Try Video (Pexels -> Pixabay)
        let searchResult = null;
        let assetSource = 'unknown';

        // Try Pexels Video
        console.log(`   Trying Pexels for "${visualPlan.pixabayQuery}"...`);
        searchResult = await pexels.searchVideos(visualPlan.pixabayQuery);
        if (searchResult) assetSource = 'Pexels';
        else {
            // Fallback to Pixabay
            console.log(`   Pexels failed/empty. Trying Pixabay...`);
            searchResult = await pixabay.searchVideos(visualPlan.pixabayQuery, visualPlan.pixabayVideoType);
            if (searchResult) assetSource = 'Pixabay';
        }

        let mediaUrl = null;
        let mediaType = 'video';
        let mediaDuration = 15; // default

        // Handle the new object return type { url, duration }
        if (searchResult && typeof searchResult === 'object' && searchResult.url) {
            const videoData = searchResult as { url: string, duration: number };
            console.log(`   found video on ${assetSource}: ${videoData.url} (${videoData.duration}s)`);
            mediaDuration = videoData.duration;

            const videoFilename = `daily-video-${Date.now()}.mp4`;
            const videoPath = path.join(downloadDir, videoFilename);
            await downloadFile(videoData.url, videoPath);
            mediaUrl = `staticFile("/downloads/${videoFilename}")`;

        } else if (typeof searchResult === 'string') {
            console.warn("   Received string URL (old API?), assuming 15s.");
            mediaUrl = searchResult;
        }

        // Phase 2: Try Image (Pexels -> Pixabay) if no video
        if (!mediaUrl) {
            console.warn("   No video found, falling back to image.");
            let imageUrl = await pexels.searchImages(visualPlan.pixabayQuery);
            if (imageUrl) assetSource = 'Pexels';
            else {
                imageUrl = await pixabay.searchImages(visualPlan.pixabayQuery);
                if (imageUrl) assetSource = 'Pixabay';
            }

            if (imageUrl) {
                const imageFilename = `daily-image-${Date.now()}.jpg`;
                const imagePath = path.join(downloadDir, imageFilename);
                await downloadFile(imageUrl, imagePath);
                mediaUrl = `staticFile("/downloads/${imageFilename}")`;
                mediaType = 'image';
                console.log(`   found image on ${assetSource}: ${imageUrl}`);
            }
        }

        if (!mediaUrl) {
            throw new Error("Could not find any media assets.");
        }
        console.log(`✅ Asset Ready: ${mediaUrl} (${mediaType})`);

        // 5. Fetch Audio
        console.log("🎵 Fetching Audio from Freesound...");
        let audioUrl = null;
        try {
            const freesound = new FreesoundService();
            if (visualPlan.soundQuery) {
                const rawAudioUrl = await freesound.searchSound(visualPlan.soundQuery);
                if (rawAudioUrl) {
                    const audioFilename = `daily-audio-${Date.now()}.mp3`;
                    const audioPath = path.join(downloadDir, audioFilename);
                    await downloadFile(rawAudioUrl, audioPath);
                    audioUrl = `staticFile("/downloads/${audioFilename}")`;
                    console.log(`✅ Audio Downloaded: ${audioFilename}`);
                }
            }
        } catch (e) {
            console.warn("   Audio fetch failed, using default.");
        }

        // 6. Timing Logic
        const finalDuration = Math.min(15, mediaDuration);
        console.log(`⏱️ Setting duration to ${finalDuration}s (Background is ${mediaDuration}s)`);

        // 7. Final Output Object
        const finalVideoRequest = {
            videoId: `daily-${new Date().toISOString().split('T')[0]}`,
            content: {
                word: wordData.word,
                definition: definition,
                pronunciation: pronunciation,
                etymology: etymology,
                example: example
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
                definitionDisplayStart: Math.min(3, finalDuration * 0.2)
            }
        };

        console.log("\n✨ Pipeline Complete! Request Object:");
        console.log(JSON.stringify(finalVideoRequest, null, 2));

        // Save to file (public folder for runtime fetching)
        const outputPath = path.join(process.cwd(), 'public', 'daily.json');

        const dir = path.dirname(outputPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(outputPath, JSON.stringify(finalVideoRequest, null, 2));
        console.log(`\n💾 Saved video request to: ${outputPath}`);

        // Also save to src/data purely for type generation inference (optional, but good for keeping types in sync if we used it)
        // But for now, public is the source of truth for the app.

        // Update History
        await addToHistory(wordData.word);
        console.log(`📚 Added "${wordData.word}" to history.`);

        const safeWord = wordData.word.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        console.log(`\n🚀 READY TO RENDER! Run this command:`);
        console.log(`npx remotion render Minimal out/${safeWord}.mp4`);
        console.log(`\n(If you are in Director Mode, click "Render" in the browser to run this automatically. Check THIS terminal for progress.)`);

    } catch (error) {
        console.error("❌ Pipeline Failed:", error);
    }
}

generateDailyVideoData();
