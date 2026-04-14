import { Composition, staticFile, getInputProps, continueRender, delayRender } from 'remotion';
import React, { useState, useEffect } from 'react';
import { MinimalTemplate } from './templates/Minimal';
import { CarouselTemplate } from './templates/Carousel';
import { DynamicTemplate, DynamicTemplateSchema } from './templates/DynamicTemplate';
import { CaptionVideo } from './templates/CaptionVideo';
import { DirectorControls } from './components/DirectorControls';
import { VideoRequest, defaultVideoRequest } from './types/schema';
import './index.css';

// Import the generated daily data
// We use a try-catch pattern or just direct import if we are sure it exists.
// In a real app, you might fetch this at runtime or use input props.
// For this MVP, we import the JSON.
// import dailyDataRaw from './data/daily.json'; // Removed as we're fetching dynamically

// const dailyData = dailyDataRaw as VideoRequest; // Removed as we're fetching dynamically

// Ensure audioUrl is correctly wrapped with staticFile if it's a local path string "staticFile(...)"
// The script outputs "staticFile(...)" as a string, but we need the actual function call result.
// However, passing functions in JSON isn't possible.
// We need to parse that string or just override it for now.

// Helper to parse "staticFile('path')" strings
const resolveMediaUrl = (url: string | undefined) => {
  if (!url) return undefined;
  // Match staticFile("...") or staticFile('...')
  const match = url.match(/staticFile\(["'](.+)["']\)/);
  if (match && match[1]) {
    return staticFile(match[1]);
  }
  return url;
};

const prepareProps = (data: VideoRequest): VideoRequest => {
  return {
    ...data,
    media: {
      ...data.media,
      audioUrl: resolveMediaUrl(data.media.audioUrl) || data.media.audioUrl || '',
      backgroundUrl: resolveMediaUrl(data.media.backgroundUrl) || data.media.backgroundUrl || ''
    }
  };
};

const calculateDuration = (req: VideoRequest) => {
  return req.timing?.durationInSeconds ? Math.ceil(req.timing.durationInSeconds * 30) : 30 * 15;
}

// const finalProps = dailyData ? prepareProps(dailyData) : defaultVideoRequest; // Removed as we're fetching dynamically

export const RemotionRoot: React.FC = () => {
  const [handle] = useState(() => delayRender());
  const [data, setData] = useState<VideoRequest | null>(null);
  // Check if we are rendering via standard getInputProps or env
  const { isRendering } = getInputProps();

  useEffect(() => {
    fetch(staticFile('daily.json'))
      .then(res => res.json())
      .then((json) => {
        setData(prepareProps(json));
        continueRender(handle);
      })
      .catch((err) => {
        console.error("Failed to load daily.json, using default", err);
        setData(defaultVideoRequest);
        continueRender(handle);
      });
  }, [handle]);

  if (!data) {
    return null; // or a loading spinner
  }

  return (
    <>
      <Composition
        id="Minimal"
        component={MinimalTemplate}
        durationInFrames={calculateDuration(data)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={data}
      />

      {!isRendering && (
        <DirectorControls currentWord={data.content?.word || 'Unknown'} />
      )}

      {/* Carousel Composition - Designed for static renders (npx remotion still) */}
      <Composition
        id="Carousel"
        component={CarouselTemplate}
        durationInFrames={1} // Static image
        fps={30}
        width={1080}
        height={1350} // 4:5 Instagram Portrait
        defaultProps={{
          slide: {
            title: "Sample Title",
            content: "Sample content goes here.",
            type: "title",
            backgroundImage: ""
          } as any,
          totalSlides: 1,
          currentSlideIndex: 0
        }}
      />
      <Composition
        id="Dynamic"
        component={DynamicTemplate}
        durationInFrames={30 * 15}
        fps={30}
        width={1080}
        height={1920}
        schema={DynamicTemplateSchema}
        defaultProps={{
          scenes: [
            { title: "Serendipity", body: "The occurrence of events by chance in a happy way." },
            { title: "Origin", body: "Coined by Horace Walpole in 1754." },
            { title: "Embrace it", body: "The best discoveries are unplanned." },
          ],
          colors: ["#1a1a2e", "#e94560", "#fff"],
          fontStyle: "serif" as const,
          layout: "centered" as const,
          mood: "mystery",
          audioUrl: "",
          backgroundUrl: ""
        }}
      />
      <Composition
        id="Captions"
        component={CaptionVideo as any}
        durationInFrames={30 * 60} // Default 60s, will be overridden by props
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          videoUrl: staticFile('input-video.mp4'),
          captions: [],
        }}
      />
    </>
  );
};
