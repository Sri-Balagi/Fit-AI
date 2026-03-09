"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { ChevronLeft, Play, Clock, Flame, Target, Dumbbell, Info } from "lucide-react";
import { useUserStore } from "@/lib/store";
import { api } from "@/services/api";
import { motion } from "framer-motion";

export default function WorkoutViewPage() {
    const params = useParams();
    const router = useRouter();
    const { userId } = useUserStore();
    const [exercise, setExercise] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchExercise = async () => {
            if (!userId) return;
            try {
                const plan = await api.getExercisePlan(userId);
                const id = Number(params.id);
                if (Array.isArray(plan) && plan.length >= id) {
                    const item = plan[id - 1];
                    setExercise({
                        id: id,
                        title: item.exercise_name,
                        muscle: item.muscle_group,
                        duration: item.sets_reps,
                        calories: 100,
                        image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80"
                    });
                }
            } catch (e) {
                console.error(e);
            } finally {
                setIsLoading(false);
            }
        };
        fetchExercise();
    }, [userId, params.id]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-transparent text-white flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-ios-blue border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-white/50">Loading exercise...</p>
            </div>
        );
    }

    if (!exercise) {
        return (
            <div className="min-h-screen bg-transparent text-white flex flex-col items-center justify-center p-6">
                <Dumbbell size={48} className="text-white/20 mb-4" />
                <p className="text-white/60 text-center">Exercise not found</p>
                <GlassButton className="mt-4" onClick={() => router.back()}>
                    <ChevronLeft size={18} /> Go Back
                </GlassButton>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-transparent text-white pb-32 relative">
            {/* Hero Image */}
            <div
                className="absolute top-0 left-0 w-full h-[320px] bg-cover bg-center z-0"
                style={{ backgroundImage: `url(${exercise.image})` }}
            >
                <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black" />
            </div>

            {/* Back Button */}
            <div className="relative z-10 p-6 pt-12">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-white/80 hover:text-white transition mb-40"
                >
                    <ChevronLeft size={20} />
                    <span className="text-sm">Back</span>
                </button>
            </div>

            {/* Content */}
            <div className="relative z-10 px-6 -mt-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    {/* Muscle Badge */}
                    <span className="inline-block px-3 py-1 rounded-full bg-ios-blue/20 text-ios-blue text-xs font-semibold uppercase tracking-wider mb-3">
                        {exercise.muscle}
                    </span>

                    <h1 className="text-3xl font-bold mb-4">{exercise.title}</h1>

                    {/* Stats Row */}
                    <div className="flex gap-4 mb-6">
                        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                            <Clock size={16} className="text-white/50" />
                            <span className="text-sm">{exercise.duration}</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                            <Flame size={16} className="text-orange-400" />
                            <span className="text-sm">{exercise.calories} kcal</span>
                        </div>
                    </div>

                    {/* Instructions Card */}
                    <GlassCard className="p-5 mb-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Info size={18} className="text-ios-blue" />
                            <h2 className="font-semibold">How to Perform</h2>
                        </div>
                        <p className="text-white/60 text-sm leading-relaxed">
                            Focus on maintaining proper form throughout each repetition. Control your breathing
                            — exhale during the exertion phase and inhale during the return phase.
                            Start with lighter weights if needed to master the movement pattern.
                        </p>
                    </GlassCard>

                    {/* Tips Card */}
                    <GlassCard className="p-5 mb-6 border-ios-green/20 bg-ios-green/5">
                        <div className="flex items-center gap-2 mb-3">
                            <Target size={18} className="text-ios-green" />
                            <h2 className="font-semibold text-ios-green">Pro Tips</h2>
                        </div>
                        <ul className="text-white/60 text-sm space-y-2">
                            <li>• Warm up for 5 minutes before starting</li>
                            <li>• Rest 60-90 seconds between sets</li>
                            <li>• Stay hydrated throughout your workout</li>
                        </ul>
                    </GlassCard>

                    {/* Start Button */}
                    <GlassButton
                        className="w-full py-4 text-lg font-bold flex items-center justify-center gap-3 group bg-ios-blue hover:bg-ios-blue/90"
                        onClick={() => router.push(`/workout/vision?exercise=${encodeURIComponent(exercise.title)}&details=${encodeURIComponent(exercise.duration)}`)}
                    >
                        <Play size={22} fill="white" className="group-hover:scale-110 transition" />
                        Start with AI Coach
                    </GlassButton>
                </motion.div>
            </div>

            <NavigationBar />
        </div>
    );
}
