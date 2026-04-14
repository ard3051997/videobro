import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleAIFileManager } from '@google/generative-ai/server';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
if (!apiKey) {
    throw new Error("Missing GOOGLE_GEMINI_API_KEY");
}

const fileManager = new GoogleAIFileManager(apiKey);
const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

export async function transcribeVideo(videoPath: string) {
    console.log(`🚀 Starting transcription for: ${videoPath}`);

    // 1. Upload file
    const uploadResult = await fileManager.uploadFile(videoPath, {
        mimeType: "video/mp4",
        displayName: path.basename(videoPath),
    });

    console.log(`📁 Uploaded file: ${uploadResult.file.uri}`);

    // 2. Wait for file processing
    let file = await fileManager.getFile(uploadResult.file.name);
    while (file.state === "PROCESSING") {
        process.stdout.write(".");
        await new Promise((resolve) => setTimeout(resolve, 5000));
        file = await fileManager.getFile(uploadResult.file.name);
    }

    if (file.state === "FAILED") {
        throw new Error("Video processing failed.");
    }
    console.log("\n✅ Video processing complete.");

    // 3. Request transcription
    const prompt = `
    Analyze this video. 
    1. Transcribe the ENTIRE video.
    2. Group the transcription into short, punchy phrases (1 to 3 words maximum per caption).
    3. Add one relevant emoji to the end of each phrase to make it visually engaging (like an Alex Hormozi or MrBeast video). 
    4. Provide timestamps for each phrase.
    5. Determine the total duration of the video in seconds.

    Return a JSON object with:
    - "duration": total duration in seconds (number)
    - "captions": array of objects with "text" (the phrase with emoji), "start", "end"
    
    Ensure the timestamps are very accurate and match the spoken words.
    Return ONLY the raw JSON object. Do not include markdown formatting.
    `;

    const result = await model.generateContent([
        {
            fileData: {
                mimeType: file.mimeType,
                fileUri: file.uri,
            },
        },
        { text: prompt },
    ]);

    const response = await result.response;
    const text = response.text();
    
    // Clean up potential markdown code blocks
    const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    try {
        const responseData = JSON.parse(jsonString);
        return responseData;
    } catch (e) {
        console.error("Failed to parse JSON from Gemini response:", text);
        throw e;
    }
}

// If run directly
if (require.main === module) {
    const videoPath = process.argv[2];
    if (!videoPath) {
        console.error("Usage: npx tsx scripts/transcribe-video.ts <path-to-video>");
        process.exit(1);
    }

    transcribeVideo(videoPath)
        .then(data => {
            console.log(JSON.stringify(data, null, 2));
            fs.writeFileSync(path.join(process.cwd(), 'out', 'transcription.json'), JSON.stringify(data, null, 2));
            console.log("✅ Transcription saved to out/transcription.json");
        })
        .catch(err => {
            console.error("❌ Transcription failed:", err);
            process.exit(1);
        });
}
