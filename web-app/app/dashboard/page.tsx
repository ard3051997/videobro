"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Wand2, ImagePlus, Loader2, Palette, Type, Layout, Terminal, CheckCircle2, XCircle, Clock } from "lucide-react";
import { ReferenceUploader } from "@/components/reference-uploader";

interface AnalysisResult {
    colors: string[];
    fontStyle: string;
    layout: string;
    mood: string;
}

interface Project {
    id: number;
    title: string;
    prompt: string;
    videoPath: string;
    timestamp: string;
    status: "success" | "error";
}

interface LogEntry {
    id: number;
    message: string;
    type: "info" | "success" | "error" | "loading";
    timestamp: string;
}

export default function Dashboard() {
    const [prompt, setPrompt] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [showUploader, setShowUploader] = useState(false);
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const [projects, setProjects] = useState<Project[]>([]);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const logEndRef = useRef<HTMLDivElement>(null);

    const addLog = (message: string, type: LogEntry["type"] = "info") => {
        setLogs(prev => [...prev, {
            id: Date.now() + Math.random(),
            message,
            type,
            timestamp: new Date().toLocaleTimeString(),
        }]);
    };

    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    const handleGenerate = async () => {
        if (!prompt) return;
        setIsGenerating(true);
        setLogs([]);

        addLog(`🚀 Starting generation for: "${prompt}"`, "info");
        addLog(`📦 Sending prompt to AI Director (Gemini 2.0 Flash)...`, "loading");

        try {
            const response = await fetch("/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt, analysis }),
            });

            addLog(`📡 API responded with status: ${response.status}`, "info");

            const data = await response.json();

            if (data.success) {
                addLog(`✅ Director script generated!`, "success");
                addLog(`🎬 Remotion rendered: ${data.videoPath}`, "success");
                addLog(`🏁 Done! Video saved to out/${data.videoPath}`, "success");

                setProjects(prev => [{
                    id: Date.now(),
                    title: data.primaryTitle || "Production",
                    videoPath: data.videoPath,
                    prompt: prompt,
                    timestamp: new Date().toLocaleTimeString(),
                    status: "success",
                }, ...prev]);
            } else {
                addLog(`❌ Generation failed: ${data.error}`, "error");
            }
        } catch (error: any) {
            addLog(`💥 Network/Server error: ${error.message}`, "error");
        } finally {
            setIsGenerating(false);
        }
    };

    const LogIcon = ({ type }: { type: LogEntry["type"] }) => {
        switch (type) {
            case "success": return <CheckCircle2 className="w-3 h-3 text-green-400 shrink-0" />;
            case "error": return <XCircle className="w-3 h-3 text-red-400 shrink-0" />;
            case "loading": return <Loader2 className="w-3 h-3 text-yellow-400 animate-spin shrink-0" />;
            default: return <Clock className="w-3 h-3 text-blue-400 shrink-0" />;
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground p-8 gap-8">
            {/* Header */}
            <header className="flex justify-between items-center">
                <h1 className="text-2xl font-bold italic tracking-tighter">CONTENT ENGINE</h1>
                <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                        Renderer Active
                    </Badge>
                    <Badge variant="secondary">v0.3.0</Badge>
                </div>
            </header>

            {/* Main Input Area */}
            <div className="w-full max-w-3xl mx-auto flex flex-col gap-6">

                {/* Prompt Card */}
                <Card className="border-dashed border-2 bg-muted/20 overflow-hidden relative">
                    <CardContent className="p-8 flex flex-col gap-4 items-center text-center">
                        <div className="bg-primary/10 p-4 rounded-full relative z-10">
                            <Wand2 className="w-8 h-8 text-primary" />
                        </div>
                        <h2 className="text-xl font-semibold relative z-10 tracking-tight">What do you want to create today?</h2>

                        <div className="flex w-full gap-2 relative z-10">
                            <Input
                                placeholder="e.g. Explain the history of coffee in 20 seconds..."
                                className="flex-1 text-lg h-14 bg-background/50"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                            />
                            <Button size="lg" className="h-14 px-8" onClick={handleGenerate} disabled={isGenerating}>
                                {isGenerating ? <><Loader2 className="animate-spin mr-2 w-4 h-4" /> Rendering...</> : "Generate"}
                            </Button>
                        </div>

                        <div className="text-sm text-muted-foreground flex gap-4 mt-2 relative z-10">
                            <span
                                className={`flex items-center gap-1 cursor-pointer transition-colors ${showUploader ? "text-primary font-medium" : "hover:text-foreground"}`}
                                onClick={() => setShowUploader(!showUploader)}
                            >
                                <ImagePlus className="w-4 h-4" />
                                {showUploader ? "Style Referenced ✓" : "Add Visual Style"}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Reference Uploader Section */}
                {showUploader && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <ReferenceUploader onAnalysisComplete={(data) => {
                            setAnalysis(data);
                            addLog(`🎨 Style extracted: ${data.colors?.length || 0} colors, ${data.fontStyle} font, ${data.layout} layout`, "success");
                        }} />

                        {analysis && (
                            <Card className="bg-primary/5 border-primary/20 backdrop-blur-sm">
                                <CardContent className="p-6 flex flex-col gap-4">
                                    <h3 className="font-semibold flex items-center gap-2 text-sm uppercase tracking-widest text-primary">
                                        Visual Intelligence
                                    </h3>
                                    <div className="space-y-4">
                                        <div>
                                            <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1 mb-2">
                                                <Palette className="w-3 h-3" /> Color DNA
                                            </span>
                                            <div className="flex gap-2">
                                                {analysis.colors.map((color, i) => (
                                                    <div
                                                        key={i}
                                                        className="w-10 h-10 rounded-xl border-2 border-background shadow-xl"
                                                        style={{ backgroundColor: color }}
                                                        title={color}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-3 gap-3 pt-2">
                                            <div>
                                                <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1 mb-1">
                                                    <Type className="w-3 h-3" /> Font
                                                </span>
                                                <div className="bg-background/80 px-3 py-2 rounded-lg border text-sm font-medium capitalize">
                                                    {analysis.fontStyle}
                                                </div>
                                            </div>
                                            <div>
                                                <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1 mb-1">
                                                    <Layout className="w-3 h-3" /> Layout
                                                </span>
                                                <div className="bg-background/80 px-3 py-2 rounded-lg border text-sm font-medium capitalize">
                                                    {analysis.layout}
                                                </div>
                                            </div>
                                            <div>
                                                <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1 mb-1">
                                                    🎭 Mood
                                                </span>
                                                <div className="bg-background/80 px-3 py-2 rounded-lg border text-sm font-medium capitalize">
                                                    {analysis.mood}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}

                {/* ===== DEBUG LOG PANEL ===== */}
                {logs.length > 0 && (
                    <Card className="bg-black/80 border-zinc-800 overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-900/50">
                            <Terminal className="w-4 h-4 text-green-400" />
                            <span className="text-xs font-mono text-green-400 uppercase tracking-widest">Live Debug Console</span>
                            {isGenerating && <Loader2 className="w-3 h-3 text-yellow-400 animate-spin ml-auto" />}
                        </div>
                        <CardContent className="p-0">
                            <div className="max-h-48 overflow-y-auto p-4 space-y-1 font-mono text-xs">
                                {logs.map(log => (
                                    <div key={log.id} className="flex items-start gap-2">
                                        <span className="text-zinc-600 shrink-0">{log.timestamp}</span>
                                        <LogIcon type={log.type} />
                                        <span className={
                                            log.type === "error" ? "text-red-400" :
                                                log.type === "success" ? "text-green-400" :
                                                    log.type === "loading" ? "text-yellow-400" :
                                                        "text-zinc-300"
                                        }>
                                            {log.message}
                                        </span>
                                    </div>
                                ))}
                                <div ref={logEndRef} />
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* ===== PRODUCTION HISTORY ===== */}
            <div className="max-w-6xl mx-auto w-full pt-4">
                <div className="flex justify-between items-end mb-6">
                    <div>
                        <h3 className="text-xl font-bold tracking-tight">Production History</h3>
                        <p className="text-sm text-muted-foreground">
                            {projects.length === 0 ? "Your generated videos will appear here" : `${projects.length} render${projects.length > 1 ? "s" : ""} completed`}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.length === 0 ? (
                        <div className="col-span-full border-2 border-dashed rounded-2xl p-16 text-center text-muted-foreground bg-muted/5">
                            <div className="max-w-xs mx-auto flex flex-col items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center opacity-50">
                                    <Wand2 className="w-6 h-6" />
                                </div>
                                <p className="text-sm">No renders yet. Describe a scene above and hit Generate to create your first video.</p>
                            </div>
                        </div>
                    ) : (
                        projects.map(project => (
                            <Card key={project.id} className="overflow-hidden bg-muted/10 hover:border-primary/50 transition-all rounded-2xl group">
                                <CardContent className="p-0">
                                    <div className="aspect-video bg-gradient-to-br from-zinc-900 to-zinc-800 relative flex items-center justify-center">
                                        <div className="text-center p-6">
                                            <Badge className="mb-3 bg-primary/90">{project.title}</Badge>
                                            <p className="text-xs text-zinc-400 max-w-[200px] mx-auto">{project.prompt}</p>
                                        </div>
                                        <div className="absolute top-3 right-3">
                                            {project.status === "success" ? (
                                                <CheckCircle2 className="w-5 h-5 text-green-400" />
                                            ) : (
                                                <XCircle className="w-5 h-5 text-red-400" />
                                            )}
                                        </div>
                                    </div>
                                    <div className="p-4 border-t bg-background/50 flex justify-between items-center">
                                        <span className="text-xs text-muted-foreground">{project.timestamp}</span>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-[9px]">
                                                📁 out/{project.videoPath}
                                            </Badge>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
