import { AbsoluteFill, Audio, Img, Video, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoRequest } from '../../types/schema';
import '../../index.css';

export const MinimalTemplate: React.FC<VideoRequest> = (props) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const { content, media, styling, timing } = props;

    // Timings conversion from seconds to frames
    const wordStartFrame = timing.wordDisplayStart * fps;
    const defStartFrame = timing.definitionDisplayStart * fps;

    // Animations
    const wordOpacity = interpolate(
        frame,
        [wordStartFrame, wordStartFrame + 30],
        [0, 1],
        { extrapolateRight: 'clamp' }
    );

    const defOpacity = interpolate(
        frame,
        [defStartFrame, defStartFrame + 30],
        [0, 1],
        { extrapolateRight: 'clamp' }
    );

    return (
        <AbsoluteFill className="bg-black text-white">
            {/* Background Layer */}
            <AbsoluteFill style={{ backgroundColor: styling.primaryColor }}>
                {media.backgroundType === 'image' && (
                    <>
                        <Img
                            src={media.backgroundUrl}
                            className="w-full h-full object-cover"
                        />
                        {/* Dark Overlay for contrast */}
                        <div className="absolute inset-0 bg-black/50" />
                    </>
                )}
                {media.backgroundType === 'video' && (
                    <>
                        <Video
                            src={media.backgroundUrl}
                            className="w-full h-full object-cover"
                            muted // Background video should be muted usually, audio track handles sound
                            loop
                        />
                        {/* Dark Overlay for contrast */}
                        <div className="absolute inset-0 bg-black/50" />
                    </>
                )}
            </AbsoluteFill>

            {/* Audio Layer */}
            {media.audioUrl && (
                <Audio src={media.audioUrl} volume={media.audioVolume} />
            )}

            {/* Content Layer */}
            <AbsoluteFill className="flex flex-col justify-center items-center p-12 text-center z-10 w-full h-full">
                <div className="max-w-4xl flex flex-col items-center">

                    {/* Word & Pronunciation */}
                    <div className='flex flex-col items-center mb-12'>
                        <h1
                            className="text-8xl font-bold mb-4 tracking-wide drop-shadow-lg"
                            style={{
                                fontFamily: styling.fontFamily,
                                color: styling.secondaryColor,
                                opacity: wordOpacity,
                                transform: `translateY(${interpolate(frame, [wordStartFrame, wordStartFrame + 30], [20, 0], { extrapolateRight: 'clamp' })}px)`
                            }}
                        >
                            {content.word}
                        </h1>

                        {content.pronunciation && (
                            <p
                                className="text-3xl opacity-80 font-light tracking-wider"
                                style={{
                                    fontFamily: styling.fontFamily,
                                    color: styling.secondaryColor,
                                    opacity: wordOpacity
                                }}
                            >
                                {content.pronunciation}
                            </p>
                        )}
                    </div>

                    {/* Definition */}
                    <div
                        className="mb-8"
                        style={{
                            opacity: defOpacity
                        }}
                    >
                        <p
                            className="text-4xl leading-relaxed font-serif italic drop-shadow-md"
                            style={{ fontFamily: styling.fontFamily, color: styling.secondaryColor }}
                        >
                            "{content.definition}"
                        </p>
                    </div>

                    {/* Etymology & Example */}
                    <div
                        className="flex flex-col gap-4 mt-8 opacity-80"
                        style={{
                            opacity: defOpacity,
                            transform: `translateY(${interpolate(frame, [defStartFrame + 10, defStartFrame + 40], [20, 0], { extrapolateRight: 'clamp' })}px)`
                        }}
                    >
                        {content.etymology && (
                            <p className="text-xl font-light uppercase tracking-widest text-gray-300">
                                ORIGIN: {content.etymology}
                            </p>
                        )}
                        {content.example && (
                            <p className="text-2xl font-light mt-2 max-w-2xl px-8 border-l-2 border-white/30 pl-6 text-left">
                                Example: {content.example}
                            </p>
                        )}
                    </div>

                </div>
            </AbsoluteFill>
        </AbsoluteFill>
    );
};
