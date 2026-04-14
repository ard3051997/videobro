
import { AbsoluteFill, Img, staticFile } from 'remotion';
import React from 'react';
import '../../index.css';

export interface SlideData {
    title: string;
    content: string;
    type: 'title' | 'list' | 'text' | 'misuse';
    backgroundImage?: string;
    pronunciation?: string;
    meaning?: string;
    misuse?: string;
    alternative?: string;
}

export const CarouselTemplate: React.FC<{ slide: SlideData, totalSlides: number, currentSlideIndex: number }> = ({ slide, totalSlides, currentSlideIndex }) => {

    return (
        <AbsoluteFill className="bg-black text-white font-serif">
            {/* Background Image (Darkened) */}
            {slide.backgroundImage && (
                <AbsoluteFill>
                    <Img src={slide.backgroundImage} className="w-full h-full object-cover opacity-60" />
                    <div className="absolute inset-0 bg-black/70" />
                </AbsoluteFill>
            )}

            <AbsoluteFill className="p-16 flex flex-col justify-between">

                {/* Header / Pagination */}
                <div className="flex justify-between items-center opacity-50 text-sm tracking-widest uppercase mb-8 font-sans">
                    <span>Dictionary of Reality</span>
                    <span>{currentSlideIndex + 1} / {totalSlides}</span>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col justify-center">

                    {/* TYPE: TITLE (Slide 1) */}
                    {slide.type === 'title' && (
                        <div className="flex flex-col gap-6">
                            <h1 className="text-8xl font-black tracking-tighter leading-[0.9]">
                                {slide.title}
                            </h1>
                            <div className="w-24 h-2 bg-white/20 my-4" />
                            <p className="text-3xl font-light leading-relaxed text-white/90">
                                {slide.content}
                            </p>
                        </div>
                    )}

                    {/* TYPE: LIST (Bullet points) */}
                    {slide.type === 'list' && (
                        <div className="flex flex-col gap-8">
                            <h2 className="text-5xl font-bold border-b border-white/20 pb-6 mb-4">
                                {slide.title}
                            </h2>
                            <ul className="flex flex-col gap-6">
                                {slide.content.split('\n').map((item, i) => (
                                    <li key={i} className="text-3xl font-medium flex gap-4 items-start">
                                        <span className="text-blue-400 mt-1">►</span>
                                        <span className="leading-snug">{item.trim()}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* TYPE: TEXT (Paragraphs) */}
                    {slide.type === 'text' && (
                        <div className="flex flex-col gap-8">
                            <h2 className="text-5xl font-bold text-blue-300">
                                {slide.title}
                            </h2>
                            <p className="text-3xl font-medium leading-relaxed whitespace-pre-wrap">
                                {slide.content}
                            </p>
                        </div>
                    )}

                    {/* TYPE: MISUSE (Detailed Word Breakdown) */}
                    {slide.type === 'misuse' && (
                        <div className="flex flex-col justify-center h-full">
                            {/* Word & Pronunciation */}
                            <div className="mb-8">
                                <h1 className="text-7xl font-bold mb-2">{slide.title}</h1>
                                <p className="text-2xl opacity-60 font-sans italic">{slide.pronunciation}</p>
                            </div>

                            {/* Grid Layout for details */}
                            <div className="flex flex-col gap-8">

                                {/* Meaning */}
                                <div>
                                    <h3 className="text-sm font-sans uppercase tracking-widest text-blue-300 mb-2 opacity-80">Meaning</h3>
                                    <p className="text-2xl leading-snug">{slide.meaning}</p>
                                </div>

                                {/* Common Misuse */}
                                <div className="p-6 bg-red-900/20 border-l-4 border-red-500/50">
                                    <h3 className="text-sm font-sans uppercase tracking-widest text-red-300 mb-2 opacity-80">Common Misuse</h3>
                                    <p className="text-2xl leading-snug">{slide.misuse}</p>
                                </div>

                                {/* Correct Alternative */}
                                <div className="p-6 bg-green-900/20 border-l-4 border-green-500/50">
                                    <h3 className="text-sm font-sans uppercase tracking-widest text-green-300 mb-2 opacity-80">Correct Alternative</h3>
                                    <p className="text-2xl leading-snug">{slide.alternative}</p>
                                </div>

                            </div>
                        </div>
                    )}

                </div>

                {/* Footer Brand */}
                <div className="mt-8 flex justify-end">
                    <span className="font-mono text-sm opacity-30">@logophile</span>
                </div>

            </AbsoluteFill>
        </AbsoluteFill>
    );
};
