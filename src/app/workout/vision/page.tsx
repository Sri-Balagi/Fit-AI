"use client";

import { useState, Suspense, useEffect, lazy } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import PoseEstimator from "@/components/vision/PoseEstimator";
import { GlassButton } from "@/components/ui/GlassButton";
import { ChevronLeft, Box, EyeOff, Music, VolumeX, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useWorkoutMusic } from "@/lib/useWorkoutMusic";
import { useTranslation } from "@/lib/i18n";

// Lazy load the 3D component for better performance
const ExerciseModel3D = lazy(() => import("@/components/vision/ExerciseModel3D"));

// 3D Model loading fallback
function Model3DFallback() {
    return (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#0a1a14] to-[#050d0a] rounded-2xl">
            <div className="text-center">
                <div className="w-12 h-12 border-2 border-ios-green border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-white/50">Loading 3D Model...</p>
            </div>
        </div>
    );
}

// Inner component that uses useSearchParams
function VisionWorkoutContent() {
    const searchParams = useSearchParams();
    const exerciseName = searchParams.get("exercise") || "Squat";
    const exerciseDetails = searchParams.get("details") || "3 sets of 12 reps";
    const [feedback, setFeedback] = useState("Stand in full view of the camera");
    const [reps, setReps] = useState(0);
    const [showReference, setShowReference] = useState(false);
    const { t } = useTranslation();

    // Music hook
    const { isPlaying, isMusicEnabled, isMuted, startMusic, stopMusic, toggleMusic } = useWorkoutMusic();

    // Start music when component mounts (if enabled and not manually muted)
    useEffect(() => {
        if (isMusicEnabled && !isMuted) {
            const timer = setTimeout(() => {
                startMusic();
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [isMusicEnabled, isMuted, startMusic]);

    // Stop music when leaving
    useEffect(() => {
        return () => {
            stopMusic();
        };
    }, [stopMusic]);

    const handleComplete = () => {
        const completed = JSON.parse(localStorage.getItem("completedExercises") || "[]");
        if (!completed.includes(exerciseName)) {
            completed.push(exerciseName);
            localStorage.setItem("completedExercises", JSON.stringify(completed));
        }
        stopMusic();
    };

    return (
        <div className="min-h-screen bg-transparent text-white pb-32">
            {/* Top Bar */}
            <div className="p-4 flex items-center justify-between">
                <Link href="/exercises">
                    <GlassButton variant="ghost" className="pl-0">
                        <ChevronLeft /> {t("back")}
                    </GlassButton>
                </Link>
                <div className="flex flex-col items-center">
                    <div className="font-bold text-lg text-transparent bg-clip-text bg-gradient-to-r from-ios-green to-emerald-400">
                        {exerciseName}
                    </div>
                    <div className="text-xs text-white/50">{exerciseDetails}</div>
                </div>

                <div className="flex gap-2">
                    {/* Music Toggle Button */}
                    {isMusicEnabled && (
                        <GlassButton
                            onClick={toggleMusic}
                            className={`transition-all ${isPlaying ? "bg-ios-purple text-white" : "bg-white/10"}`}
                        >
                            {isPlaying ? <Music className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        </GlassButton>
                    )}

                    <GlassButton
                        onClick={() => setShowReference(!showReference)}
                        className={`transition-all ${showReference ? "bg-ios-green text-black" : "bg-white/10"}`}
                    >
                        {showReference ? <EyeOff className="w-4 h-4 mr-2" /> : <Box className="w-4 h-4 mr-2" />}
                        {showReference ? t("hide_3d_model") : t("show_3d_model")}
                    </GlassButton>
                </div>
            </div>

            <div className={`px-4 grid gap-4 lg:h-[calc(100vh-140px)] min-h-[calc(100vh-140px)] transition-all duration-500 ${showReference ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"}`}>
                {/* Left: Main Camera View */}
                <div className="relative h-[60vh] lg:h-full">
                    <PoseEstimator
                        exerciseName={exerciseName}
                        targetDetails={exerciseDetails}
                        onFeedback={setFeedback}
                        onRepCount={setReps}
                        onComplete={handleComplete}
                    />

                    {/* Floating Feedback Card */}
                    <div className="absolute bottom-4 left-4 right-4 flex gap-4">
                        <GlassCard className="flex-1 flex flex-col items-center justify-center p-4 bg-black/50 backdrop-blur-xl">
                            <span className="text-4xl font-bold text-ios-green">{reps}</span>
                            <span className="text-xs text-white/60">{t("reps")}</span>
                        </GlassCard>
                        <GlassCard className="flex-[2] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xl transition-all">
                            <p className="text-center font-medium text-lg animate-pulse">{feedback}</p>
                        </GlassCard>
                    </div>

                    {/* Music indicator */}
                    {isPlaying && (
                        <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-ios-purple/20 border border-ios-purple/30">
                            <Music size={14} className="text-ios-purple animate-pulse" />
                            <span className="text-xs text-ios-purple">Playing</span>
                        </div>
                    )}
                </div>

                {/* Right: 3D Reference Model (Conditional) */}
                {showReference && (
                    <div className="relative h-[60vh] lg:h-full animate-in fade-in slide-in-from-right duration-500">
                        <Suspense fallback={<Model3DFallback />}>
                            <ExerciseModel3D
                                exerciseName={exerciseName}
                                className="h-full"
                            />
                        </Suspense>

                        {/* Exercise Tips Overlay */}
                        <div className="absolute bottom-4 left-4 right-4 z-20">
                            <GlassCard className="p-4 bg-black/60 backdrop-blur-xl">
                                <h3 className="text-sm font-bold mb-2 text-ios-green">Technique Tips</h3>
                                <ul className="text-xs text-white/70 space-y-1">
                                    <li className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-ios-green" />
                                        Keep your back straight
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-ios-green" />
                                        Full range of motion
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-ios-green" />
                                        Control the tempo
                                    </li>
                                </ul>
                            </GlassCard>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// Loading fallback for Suspense
function VisionLoadingFallback() {
    return (
        <div className="min-h-screen bg-transparent flex items-center justify-center">
            <div className="text-center">
                <div className="w-16 h-16 border-4 border-ios-green border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-white/60">Loading Vision Coach...</p>
            </div>
        </div>
    );
}

// Main page component with Suspense boundary
export default function VisionWorkoutPage() {
    return (
        <Suspense fallback={<VisionLoadingFallback />}>
            <VisionWorkoutContent />
        </Suspense>
    );
}
