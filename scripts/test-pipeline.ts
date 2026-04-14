import { WordSource } from '../src/services/word-source';
import { DictionaryService } from '../src/services/dictionary';

async function testPipeline() {
    console.log("--- Starting Pipeline Test ---");

    // 1. Fetch Word
    const wordSource = new WordSource();
    const wordResult = await wordSource.getWordOfTheDay();
    console.log(`[Source] Fetched Word: ${wordResult.word} (from ${wordResult.source})`);

    // 2. Fetch Details
    const dictService = new DictionaryService();
    const details = await dictService.getWordDetails(wordResult.word);

    if (details) {
        console.log(`[Dictionary] Definition found for ${details.word}:`);
        console.log(`   Phonetic: ${details.phonetic}`);
        if (details.meanings.length > 0) {
            console.log(`   Meaning: ${details.meanings[0].definitions[0].definition}`);
            console.log(`   Example: ${details.meanings[0].definitions[0].example || 'N/A'}`);
        }
    } else {
        console.log(`[Dictionary] No details found for '${wordResult.word}'`);
    }
}

testPipeline();
