
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { PexelsService } from '../src/services/pexels';

interface Slide {
    type: string;
    title: string;
    content: string;
    backgroundImage?: string;
}

// The function to parse the specific "Dictionary of Reality" format we generated
function parseDescription(text: string): Slide[] {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const slides: Slide[] = [];

    // Helper to find content for a section
    const extractSection = (headerStart: string, nextHeaders: string[], titleOverride: string, type: 'text' | 'title' = 'text') => {
        const index = lines.findIndex(l => l.toLowerCase().startsWith(headerStart.toLowerCase()));
        if (index !== -1) {
            let content = "";

            // Check if there's content on the same line after the header (e.g. "Header: Content")
            const headerLine = lines[index];
            // Regex to match "Header:" or "Header" case insensitive
            const separatorIndex = headerLine.indexOf(':');
            if (separatorIndex !== -1 && separatorIndex < headerLine.length - 1) {
                content += headerLine.substring(separatorIndex + 1).trim() + "\n";
            }

            // Collect subsequent lines until the next section
            for (let i = index + 1; i < lines.length; i++) {
                const line = lines[i];
                // Stop if we hit another known header
                if (nextHeaders.some(h => line.toLowerCase().startsWith(h.toLowerCase()))) break;
                content += line + "\n";
            }

            if (content.trim()) {
                slides.push({
                    type,
                    title: titleOverride,
                    content: content.trim()
                });
            }
        }
    };

    // 1. Title Slide
    const titleLine = lines.find(l => l.startsWith('Title:')) || lines[0]; // Fallback to line 0 if no prefix
    const subtitleLine = lines.find(l => l.startsWith('Subtitle:')) || lines[1];

    slides.push({
        type: 'title',
        title: titleLine.replace('Title:', '').trim(),
        content: subtitleLine.replace('Subtitle:', '').trim()
    });

    // 2. "What we think it means"
    extractSection("What we think", ["What it actually", "Why it", "Reality Check"], "The Fantasy");

    // 3. "What it actually is"
    extractSection("What it actually", ["Why it", "Reality Check"], "The Reality");

    // 4. "Why it's dangerous"
    extractSection("Why it", ["Reality Check"], "The Danger");

    // 5. "Reality Check" (Outro)
    extractSection("Reality Check", [], "Reality Check", "title");

    return slides;
}

async function renderValentineBatch() {
    console.log("💔 Starting Valentine Batch Render...");

    const projectRoot = process.cwd();
    const sourceDir = path.join(projectRoot, 'out', 'descriptions', 'valentine');
    const outBaseDir = path.join(projectRoot, 'out', 'carousels', 'valentine');

    if (!fs.existsSync(sourceDir)) {
        console.error("No descriptions found!");
        return;
    }

    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.txt'));
    const pexels = new PexelsService();

    // Loop through each word file
    for (const file of files) {
        const word = file.replace('.txt', '');
        console.log(`\n🌹 Processing: ${word.toUpperCase()}`);

        const text = fs.readFileSync(path.join(sourceDir, file), 'utf-8');
        const slides = parseDescription(text);

        // Fetch a "Dark Romantic" background
        // Queries: "dark red silk", "withered rose", "gothic romance", "candle dark", "wine texture"
        const queries = ["dark red abstract", "moody red flowers", "dark silk texture", "gothic aesthetic"];
        const randomQuery = queries[Math.floor(Math.random() * queries.length)];

        console.log(`   Fetching background for '${randomQuery}'...`);
        const bgUrl = await pexels.searchImages(randomQuery);

        const wordOutDir = path.join(outBaseDir, word);
        if (!fs.existsSync(wordOutDir)) fs.mkdirSync(wordOutDir, { recursive: true });

        // Render slides
        for (let j = 0; j < slides.length; j++) {
            const slide = slides[j];
            if (bgUrl) slide.backgroundImage = bgUrl;

            // Add branding override if needed via props? No, keeping default template.

            const props = {
                slide,
                totalSlides: slides.length,
                currentSlideIndex: j
            };
            const propsJson = JSON.stringify(props).replace(/'/g, "'\\''");

            execSync(`npx remotion still Carousel ${wordOutDir}/slide_${j + 1}.png --props='${propsJson}'`, {
                cwd: projectRoot,
                stdio: 'ignore' // Quiet output
            });
            process.stdout.write(`.`);
        }
        console.log(`\n   ✅ Generated ${slides.length} slides for ${word}`);
    }

    console.log("\n🏁 Batch Complete!");
}

renderValentineBatch();
