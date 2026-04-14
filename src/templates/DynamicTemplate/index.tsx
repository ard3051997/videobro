import { AbsoluteFill, useCurrentFrame, useVideoConfig, Audio, interpolate, Series } from 'remotion';
import { z } from 'zod';
import React from 'react';

export const SceneSchema = z.object({
    title: z.string(),
    body: z.string(),
});

export const DynamicTemplateSchema = z.object({
    scenes: z.array(SceneSchema),
    colors: z.array(z.string()),
    fontStyle: z.enum(['serif', 'sans-serif', 'display', 'handwritten']),
    layout: z.enum(['centered', 'split', 'overlay', 'kinetic']),
    mood: z.string(),
    audioUrl: z.string().optional(),
    backgroundUrl: z.string().optional(),
});

const Scene: React.FC<{
    scene: z.infer<typeof SceneSchema>;
    colors: string[];
    fontFam: string;
    layout: string;
    mood: string;
    index: number;
    total: number;
}> = ({ scene, colors, fontFam, layout, mood, index, total }) => {
    const frame = useCurrentFrame();

    const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
    const bodyOpacity = interpolate(frame, [12, 35], [0, 1], { extrapolateRight: "clamp" });
    const slideUp = interpolate(frame, [0, 20], [40, 0], { extrapolateRight: "clamp" });

    const getLayoutStyle = (): React.CSSProperties => {
        const common: React.CSSProperties = {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 80,
            textAlign: 'center',
        };

        switch (layout) {
            case 'split': return { ...common, justifyContent: 'flex-start', paddingTop: 200 };
            case 'overlay': return { ...common, backgroundColor: 'rgba(0,0,0,0.5)' };
            case 'kinetic': return { ...common, alignItems: 'flex-start', textAlign: 'left' };
            default: return common;
        }
    };

    return (
        <AbsoluteFill style={getLayoutStyle()}>
            <h1
                style={{
                    fontFamily: fontFam,
                    fontSize: 80,
                    color: colors[1] || '#fff',
                    opacity: titleOpacity,
                    transform: `translateY(${slideUp}px)`,
                    marginBottom: 30,
                    textShadow: '0 4px 20px rgba(0,0,0,0.5)',
                    lineHeight: 1.1,
                }}
            >
                {scene.title}
            </h1>

            <p
                style={{
                    fontFamily: fontFam,
                    fontSize: 36,
                    color: colors[2] || '#ddd',
                    opacity: bodyOpacity,
                    maxWidth: '90%',
                    lineHeight: 1.4,
                }}
            >
                {scene.body}
            </p>

            {/* Scene counter */}
            <div style={{
                position: 'absolute',
                bottom: 80,
                display: 'flex',
                gap: 12,
                alignItems: 'center',
            }}>
                {Array.from({ length: total }).map((_, i) => (
                    <div key={i} style={{
                        width: i === index ? 32 : 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: i === index ? (colors[1] || '#fff') : 'rgba(255,255,255,0.3)',
                        transition: 'all 0.3s',
                    }} />
                ))}
            </div>

            <div style={{
                position: 'absolute',
                bottom: 40,
                fontSize: 14,
                color: colors[3] || '#888',
                opacity: 0.4,
                textTransform: 'uppercase',
                letterSpacing: 6,
            }}>
                {mood}
            </div>
        </AbsoluteFill>
    );
};

export const DynamicTemplate: React.FC<z.infer<typeof DynamicTemplateSchema>> = ({
    scenes,
    colors,
    fontStyle,
    layout,
    mood,
    audioUrl,
    backgroundUrl,
}) => {
    const { durationInFrames } = useVideoConfig();
    const sceneDuration = Math.floor(durationInFrames / (scenes.length || 1));

    const getFontFamily = () => {
        switch (fontStyle) {
            case 'serif': return 'Georgia, serif';
            case 'display': return 'Impact, sans-serif';
            case 'handwritten': return 'Brush Script MT, cursive';
            default: return 'Inter, system-ui, sans-serif';
        }
    };

    return (
        <AbsoluteFill style={{ backgroundColor: colors[0] || '#000' }}>
            {backgroundUrl && (
                <AbsoluteFill>
                    {backgroundUrl.endsWith('.mp4') ? (
                        <video src={backgroundUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                    ) : (
                        <img src={backgroundUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                </AbsoluteFill>
            )}

            <AbsoluteFill style={{ backgroundColor: 'rgba(0,0,0,0.3)' }} />

            <Series>
                {scenes.map((scene, i) => (
                    <Series.Sequence key={i} durationInFrames={sceneDuration}>
                        <Scene
                            scene={scene}
                            colors={colors}
                            fontFam={getFontFamily()}
                            layout={layout}
                            mood={mood}
                            index={i}
                            total={scenes.length}
                        />
                    </Series.Sequence>
                ))}
            </Series>

            {audioUrl && <Audio src={audioUrl} />}
        </AbsoluteFill>
    );
};
