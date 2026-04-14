import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { exec } from "child_process";
import path from "path";
import fs from "fs";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const runCommand = (command: string, cwd: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        exec(command, { cwd }, (error, stdout, stderr) => {
            if (error) {
                console.error(`Error executing: ${command}`, stderr);
                reject(stderr || error.message);
                return;
            }
            resolve(stdout);
        });
    });
};

export async function POST(req: NextRequest) {
    try {
        const { prompt, analysis } = await req.json();

        if (!prompt) {
            return NextResponse.json({ success: false, error: "Prompt is required" }, { status: 400 });
        }

        console.log("🚀 AI Director analyzing prompt:", prompt);

        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        const contentPrompt = `
      You are a world-class video director and scriptwriter. 
      Theme: "${prompt}"

      Task: Generate a compelling narrative for a 15-20 second video. 
      Break it down into exactly 3-4 scenes. Each scene should have a clear "title" and a short "body" (max 60 chars each).
      
      Return ONLY a raw JSON object with this exact structure:
      {
        "scenes": [
          { "title": "Opening Hook", "body": "Context or fact 1" },
          { "title": "The Core Idea", "body": "Context or fact 2" },
          { "title": "Conclusion", "body": "Closing statement" }
        ]
      }
    `;

        const result = await model.generateContent(contentPrompt);
        const response = await result.response;
        const text = response.text();
        const content = JSON.parse(text.replace(/```json\n|\n```/g, "").trim());

        // Prepare Remotion Props
        const videoProps = {
            scenes: content.scenes,
            colors: analysis?.colors || ["#111", "#fff", "#aaa", "#555"],
            fontStyle: analysis?.fontStyle || "serif",
            layout: analysis?.layout || "centered",
            mood: analysis?.mood || "thoughtful",
            backgroundUrl: "",
            audioUrl: "",
        };

        const rootDir = path.resolve(process.cwd(), "..");
        const outDirName = "out";
        const outDirAbs = path.join(rootDir, outDirName);

        if (!fs.existsSync(outDirAbs)) {
            fs.mkdirSync(outDirAbs, { recursive: true });
        }

        const firstWord = content.scenes[0].title.replace(/[^a-z0-9]/gi, "_").toLowerCase();
        const outputFileName = `render_${firstWord}_${Date.now()}.mp4`;
        const outputPath = path.join(outDirName, outputFileName);

        // Write props to a temp file
        const propsPath = path.join(outDirAbs, `props_${Date.now()}.json`);
        fs.writeFileSync(propsPath, JSON.stringify(videoProps));

        console.log("🎬 Orchestrating render for:", content.scenes.length, "scenes...");
        const renderCommand = `npx remotion render Dynamic ${outputPath} --props=${propsPath}`;

        await runCommand(renderCommand, rootDir);

        // Clean up
        if (fs.existsSync(propsPath)) fs.unlinkSync(propsPath);

        return NextResponse.json({
            success: true,
            message: "Director's Cut ready!",
            primaryTitle: content.scenes[0].title,
            videoPath: outputFileName
        });

    } catch (error: any) {
        console.error("Director Error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
