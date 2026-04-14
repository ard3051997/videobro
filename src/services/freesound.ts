import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

interface FreesoundSound {
    id: number;
    name: string;
    previews: {
        'preview-hq-mp3': string;
        'preview-hq-ogg': string;
    };
    license: string;
    username: string;
}

export class FreesoundService {
    private apiKey = process.env.FREESOUND_API_KEY;
    private baseUrl = 'https://freesound.org/apiv2/search/text/';

    async searchSound(query: string): Promise<string | null> {
        if (!this.apiKey) throw new Error("Missing FREESOUND_API_KEY");

        try {
            // https://freesound.org/apiv2/search/text/?query=...&token=...
            const params = new URLSearchParams({
                query: query,
                token: this.apiKey,
                // Filter for CC0 (Creative Commons 0) to ensure we can use it freely
                filter: 'license:"Creative Commons 0"',
                fields: 'id,name,previews,license,username',
                sort: 'rating_desc', // Get high quality sounds
                page_size: '5'
            });

            const url = `${this.baseUrl}?${params.toString()}`;

            const response = await axios.get(url);

            if (response.data.results && response.data.results.length > 0) {
                // Pick the first result
                const sound = response.data.results[0] as FreesoundSound;

                // Use MP3 preview
                if (sound.previews && sound.previews['preview-hq-mp3']) {
                    console.log(`🎵 Freesound: Found "${sound.name}" by ${sound.username}`);
                    return sound.previews['preview-hq-mp3'];
                }
            }

            console.warn(`🎵 Freesound: No suitable results for query "${query}"`);

        } catch (error) {
            console.error("Freesound Search failed:", error);
        }
        return null;
    }
}
