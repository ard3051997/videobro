
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { PexelsService } from '../src/services/pexels';

// Helper to parse the text file format
function parseDescription(text: string) {
    const lines = text.split('\n');
    const slides = [];

    // Slide 1: Title + Definition
    // Format "Word: Definition. Period."
    const titleLine = lines[0];
    const [title, rest] = titleLine.split(':');
    const definition = rest ? rest.trim() : "";

    // Find intro paragraph (usually lines 2-4)
    let intro = "";
    let i = 2;
    while (i < lines.length && !lines[i].startsWith('What it actually did')) {
        if (lines[i].trim()) intro += lines[i] + " ";
        i++;
    }

    slides.push({
        type: 'title',
        title: title.trim(),
        content: definition + "\n\n" + intro.trim()
    });

    // Slide 2: "What it actually did"
    // Find the section
    let facts = "";
    while (i < lines.length && !lines[i].startsWith('Reality check')) {
        if (lines[i].trim() && !lines[i].startsWith('What it actually did')) {
            facts += lines[i].trim() + "\n";
        }
        i++;
    }

    slides.push({
        type: 'list',
        title: "What it actually did",
        content: facts.trim()
    });

    // Slide 3: Reality Check
    let reality = "";
    while (i < lines.length && !lines[i].startsWith('Why it still matters')) {
        if (lines[i].trim() && !lines[i].startsWith('Reality check')) {
            reality += lines[i].trim() + " ";
        }
        i++;
    }

    slides.push({
        type: 'text',
        title: "Reality Check",
        content: reality.trim()
    });

    // Slide 4: Why it matters
    let output = "";
    while (i < lines.length) {
        if (lines[i].trim() && !lines[i].startsWith('Why it still matters')) {
            output += lines[i].trim() + " ";
        }
        i++;
    }

    slides.push({
        type: 'text',
        title: "Why it Matters",
        content: output.trim()
    });

    return slides;
}

async function renderCarousel(word: string) {
    console.log(`\n🎡 Generating Carousel for "${word}"...`);
    const projectRoot = process.cwd();
    const safeWord = word.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const textPath = path.join(projectRoot, 'out', 'descriptions', `${safeWord}.txt`);

    if (!fs.existsSync(textPath)) {
        console.error(`❌ Description file not found: ${textPath}`);
        return;
    }

    const text = fs.readFileSync(textPath, 'utf-8');
    const slides = parseDescription(text);

    // Fetch a background image (reuse existing image from daily.json if available, or fetch new)
    // Quick hack: Search Pexels for an abstract background matching the word mood
    // Or just use the word itself
    console.log("🎨 Fetching background...");
    const pexels = new PexelsService();
    // Use a generic term + word to get something cool
    const bgUrl = await pexels.searchImages(`${word} aesthetic dark`);

    if (bgUrl) {
        console.log(`   Found BG: ${bgUrl}`);
    } else {
        console.log("   No BG found, using black.");
    }

    // Output Directory
    const outDir = path.join(projectRoot, 'out', 'carousels', safeWord);
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    // Render each slide
    for (let j = 0; j < slides.length; j++) {
        const slide = slides[j];
        if (bgUrl) slide.backgroundImage = bgUrl;

        console.log(`📸 Rendering Slide ${j + 1}/${slides.length}...`);

        const props = {
            slide: slide,
            totalSlides: slides.length,
            currentSlideIndex: j
        };

        // Use remotion still
        // We pass props as JSON
        const propsJson = JSON.stringify(props).replace(/'/g, "'\\''"); // Escape single quotes for shell

        execSync(`npx remotion still Carousel ${outDir}/slide_${j + 1}.png --props='${propsJson}'`, {
            cwd: projectRoot,
            stdio: 'inherit'
        });
    }

    console.log(`✅ Carousel saved to out/carousels/${safeWord}/`);
}

// Run for Aurora
renderCarousel('Aurora');
