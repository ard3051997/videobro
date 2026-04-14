import { z } from 'zod';
import { staticFile } from 'remotion';


export const ContentSchema = z.object({
    word: z.string(),
    pronunciation: z.string().optional(),
    definition: z.string(),
    etymology: z.string().optional(),
    example: z.string().optional(),
});

export const MediaSchema = z.object({
    backgroundType: z.enum(['image', 'video']),
    backgroundUrl: z.string(),
    audioUrl: z.string(),
    audioVolume: z.number().min(0).max(1).default(0.5),
});

export const StylingSchema = z.object({
    template: z.enum(['minimal', 'elegant', 'bold', 'vintage', 'modern']),
    primaryColor: z.string(),
    secondaryColor: z.string(),
    fontFamily: z.string(),
});

export const TimingSchema = z.object({
    durationInSeconds: z.number(),
    wordDisplayStart: z.number().default(0),
    definitionDisplayStart: z.number().default(2),
});

export const VideoRequestSchema = z.object({
    videoId: z.string(),
    content: ContentSchema,
    media: MediaSchema,
    styling: StylingSchema,
    timing: TimingSchema,
});

export type VideoRequest = z.infer<typeof VideoRequestSchema>;

// Default props for preview
export const defaultVideoRequest: VideoRequest = {
    videoId: 'demo-1',
    content: {
        word: 'Petrichor',
        pronunciation: '/ˈpeˌtrīkôr/',
        definition: 'The pleasant smell that frequently accompanies the first rain after a long period of warm, dry weather.',
        etymology: 'From Greek petra (stone) + ichor (fluid)',
        example: 'She inhaled deeply, loving the petrichor rising from the damp earth.'
    },
    media: {
        backgroundType: 'image',
        backgroundUrl: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?ixlib=rb-1.2.1&auto=format&fit=crop&w=1080&q=80',
        audioUrl: staticFile('audio.mp3'),
        audioVolume: 0.5
    },
    styling: {
        template: 'minimal',
        primaryColor: '#000000',
        secondaryColor: '#ffffff',
        fontFamily: 'Inter'
    },
    timing: {
        durationInSeconds: 15,
        wordDisplayStart: 0,
        definitionDisplayStart: 2
    }
};
