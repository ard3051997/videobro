"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, UploadCloud, X } from "lucide-react";
import Image from "next/image";

interface ReferenceUploaderProps {
    onAnalysisComplete: (data: any) => void;
}

export function ReferenceUploader({ onAnalysisComplete }: ReferenceUploaderProps) {
    const [preview, setPreview] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [file, setFile] = useState<File | null>(null);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const selectedFile = acceptedFiles[0];
        if (selectedFile) {
            setFile(selectedFile);
            setPreview(URL.createObjectURL(selectedFile));
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "image/*": [".png", ".jpg", ".jpeg", ".webp"],
        },
        maxFiles: 1,
    });

    const handleAnalyze = async () => {
        if (!file) return;

        setIsAnalyzing(true);

        try {
            const formData = new FormData();
            formData.append("image", file);

            const response = await fetch("/api/analyze", {
                method: "POST",
                body: formData,
            });

            const data = await response.json();
            if (data.success) {
                onAnalysisComplete(data.analysis);
            } else {
                console.error("Analysis failed:", data.error);
            }
        } catch (error) {
            console.error("Error analyzing image:", error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const clearImage = () => {
        setPreview(null);
        setFile(null);
    };

    return (
        <Card className="w-full border-dashed border-2 bg-muted/10">
            <CardContent className="p-6">
                {!preview ? (
                    <div
                        {...getRootProps()}
                        className={`flex flex-col items-center justify-center p-8 transition-colors cursor-pointer rounded-lg ${isDragActive ? "bg-primary/10 border-primary" : "hover:bg-muted/20"
                            }`}
                    >
                        <input {...getInputProps()} />
                        <UploadCloud className="w-10 h-10 text-muted-foreground mb-4" />
                        <p className="text-sm font-medium text-center">
                            {isDragActive
                                ? "Drop the reference image here..."
                                : "Drag & drop a reference image, or click to select"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                            Supports PNG, JPG, WEBP
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        <div className="relative w-full aspect-video rounded-lg overflow-hidden border">
                            <Image
                                src={preview}
                                alt="Reference preview"
                                fill
                                className="object-cover"
                            />
                            <Button
                                size="icon"
                                variant="destructive"
                                className="absolute top-2 right-2 h-8 w-8"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    clearImage();
                                }}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </div>

                        <Button
                            className="w-full"
                            onClick={handleAnalyze}
                            disabled={isAnalyzing}
                        >
                            {isAnalyzing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Analyzing Style...
                                </>
                            ) : (
                                "Analyze & Extract Style"
                            )}
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
