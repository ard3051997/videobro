import express from 'express';
import cors from 'cors';
import { exec, spawn } from 'child_process';
import path from 'path';
import bodyParser from 'body-parser';

const app = express();
const PORT = 3001;
const STUDIO_PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

// Helper to run shell commands
const runCommand = (command: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        exec(command, { cwd: process.cwd() }, (error, stdout, stderr) => {
            if (error) {
                console.error(`Error executing: ${command}`, stderr);
                reject(stderr || error.message);
                return;
            }
            resolve(stdout);
        });
    });
};

app.post('/api/generate', async (req, res) => {
    console.log("🎲 Generating new video data...");

    // Optional: Accept a specific word
    const { word } = req.body || {};
    const command = word
        ? `npx tsx scripts/generate-daily.ts --word=${word}`
        : `npx tsx scripts/generate-daily.ts`;

    try {
        const output = await runCommand(command);
        console.log(output);
        res.json({ success: true, message: "Generation Complete", output });
    } catch (error) {
        console.error("Generation failed:", error);
        res.status(500).json({ success: false, error: String(error) });
    }
});

app.post('/api/render', async (req, res) => {
    const { word } = req.body || {};
    if (!word) {
        return res.status(400).json({ success: false, error: "Word is required for filename" });
    }

    const safeWord = word.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    console.log(`🎬 Rendering video for "${safeWord}"...`);

    // We use 'spawn' here to potentially stream output, but for now 'exec' is fine
    // Important: Pass isRendering=true prop to hide controls
    const command = `npx remotion render Minimal out/${safeWord}.mp4 --props='{"isRendering":true}'`;

    try {
        const output = await runCommand(command);
        console.log(output);
        res.json({ success: true, message: `Rendered out/${safeWord}.mp4`, path: `out/${safeWord}.mp4` });
    } catch (error) {
        console.error("Render failed:", error);
        res.status(500).json({ success: false, error: String(error) });
    }
});

app.listen(PORT, () => {
    console.log(`🤖 Director Server running at http://localhost:${PORT}`);

    // Also start Remotion Studio if not running? 
    // Usually the user runs this server, and we spawn the studio.
    console.log(`🚀 Starting Remotion Studio on port ${STUDIO_PORT}...`);
    const studio = spawn('npx', ['remotion', 'studio'], { stdio: 'inherit', shell: true });

    studio.on('close', (code) => {
        console.log(`Remotion Studio exited with code ${code}`);
        process.exit(code || 0);
    });
});
