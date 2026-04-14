import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("image") as File;

        if (!file) {
            return NextResponse.json(
                { success: false, error: "No image provided" },
                { status: 400 }
            );
        }

        // Convert file to base64 for Gemini
        const arrayBuffer = await file.arrayBuffer();
        const base64Data = Buffer.from(arrayBuffer).toString("base64");

        const apiKey = process.env.GEMINI_API_KEY || "";

        // Using gemini-2.0-flash
        const modelName = "gemini-2.0-flash";
        const model = genAI.getGenerativeModel({ model: modelName });

        const prompt = `
      Analyze this image and extract design elements for a video template.
      Return ONLY a raw JSON object (no markdown) with this structure:
      {
        "colors": ["#hex1", "#hex2", "#hex3", "#hex4"],
        "fontStyle": "serif" | "sans-serif" | "display" | "handwritten",
        "layout": "centered" | "split" | "overlay" | "kinetic",
        "mood": "calm" | "energetic" | "dark" | "luxury" | "playful",
        "description": "Short description of the visual style"
      }
      For the colors, extract the dominant palette.
      For layout, describe how text would best fit over this style.
    `;

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: base64Data,
                    mimeType: file.type,
                },
            },
        ]);

        const response = await result.response;
        const text = response.text();

        // Clean up markdown block if present
        const jsonString = text.replace(/```json\n|\n```/g, "").trim();
        const analysis = JSON.parse(jsonString);

        return NextResponse.json({ success: true, analysis, modelUsed: modelName });

    } catch (error: any) {
        console.error("Analysis error details:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to analyze image" },
            { status: 500 }
        );
    }
}
