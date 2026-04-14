import React, { useState } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface DirectorControlsProps {
    currentWord: string;
}

export const DirectorControls: React.FC<DirectorControlsProps> = ({ currentWord }) => {
    const [status, setStatus] = useState<'idle' | 'generating' | 'rendering'>('idle');
    const [message, setMessage] = useState('');

    // Failsafe: Do not render controls if we are in a headless browser (rendering video)
    if (typeof window !== 'undefined' && /HeadlessChrome/.test(window.navigator.userAgent)) {
        return null;
    }

    const handleGenerate = async () => {
        if (status !== 'idle') return;
        setStatus('generating');
        setMessage('Consulting AI & Downloading Assets...');

        try {
            const res = await fetch(`${API_BASE}/generate`, { method: 'POST' });
            const data = await res.json();

            if (data.success) {
                setMessage('Done! Reloading...');
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } else {
                setMessage('Error: ' + data.error);
                setStatus('idle');
            }
        } catch (e) {
            setMessage('Network Error');
            setStatus('idle');
        }
    };

    const handleRender = async () => {
        if (!currentWord || status !== 'idle') return;
        setStatus('rendering');
        setMessage(`Rendering "${currentWord}"...`);

        try {
            const res = await fetch(`${API_BASE}/render`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: currentWord })
            });
            const data = await res.json();

            if (data.success) {
                setMessage('✅ Render Saved to out folder!');
                setTimeout(() => setStatus('idle'), 3000);
            } else {
                setMessage('Render Failed: ' + data.error);
                setStatus('idle');
            }
        } catch (e) {
            setMessage('Network Error');
            setStatus('idle');
        }
    };

    return (
        <div className="absolute bottom-8 right-8 z-50 flex flex-col gap-4 items-end font-sans">
            {message && (
                <div className="bg-black/80 text-white px-4 py-2 rounded-lg text-sm mb-2 backdrop-blur-md">
                    {message}
                </div>
            )}

            <div className="flex gap-2">
                <button
                    onClick={handleGenerate}
                    disabled={status !== 'idle'}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg font-bold transition-all disabled:opacity-50 flex items-center gap-2"
                >
                    {status === 'generating' ? '⏳ Generating...' : '🎲 New Word'}
                </button>

                <button
                    onClick={handleRender}
                    disabled={status !== 'idle'}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-lg font-bold transition-all disabled:opacity-50 flex items-center gap-2"
                >
                    {status === 'rendering' ? '⚙️ Rendering...' : `🎬 Render "${currentWord}"`}
                </button>
            </div>

            <div className="text-xs text-white/50 bg-black/30 p-1 rounded px-2 backdrop-blur-sm">
                Director Mode Active • Port 3001
            </div>
        </div>
    );
};
