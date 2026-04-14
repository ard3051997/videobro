import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Player } from '@remotion/player';
import { MinimalTemplate } from './templates/Minimal';
import { VideoRequest, defaultVideoRequest } from './types/schema';
import './index.css';

// Helper to resolve staticFile paths for the web player
// On the web, "staticFile('path')" just needs to point to the file relative to public
// But since we are deploying the 'public' folder contents to root of dist, 
// likely we can just strip "staticFile" wrapper.
const resolveMediaUrl = (url: string | undefined) => {
    if (!url) return undefined;
    const match = url.match(/staticFile\(["'](.+)["']\)/);
    if (match && match[1]) {
        return match[1]; // Return raw path (e.g. /downloads/video.mp4)
    }
    // If it's a full URL or relative path, keep it.
    return url;
};

const prepareProps = (data: VideoRequest): VideoRequest => {
    return {
        ...data,
        media: {
            ...data.media,
            audioUrl: resolveMediaUrl(data.media.audioUrl) || '',
            backgroundUrl: resolveMediaUrl(data.media.backgroundUrl) || ''
        }
    };
};

const App = () => {
    const [data, setData] = useState<VideoRequest | null>(null);

    useEffect(() => {
        // Fetch daily.json from the root (bundled in public)
        fetch('/daily.json')
            .then(res => res.json())
            .then(json => setData(prepareProps(json)))
            .catch(err => {
                console.error("Failed to load data", err);
                setData(defaultVideoRequest);
            });
    }, []);

    if (!data) return <div className="text-white text-center p-10">Loading Daily Code...</div>;

    const durationInFrames = Math.ceil((data.timing?.durationInSeconds || 15) * 30);

    return (
        <div className="bg-zinc-900 w-screen h-screen flex flex-col items-center justify-center">
            <h1 className="text-white text-2xl font-bold mb-4 font-sans">Daily Word: {data.content.word}</h1>
            <div className="shadow-2xl rounded-lg overflow-hidden border border-zinc-700">
                <Player
                    component={MinimalTemplate}
                    inputProps={data}
                    durationInFrames={durationInFrames}
                    compositionWidth={1080}
                    compositionHeight={1920}
                    fps={30}
                    style={{
                        width: '360px',
                        height: '640px',
                    }}
                    minWidth={360}
                    minHeight={640} // Maintain aspect ratio roughly
                    controls
                    autoPlay
                    loop
                />
            </div>
            <p className="text-zinc-500 mt-4 text-sm max-w-md text-center">
                This is a static deployment. The "Director Mode" (AI Generation) requires a backend server and is not available here.
            </p>
        </div>
    );
};

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(<App />);
}
