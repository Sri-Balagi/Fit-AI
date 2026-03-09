"use client";

import { useState, useEffect } from "react";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import {
    Play, Clock, CheckCircle, Lock, RefreshCw, X, ChevronRight,
    Dumbbell, Calendar, Filter, Flame, Target
} from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useUserStore } from "@/lib/store";
import { AIService } from "@/lib/ai";

// Muscle group images as fallback
const muscleImageMap: Record<string, string> = {
    "Chest": "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=2070",
    "Legs": "https://images.unsplash.com/photo-1434608519344-49d77a699ded?q=80&w=2074",
    "Core": "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=2070",
    "Full Body": "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=2070",
    "Back": "https://images.unsplash.com/photo-1603287681836-e60567a21f7a?q=80&w=2070",
    "Arms": "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=2070",
    "Shoulders": "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=2069",
    "Cardio": "https://images.unsplash.com/photo-1538805060512-e2565606d1bc?q=80&w=2070",
    "Biceps": "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=2070",
    "Triceps": "https://images.unsplash.com/photo-1530822847156-5df684ec5ee1?q=80&w=2070",
    "Glutes": "https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=2069",
    "Abs": "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=2070"
};

// Specific exercise images for common exercises
const exerciseImageMap: Record<string, string> = {
    "squat": "https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=2069",
    "lunge": "https://images.unsplash.com/photo-1434608519344-49d77a699ded?q=80&w=2074",
    "deadlift": "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?q=80&w=2070",
    "leg press": "https://images.unsplash.com/photo-1434608519344-49d77a699ded?q=80&w=2074",
    "push-up": "https://images.unsplash.com/photo-1598971639058-fab3c3109a00?q=80&w=2070",
    "pushup": "https://images.unsplash.com/photo-1598971639058-fab3c3109a00?q=80&w=2070",
    "bench press": "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=2070",
    "pull-up": "https://images.unsplash.com/photo-1598266663439-2056e6900339?q=80&w=2071",
    "pullup": "https://images.unsplash.com/photo-1598266663439-2056e6900339?q=80&w=2071",
    "row": "https://images.unsplash.com/photo-1603287681836-e60567a21f7a?q=80&w=2070",
    "curl": "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=2070",
    "tricep": "https://images.unsplash.com/photo-1530822847156-5df684ec5ee1?q=80&w=2070",
    "shoulder press": "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=2069",
    "lateral raise": "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=2069",
    "plank": "https://images.unsplash.com/photo-1566241142559-40e1dab266c6?q=80&w=2070",
    "crunch": "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=2070",
    "sit-up": "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=2070",
    "mountain climber": "https://images.unsplash.com/photo-1601422407692-ec4eeec1d9b3?q=80&w=2025",
    "burpee": "https://images.unsplash.com/photo-1601422407692-ec4eeec1d9b3?q=80&w=2025",
    "jumping jack": "https://images.unsplash.com/photo-1601422407692-ec4eeec1d9b3?q=80&w=2025",
    "hiit": "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=2070",
    "running": "https://images.unsplash.com/photo-1538805060512-e2565606d1bc?q=80&w=2070",
    "cardio": "https://images.unsplash.com/photo-1538805060512-e2565606d1bc?q=80&w=2070",
};

const getImage = (exercise: any) => {
    const title = (exercise?.title || "").toLowerCase();
    const muscle = exercise?.muscle || "";

    // First try to match by exercise name
    for (const [key, url] of Object.entries(exerciseImageMap)) {
        if (title.includes(key)) return url;
    }

    // Fallback to muscle group
    const muscleKey = Object.keys(muscleImageMap).find(k =>
        muscle.toLowerCase().includes(k.toLowerCase())
    );
    if (muscleKey) return muscleImageMap[muscleKey];

    return "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=2070";
};

export default function ExercisesPage() {
    const { userId, profile } = useUserStore();
    const [allExercises, setAllExercises] = useState<any[]>([]);
    const [days, setDays] = useState<string[]>([]);
    const [selectedDay, setSelectedDay] = useState<string>("");
    const [swappingExercise, setSwappingExercise] = useState<any>(null);
    const [substitutes, setSubstitutes] = useState<{ name: string, sets_reps: string }[]>([]);
    const [isSubbing, setIsSubbing] = useState(false);
    const [completedDaysCount, setCompletedDaysCount] = useState(0);
    const [completedEx, setCompletedEx] = useState<string[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            const data = await AIService.getRecommendations(userId || 1);
            setAllExercises(data);

            const uniqueDays = Array.from(new Set(data.map((ex: any) => ex.day).filter(Boolean))) as string[];
            uniqueDays.sort((a, b) => {
                const numA = parseInt(a.replace(/\D/g, '')) || 0;
                const numB = parseInt(b.replace(/\D/g, '')) || 0;
                return numA - numB;
            });

            setDays(uniqueDays);

            if (uniqueDays.length > 0 && !selectedDay) {
                const activeIndex = Math.min(completedDaysCount, uniqueDays.length - 1);
                setSelectedDay(uniqueDays[activeIndex]);
            }
        };
        fetchData();
    }, [userId, completedDaysCount, selectedDay]);

    useEffect(() => {
        const stored = localStorage.getItem("completedExercises");
        if (stored) {
            setCompletedEx(JSON.parse(stored));
        }
    }, []);

    const openSubstitution = async (ex: any, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setSwappingExercise(ex);
        setIsSubbing(true);
        const subs = await AIService.getSubstitutes(userId || 1, ex.muscle, ex.title);
        setSubstitutes(subs);
        setIsSubbing(false);
    };

    const performSwap = async (sub: { name: string, sets_reps: string }) => {
        if (!swappingExercise || !userId) return;
        try {
            await AIService.swapExercise(userId, swappingExercise.id, sub.name, sub.sets_reps);
            setAllExercises(prev => prev.map(ex => {
                if (ex.id === swappingExercise.id) {
                    return { ...ex, title: sub.name, duration: sub.sets_reps };
                }
                return ex;
            }));
            setSwappingExercise(null);
            setSubstitutes([]);
        } catch (err) {
            console.error("Swap failed", err);
        }
    };

    const currentExercises = allExercises.filter(ex => ex.day === selectedDay);
    const completedCount = currentExercises.filter(ex => completedEx.includes(ex.title)).length;
    const progress = currentExercises.length > 0 ? (completedCount / currentExercises.length) * 100 : 0;

    return (
        <div className="min-h-screen bg-transparent text-white pb-32">
            {/* Header */}
            <div className="pt-12 pb-6 px-6">
                <div className="flex items-center justify-between mb-2">
                    <div>
                        <p className="text-white/50 text-sm">Your personalized</p>
                        <h1 className="text-3xl font-bold">Workout Plan</h1>
                    </div>
                    <Link href="/profile" className="w-12 h-12 rounded-full bg-gradient-to-br from-ios-blue to-ios-purple flex items-center justify-center text-lg font-bold">
                        {profile.name?.[0]?.toUpperCase() || "U"}
                    </Link>
                </div>

                {/* Goal Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 mt-2">
                    <Target size={14} className="text-ios-green" />
                    <span className="text-xs text-white/70 capitalize">{profile.goal || "Get fit"}</span>
                </div>
            </div>

            <div className="px-6 space-y-6">
                {/* Progress Overview */}
                <GlassCard className="p-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-ios-blue/20 flex items-center justify-center">
                                <Flame size={20} className="text-ios-blue" />
                            </div>
                            <div>
                                <p className="text-sm font-medium">{selectedDay || "Today"}</p>
                                <p className="text-xs text-white/50">{currentExercises.length} exercises</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-2xl font-bold">{completedCount}/{currentExercises.length}</p>
                            <p className="text-xs text-white/50">completed</p>
                        </div>
                    </div>
                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-ios-blue to-ios-purple rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.5 }}
                        />
                    </div>
                </GlassCard>

                {/* Day Selector */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3">Schedule</h3>
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {days.length > 0 ? (
                            days.map((day, i) => {
                                const isLocked = i > completedDaysCount;
                                const isSelected = day === selectedDay;
                                const dayNum = day.replace(/\D/g, '') || (i + 1);

                                return (
                                    <button
                                        key={day}
                                        onClick={() => !isLocked && setSelectedDay(day)}
                                        disabled={isLocked}
                                        className={`flex flex-col items-center min-w-[60px] p-3 rounded-2xl transition-all
                                            ${isSelected
                                                ? "bg-ios-blue shadow-lg shadow-ios-blue/30"
                                                : isLocked
                                                    ? "bg-white/5 opacity-40"
                                                    : "bg-white/5 hover:bg-white/10"
                                            }`}
                                    >
                                        <span className="text-[10px] text-white/50 uppercase">Day</span>
                                        <span className={`text-lg font-bold ${isSelected ? "text-white" : isLocked ? "text-white/30" : ""}`}>
                                            {isLocked ? <Lock size={16} /> : dayNum}
                                        </span>
                                    </button>
                                );
                            })
                        ) : (
                            [1, 2, 3, 4, 5].map(i => <div key={i} className="h-16 w-16 bg-white/5 rounded-2xl animate-pulse" />)
                        )}
                    </div>
                </div>

                {/* Exercise List */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3">Exercises</h3>
                    <div className="space-y-3">
                        {currentExercises.length === 0 ? (
                            <div className="text-center py-16">
                                <Dumbbell size={40} className="mx-auto text-white/20 mb-3" />
                                <p className="text-white/40">{days.length === 0 ? "Generating your plan..." : "Rest day! Take it easy."}</p>
                            </div>
                        ) : (
                            currentExercises.map((ex, i) => {
                                const isCompleted = completedEx.includes(ex.title);

                                return (
                                    <motion.div
                                        key={ex.id || i}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                    >
                                        <Link href={isCompleted ? "#" : `/workout/vision?exercise=${encodeURIComponent(ex.title)}&details=${encodeURIComponent(ex.duration || "3 sets of 12 reps")}`}>
                                            <GlassCard className={`p-0 overflow-hidden group transition-all ${isCompleted ? "opacity-50" : "hover:scale-[1.02]"}`}>
                                                <div className="flex items-center p-4 gap-4">
                                                    {/* Image */}
                                                    <div className="h-16 w-16 rounded-xl bg-white/10 overflow-hidden flex-shrink-0 relative">
                                                        <img src={getImage(ex)} alt={ex.title} className="h-full w-full object-cover" />
                                                        {isCompleted && (
                                                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                                                <CheckCircle size={24} className="text-ios-green" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Info */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/60">
                                                                {ex.muscle?.toUpperCase() || "GENERAL"}
                                                            </span>
                                                        </div>
                                                        <h3 className={`font-bold text-base truncate ${isCompleted ? "line-through text-white/50" : ""}`}>
                                                            {ex.title}
                                                        </h3>
                                                        <div className="flex items-center gap-2 mt-1 text-xs text-white/50">
                                                            <Clock size={12} />
                                                            <span>{ex.duration || "3 sets"}</span>
                                                        </div>
                                                    </div>

                                                    {/* Actions */}
                                                    <div className="flex items-center gap-2">
                                                        {!isCompleted && (
                                                            <button
                                                                onClick={(e) => openSubstitution(ex, e)}
                                                                className="h-10 w-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/20 transition"
                                                            >
                                                                <RefreshCw size={16} className="text-white/60" />
                                                            </button>
                                                        )}
                                                        <div className={`h-10 w-10 rounded-full flex items-center justify-center transition
                                                            ${isCompleted
                                                                ? "bg-ios-green/20 text-ios-green"
                                                                : "bg-white/10 group-hover:bg-ios-blue"
                                                            }`}>
                                                            {isCompleted
                                                                ? <CheckCircle size={16} />
                                                                : <Play size={16} fill="white" className="translate-x-0.5" />
                                                            }
                                                        </div>
                                                    </div>
                                                </div>
                                            </GlassCard>
                                        </Link>
                                    </motion.div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* Substitution Modal */}
            <AnimatePresence>
                {swappingExercise && (
                    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSwappingExercise(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            className="relative w-full max-w-lg bg-[#1a1a2e] rounded-t-3xl p-6 border-t border-white/10 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-xl font-bold">Swap Exercise</h2>
                                    <p className="text-sm text-white/50">Alternatives for {swappingExercise.title}</p>
                                </div>
                                <button onClick={() => setSwappingExercise(null)} className="h-10 w-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-3 max-h-[60vh] overflow-y-auto no-scrollbar pb-6">
                                {isSubbing ? (
                                    <div className="py-16 text-center text-white/40 animate-pulse flex flex-col items-center gap-4">
                                        <RefreshCw size={40} className="animate-spin text-ios-blue" />
                                        Finding safe alternatives...
                                    </div>
                                ) : substitutes.length === 0 ? (
                                    <div className="py-16 text-center text-white/40">No suitable swaps found.</div>
                                ) : (
                                    substitutes.map(sub => {
                                        const normalize = (str: string) => str.toLowerCase().replace(/[\s\-]/g, '');
                                        const alreadyInPlan = allExercises.some(ex => normalize(ex.title) === normalize(sub.name));

                                        return (
                                            <button
                                                key={sub.name}
                                                onClick={() => !alreadyInPlan && performSwap(sub)}
                                                disabled={alreadyInPlan}
                                                className={`w-full p-4 rounded-2xl border transition-all text-left flex justify-between items-center group
                                                    ${alreadyInPlan
                                                        ? "bg-white/[0.02] border-white/5 opacity-40 cursor-not-allowed"
                                                        : "bg-white/5 border-white/10 hover:border-ios-blue hover:bg-ios-blue/10"
                                                    }`}
                                            >
                                                <div>
                                                    <span className="font-semibold block">{sub.name}</span>
                                                    <span className={`text-sm ${alreadyInPlan ? "text-white/30" : "text-ios-blue"}`}>
                                                        {alreadyInPlan ? "Already in plan" : sub.sets_reps}
                                                    </span>
                                                </div>
                                                <ChevronRight size={18} className={alreadyInPlan ? "text-white/20" : "text-ios-blue"} />
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <NavigationBar />
        </div>
    );
}
