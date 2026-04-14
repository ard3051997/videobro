import Parser from 'rss-parser';
import axios from 'axios';

export interface WordSourceResult {
    word: string;
    source: string;
    date: string;
}

export class WordSource {
    private parser: Parser;

    constructor() {
        this.parser = new Parser();
    }

    async getWordOfTheDay(): Promise<WordSourceResult> {
        try {
            // Try Dictionary.com first
            const dictionaryComWord = await this.getFromDictionaryCom();
            if (dictionaryComWord) return dictionaryComWord;

            // Fallback: WordDaily (simulated/scraped or another RSS)
            // Since WordDaily doesn't have a clean public RSS documented easily, 
            // we can try Merriam-Webster or use a fallback.

            const mwWord = await this.getFromMerriamWebster();
            if (mwWord) return mwWord;

            throw new Error("No words found from RSS feeds.");

        } catch (error) {
            console.warn("Failed to fetch RSS feeds, using fallback.", error);
            return this.getFallbackWord();
        }
    }

    private async getFromDictionaryCom(): Promise<WordSourceResult | null> {
        try {
            const feed = await this.parser.parseURL('https://www.dictionary.com/e/word-of-the-day/feed/');
            if (feed.items.length > 0) {
                const item = feed.items[0];
                // Title format is usually "Word - Definition" or just "Word"
                // We need to extract just the word.
                // Dictionary.com feed title: "Word – Date" or similar.
                // Let's assume the title is the word for now or clean it.
                // Actually, inspection of their feed shows title is usually just the word.

                return {
                    word: item.title?.trim() || '',
                    source: 'Dictionary.com',
                    date: new Date().toISOString()
                };
            }
        } catch (e) {
            console.error("Error fetching Dictionary.com feed", e);
        }
        return null;
    }

    private async getFromMerriamWebster(): Promise<WordSourceResult | null> {
        try {
            const feed = await this.parser.parseURL('https://www.merriam-webster.com/wotd/feed/rss2');
            if (feed.items.length > 0) {
                return {
                    word: feed.items[0].title?.trim() || '',
                    source: 'Merriam-Webster',
                    date: new Date().toISOString()
                };
            }
        } catch (e) {
            console.error("Error fetching Merriam-Webster feed", e);
        }
        return null;
    }

    private getFallbackWord(): WordSourceResult {
        const fallbacks = ['Serendipity', 'Petrichor', 'Ephemeral', 'Luminous', 'Solitude'];
        const randomWord = fallbacks[Math.floor(Math.random() * fallbacks.length)];
        return {
            word: randomWord,
            source: 'Fallback List',
            date: new Date().toISOString()
        };
    }

    async getRandomWord(): Promise<WordSourceResult | null> {
        try {
            // https://random-word-api.herokuapp.com/word?number=1
            const response = await axios.get('https://random-word-api.herokuapp.com/word?number=1');
            if (response.data && response.data.length > 0) {
                return {
                    word: response.data[0],
                    source: 'Random Word API',
                    date: new Date().toISOString()
                };
            }
        } catch (e) {
            console.error("Error fetching Random Word", e);
        }
        return null;
    }
}
