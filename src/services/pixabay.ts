import axios from 'axios';
import dotenv from 'dotenv';
import { } from '../types/schema'; // Cleared unused import

dotenv.config();

export class PixabayService {
    private apiKey = process.env.PIXABAY_API_KEY;
    private baseUrl = 'https://pixabay.com/api/';

    async searchVideos(query: string, type: 'all' | 'film' | 'animation' = 'all'): Promise<{ url: string, duration: number } | null> {
        if (!this.apiKey) throw new Error("Missing PIXABAY_API_KEY");

        try {
            // Fetch results - removed vertical orientation constraint
            const url = `${this.baseUrl}videos/?key=${this.apiKey}&q=${encodeURIComponent(query)}&video_type=${type}&per_page=20&safesearch=true`;

            const response = await axios.get(url);

            if (response.data.hits && response.data.hits.length > 0) {
                // Just use the first hit since we removed the vertical requirement
                const hit = response.data.hits[0];

                if (!hit) {
                    console.warn(`No video found for query "${query}".`);
                    return null;
                }

                // Select best quality (preferably medium or large, not tiny)
                let videoUrl = null;
                if (hit.videos.medium && hit.videos.medium.url) videoUrl = hit.videos.medium.url;
                else if (hit.videos.large && hit.videos.large.url) videoUrl = hit.videos.large.url;
                else if (hit.videos.small && hit.videos.small.url) videoUrl = hit.videos.small.url;

                if (videoUrl) {
                    return { url: videoUrl, duration: hit.duration };
                }
            }
        } catch (error) {
            console.error("Pixabay Video Search failed:", error);
        }
        return null;
    }

    async searchImages(query: string): Promise<string | null> {
        if (!this.apiKey) throw new Error("Missing PIXABAY_API_KEY");

        try {
            const url = `${this.baseUrl}?key=${this.apiKey}&q=${encodeURIComponent(query)}&image_type=photo&per_page=3&safesearch=true&orientation=vertical`;
            const response = await axios.get(url);

            if (response.data.hits && response.data.hits.length > 0) {
                return response.data.hits[0].largeImageURL;
            }
        } catch (error) {
            console.error("Pixabay Image Search failed:", error);
        }
        return null;
    }
}
