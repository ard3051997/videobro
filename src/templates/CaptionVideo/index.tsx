import { AbsoluteFill, OffthreadVideo, Audio, useCurrentFrame, useVideoConfig, staticFile, spring } from 'remotion';

export interface Caption {
    text: string;
    start: number;
    end: number;
}

export interface CaptionVideoProps {
    videoUrl: string;
    captions: Caption[];
}

export const CaptionVideo: React.FC<CaptionVideoProps> = ({ videoUrl, captions }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();
    const currentTime = frame / fps;

    // Find the current caption(s) to display
    const activeCaption = captions.find(
        (c) => currentTime >= c.start && currentTime <= c.end
    );

    // Calculate animation for the active caption
    let scale = 1;
    if (activeCaption) {
        const frameStart = Math.round(activeCaption.start * fps);
        scale = spring({
            fps,
            frame: frame - frameStart,
            config: {
                damping: 10,
                mass: 0.5,
                stiffness: 100,
            },
        });
    }

    return (
        <AbsoluteFill className="bg-black">
            <OffthreadVideo
                src={staticFile(videoUrl)}
                className="w-full h-full object-contain"
            />
            <Audio src={staticFile(videoUrl)} />
            
            {activeCaption && (
                <div 
                    className="absolute bottom-40 left-0 right-0 flex flex-col justify-center items-center z-10 px-8 pointer-events-none"
                >
                    <h2 
                        className="text-[100px] font-black text-center uppercase leading-[1.1] tracking-tighter"
                        style={{
                            color: '#FFD700', // Yellow viral color
                            WebkitTextStroke: '4px black',
                            textShadow: '8px 8px 0px rgba(0,0,0,0.8), 0px 4px 25px rgba(0,0,0,0.5)',
                            fontFamily: 'Impact, sans-serif',
                            transform: `scale(${scale})`,
                        }}
                    >
                        {activeCaption.text}
                    </h2>
                </div>
            )}
        </AbsoluteFill>
    );
};
