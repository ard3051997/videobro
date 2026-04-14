import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const key = process.env.GOOGLE_GEMINI_API_KEY;

async function listModels() {
    if (!key) {
        console.error("No API Key found");
        return;
    }
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
        console.log(`Fetching models from: ${url}`);
        const response = await axios.get(url);

        if (response.data && response.data.models) {
            console.log("Available Models:");
            response.data.models.forEach((m: any) => {
                console.log(` - ${m.name} (${m.supportedGenerationMethods})`);
            });
        } else {
            console.log("No models returned.");
        }
    } catch (e: any) {
        console.error("Error listing models:", e.response?.data || e.message);
    }
}

listModels();
