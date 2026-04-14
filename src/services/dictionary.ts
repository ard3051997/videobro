import axios from 'axios';

export interface DictionaryData {
    word: string;
    phonetic?: string;
    meanings: {
        partOfSpeech: string;
        definitions: {
            definition: string;
            example?: string;
        }[];
    }[];
    origin?: string; // Note: API might provided it in 'origin' or inside meanings
}

export class DictionaryService {
    private baseUrl = 'https://api.dictionaryapi.dev/api/v2/entries/en';

    async getWordDetails(word: string): Promise<DictionaryData | null> {
        try {
            const response = await axios.get<any[]>(`${this.baseUrl}/${word}`);
            if (response.data && response.data.length > 0) {
                const entry = response.data[0];

                return {
                    word: entry.word,
                    phonetic: entry.phonetic || (entry.phonetics.find((p: any) => p.text)?.text),
                    meanings: entry.meanings.map((m: any) => ({
                        partOfSpeech: m.partOfSpeech,
                        definitions: m.definitions.map((d: any) => ({
                            definition: d.definition,
                            example: d.example
                        }))
                    })),
                    origin: entry.origin // Sometimes provided
                };
            }
        } catch (error) {
            // If 404, word not found
            console.warn(`Word '${word}' not found in dictionary API.`);
        }
        return null;
    }
}
