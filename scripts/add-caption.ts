import { transcribeVideo } from './transcribe-video';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

async function main() {
    const videoPath = process.argv[2];
    if (!videoPath) {
        console.error("Usage: npx tsx scripts/add-caption.ts <video-path>");
        process.exit(1);
    }

    const absoluteVideoPath = path.isAbsolute(videoPath) ? videoPath : path.join(process.cwd(), videoPath);
    
    if (!fs.existsSync(absoluteVideoPath)) {
        console.error(`File not found: ${absoluteVideoPath}`);
        process.exit(1);
    }

    console.log("🎬 Starting Captioning Pipeline...");

    // 1. Transcription
    let transcriptionData;
    try {
        transcriptionData = await transcribeVideo(absoluteVideoPath);
        console.log("✅ Transcription received.");
    } catch (error) {
        console.error("❌ Transcription failed:", error);
        process.exit(1);
    }

    const captions = transcriptionData.captions;
    const durationInSeconds = transcriptionData.duration || (captions[captions.length - 1] ? Math.ceil(captions[captions.length - 1].end) + 1 : 15);
    const durationInFrames = Math.ceil(durationInSeconds * 30);

    // 2. Prepare for Rendering
    const publicDir = path.join(process.cwd(), 'public');
    const outDir = path.join(process.cwd(), 'out');
    if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

    // Copy video to public folder for Remotion
    const videoFilename = 'input-video.mp4';
    fs.copyFileSync(absoluteVideoPath, path.join(publicDir, videoFilename));
    console.log(`📂 Copied video to public/${videoFilename}`);

    console.log(`⏱️ Estimated duration: ${durationInSeconds}s (${durationInFrames} frames)`);

    // 3. Render
    const tempPropsPath = path.join(process.cwd(), 'out', 'temp-props.json');
    const props = {
        videoUrl: videoFilename,
        captions: captions
    };
    fs.writeFileSync(tempPropsPath, JSON.stringify(props, null, 2));
    console.log(`📝 Wrote props to ${tempPropsPath}`);

    const outputFilename = `captioned_${path.basename(videoPath)}`;
    const outputPath = path.join(outDir, outputFilename);

    console.log(`🚀 Rendering to ${outputPath}...`);
    try {
        execSync(`npx remotion render Captions ${outputPath} --props=${tempPropsPath} --duration=${durationInFrames}`, {
            stdio: 'inherit',
            cwd: process.cwd(),
        });
        console.log(`\n✨ SUCCESS! Video rendered to: ${outputPath}`);
    } catch (error) {
        console.error("❌ Rendering failed:", error);
        process.exit(1);
    }
}

main().catch(err => {
    console.error("❌ Pipeline failed:", err);
    process.exit(1);
});
