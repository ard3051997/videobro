
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { PexelsService } from '../src/services/pexels';

async function renderMisuseCarousel() {
    console.log(`\n🎡 Generating Carousel for "Misused Words"...`);
    const projectRoot = process.cwd();
    const scriptPath = path.join(projectRoot, 'out', 'script_misuse.json');

    if (!fs.existsSync(scriptPath)) {
        console.error(`❌ Script file not found: ${scriptPath}`);
        return;
    }

    const scriptText = fs.readFileSync(scriptPath, 'utf-8');
    const slides = JSON.parse(scriptText);
    const safeWord = 'misused_words';

    // Fetch a background image
    console.log("🎨 Fetching background...");
    const pexels = new PexelsService();
    const bgUrl = await pexels.searchImages(`marble texture dark`);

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

        console.log(`📸 Rendering Slide ${j + 1}/${slides.length} (${slide.title})...`);

        const props = {
            slide: slide,
            totalSlides: slides.length,
            currentSlideIndex: j
        };

        const propsJson = JSON.stringify(props).replace(/'/g, "'\\''");

        execSync(`npx remotion still Carousel ${outDir}/slide_${j + 1}.png --props='${propsJson}'`, {
            cwd: projectRoot,
            stdio: 'inherit'
        });
    }

    console.log(`✅ Carousel saved to out/carousels/${safeWord}/`);
}

renderMisuseCarousel();
