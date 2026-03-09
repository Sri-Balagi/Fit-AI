"use client";

import { useState, useEffect } from "react";
import { useUserStore } from "@/lib/store";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { GlassCard } from "@/components/ui/GlassCard";
import { motion } from "framer-motion";
import {
    Calendar, Dumbbell, Utensils, TrendingUp, Flame, Clock,
    CheckCircle, ChevronRight, Activity
} from "lucide-react";

export default function ActivityPage() {
    const [selectedDay, setSelectedDay] = useState(1);
    const [exercisePlan, setExercisePlan] = useState<any[]>([]);
    const [dietPlan, setDietPlan] = useState<any[]>([]);
    const { userId } = useUserStore();

    useEffect(() => {
        if (!userId) return;
        const loadPlans = async () => {
            try {
                const { api } = await import("@/services/api");
                const [ex, diet] = await Promise.all([
                    api.getExercisePlan(userId),
                    api.getDietPlan(userId)
                ]);
                setExercisePlan(Array.isArray(ex) ? ex : []);
                setDietPlan(Array.isArray(diet) ? diet : []);
            } catch (e) {
                console.error("Failed to load activity log", e);
            }
        };
        loadPlans();
    }, [userId]);

    // Filter for selected day
    const dayExercises = exercisePlan.filter(ex => {
        if (typeof ex.day_of_week === 'string') {
            return ex.day_of_week.includes(`Day ${selectedDay}`) || ex.day_of_week.includes(getDayName(selectedDay));
        }
        return ex.day_of_week === selectedDay;
    });

    const dayMeals = dietPlan.filter(meal => meal.day_number === selectedDay);

    // Stats
    const totalExercises = dayExercises.length;
    const totalMeals = dayMeals.length;
    const totalCalories = dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0);
    const consistency = (exercisePlan.length > 0 && dietPlan.length > 0) ? 100 : 0;

    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return (
        <div className="min-h-screen bg-transparent text-white pb-32">
            {/* Header */}
            <div className="pt-12 pb-6 px-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-white/50 text-sm">Track your</p>
                        <h1 className="text-3xl font-bold">Activity</h1>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-ios-green/20 flex items-center justify-center">
                        <Activity size={24} className="text-ios-green" />
                    </div>
                </div>
            </div>

            <div className="px-6 space-y-6">
                {/* Weekly Consistency Card */}
                <GlassCard className="p-5 relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-ios-green/20 rounded-full blur-3xl" />

                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-ios-green/20 flex items-center justify-center">
                                <TrendingUp size={24} className="text-ios-green" />
                            </div>
                            <div>
                                <p className="text-sm font-medium">Weekly Streak</p>
                                <p className="text-xs text-white/50">Keep it going!</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="text-3xl font-bold text-ios-green">{consistency}%</span>
                            <p className="text-xs text-white/50">consistency</p>
                        </div>
                    </div>

                    {/* Mini Week View */}
                    <div className="flex justify-between mt-4">
                        {weekDays.map((day, i) => {
                            const isCompleted = i < 3;
                            const isCurrent = i + 1 === selectedDay;
                            return (
                                <div key={day} className="flex flex-col items-center gap-1">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition
                                        ${isCurrent
                                            ? 'bg-ios-blue ring-2 ring-ios-blue/50'
                                            : isCompleted
                                                ? 'bg-ios-green/20 text-ios-green'
                                                : 'bg-white/5 text-white/30'
                                        }`}>
                                        {isCompleted ? <CheckCircle size={14} /> : day[0]}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </GlassCard>

                {/* Day Selector */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3">Select Day</h3>
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {[1, 2, 3, 4, 5, 6, 7].map(day => (
                            <button
                                key={day}
                                onClick={() => setSelectedDay(day)}
                                className={`flex flex-col items-center min-w-[56px] p-3 rounded-2xl transition-all
                                    ${selectedDay === day
                                        ? "bg-ios-blue shadow-lg shadow-ios-blue/30"
                                        : "bg-white/5 hover:bg-white/10"
                                    }`}
                            >
                                <span className="text-[10px] text-white/50 uppercase">{weekDays[day - 1]}</span>
                                <span className="text-lg font-bold">{day}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Day Overview Stats */}
                <div className="grid grid-cols-3 gap-3">
                    <GlassCard className="p-4 text-center">
                        <Dumbbell size={20} className="mx-auto text-orange-400 mb-2" />
                        <p className="text-2xl font-bold">{totalExercises}</p>
                        <p className="text-[10px] text-white/50 uppercase">Exercises</p>
                    </GlassCard>
                    <GlassCard className="p-4 text-center">
                        <Utensils size={20} className="mx-auto text-green-400 mb-2" />
                        <p className="text-2xl font-bold">{totalMeals}</p>
                        <p className="text-[10px] text-white/50 uppercase">Meals</p>
                    </GlassCard>
                    <GlassCard className="p-4 text-center">
                        <Flame size={20} className="mx-auto text-red-400 mb-2" />
                        <p className="text-2xl font-bold">{totalCalories}</p>
                        <p className="text-[10px] text-white/50 uppercase">kcal</p>
                    </GlassCard>
                </div>

                {/* Exercises Section */}
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <Dumbbell size={18} className="text-orange-400" />
                        <h2 className="text-sm font-medium text-white/60 uppercase tracking-wider">Workouts</h2>
                    </div>
                    {dayExercises.length > 0 ? (
                        <div className="space-y-2">
                            {dayExercises.map((ex, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                >
                                    <GlassCard className="p-4 flex items-center justify-between group hover:bg-white/5 transition">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                                                <Dumbbell size={18} className="text-orange-400" />
                                            </div>
                                            <div>
                                                <h3 className="font-medium">{ex.exercise_name}</h3>
                                                <p className="text-xs text-white/50">{ex.sets_reps}</p>
                                            </div>
                                        </div>
                                        <span className="text-xs px-2 py-1 rounded-full bg-white/5 text-white/50">
                                            {ex.muscle_group}
                                        </span>
                                    </GlassCard>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <GlassCard className="p-8 text-center">
                            <Dumbbell size={32} className="mx-auto text-white/20 mb-2" />
                            <p className="text-white/40 text-sm">Rest day or no workout scheduled</p>
                        </GlassCard>
                    )}
                </div>

                {/* Diet Section */}
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <Utensils size={18} className="text-green-400" />
                        <h2 className="text-sm font-medium text-white/60 uppercase tracking-wider">Nutrition</h2>
                    </div>
                    {dayMeals.length > 0 ? (
                        <div className="space-y-2">
                            {dayMeals.map((meal, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                >
                                    <GlassCard className="p-4 group hover:bg-white/5 transition">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-semibold text-ios-blue uppercase">{meal.meal_type}</span>
                                            <span className="text-xs text-white/50">{meal.calories} kcal</span>
                                        </div>
                                        <h3 className="font-medium text-white/90">{meal.meal_description}</h3>
                                        {(meal.protein_g > 0) && (
                                            <div className="mt-2 flex gap-3 text-[10px] text-white/40">
                                                <span>P: {meal.protein_g}g</span>
                                                {meal.carbs_g > 0 && <span>C: {meal.carbs_g}g</span>}
                                                {meal.fats_g > 0 && <span>F: {meal.fats_g}g</span>}
                                            </div>
                                        )}
                                    </GlassCard>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <GlassCard className="p-8 text-center">
                            <Utensils size={32} className="mx-auto text-white/20 mb-2" />
                            <p className="text-white/40 text-sm">No meals scheduled for this day</p>
                        </GlassCard>
                    )}
                </div>
            </div>

            <NavigationBar />
        </div>
    );
}

function getDayName(dayIndex: number) {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    return days[dayIndex - 1] || "";
}
