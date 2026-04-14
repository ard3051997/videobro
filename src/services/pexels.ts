
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export class PexelsService {
    private apiKey = process.env.PEXEL_API_KEY; // User named it PEXEL_API_KEY
    private baseUrl = 'https://api.pexels.com';

    async searchVideos(query: string): Promise<{ url: string, duration: number } | null> {
        if (!this.apiKey) {
            console.error("Missing PEXEL_API_KEY in .env");
            return null;
        }

        try {
            // https://api.pexels.com/videos/search?query=nature&per_page=5
            // Removed orientation=portrait
            const url = `${this.baseUrl}/videos/search?query=${encodeURIComponent(query)}&per_page=5`;

            const response = await axios.get(url, {
                headers: {
                    Authorization: this.apiKey
                }
            });

            if (response.data.videos && response.data.videos.length > 0) {
                // Get the first video
                const video = response.data.videos[0];

                // Priorities: hd (1920x1080) -> hd (1280x720) -> sd
                const files = video.video_files;

                // Filter for compatible files (mp4)
                const mp4Files = files.filter((f: any) => f.file_type === 'video/mp4');

                // Sort by resolution (width * height) descending to get best quality
                mp4Files.sort((a: any, b: any) => (b.width * b.height) - (a.width * a.height));

                const bestFile = mp4Files[0];

                if (bestFile) {
                    return {
                        url: bestFile.link,
                        duration: video.duration
                    };
                }
            }
        } catch (error) {
            console.error("Pexels Video Search failed:", error);
        }
        return null;
    }

    async searchImages(query: string): Promise<string | null> {
        if (!this.apiKey) {
            console.error("Missing PEXEL_API_KEY in .env");
            return null;
        }

        try {
            // https://api.pexels.com/v1/search?query=nature&orientation=portrait
            const url = `${this.baseUrl}/v1/search?query=${encodeURIComponent(query)}&orientation=portrait&per_page=3`;

            const response = await axios.get(url, {
                headers: {
                    Authorization: this.apiKey
                }
            });

            if (response.data.photos && response.data.photos.length > 0) {
                return response.data.photos[0].src.large2x; // High res portrait
            }
        } catch (error) {
            console.error("Pexels Image Search failed:", error);
        }
        return null;
    }
}
