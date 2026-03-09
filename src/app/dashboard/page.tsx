"use client";

import { useState, useEffect } from "react";
import { useUserStore } from "@/lib/store";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { useTranslation } from "@/lib/i18n";
import { motion } from "framer-motion";
import {
    Flame, Footprints, Timer, Play, ChevronRight,
    TrendingUp, Dumbbell, Salad, Bot, Calendar, Zap,
    Target, Award
} from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
    const { profile, userId } = useUserStore();
    const { t } = useTranslation();

    const [stats, setStats] = useState({
        caloriesBurned: 0,
        caloriesGoal: 2000,
        steps: 0,
        stepsGoal: 10000,
        activeMinutes: 0,
        activeMinutesGoal: 60,
        workoutsThisWeek: 0
    });

    const [greeting, setGreeting] = useState("Good morning");

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting(t("welcome_back"));
        else if (hour < 17) setGreeting(t("welcome_back"));
        else setGreeting(t("welcome_back"));
    }, [t]);

    useEffect(() => {
        if (!userId) return;

        const loadData = async () => {
            let bmr = 2000;
            if (profile.weight && profile.height && profile.age) {
                if (profile.gender === 'male') {
                    bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + 5;
                } else {
                    bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age - 161;
                }
            }
            if (profile.personal_goal?.includes("lose") || profile.personal_goal?.includes("fat")) {
                bmr -= 300;
            } else if (profile.personal_goal?.includes("muscle") || profile.personal_goal?.includes("gain")) {
                bmr += 300;
            }

            let activeMins = 0;
            try {
                const exPlan = await import("@/services/api").then(m => m.api.getExercisePlan(userId));
                if (Array.isArray(exPlan)) {
                    activeMins = exPlan.length * 15;
                }
            } catch (e) {
                console.log("Failed to load exercise stats", e);
            }

            setStats((prev) => ({
                ...prev,
                caloriesBurned: 0,
                caloriesGoal: 2000,
                activeMinutes: activeMins
            }));
        };
        loadData();
    }, [userId, profile]);

    const progress = Math.min((stats.caloriesBurned / stats.caloriesGoal) * 100, 100);
    const stepsProgress = Math.min((stats.steps / stats.stepsGoal) * 100, 100);
    const activeProgress = Math.min((stats.activeMinutes / stats.activeMinutesGoal) * 100, 100);

    // Quick action card component
    const QuickActionCard = ({ href, icon: Icon, title, subtitle, gradient, iconColor }: {
        href: string, icon: any, title: string, subtitle: string, gradient: string, iconColor: string
    }) => (
        <Link href={href}>
            <div className={`relative overflow-hidden rounded-2xl p-4 bg-white/5 border border-white/10 hover:bg-white/10 transition group`}>
                <div className={`absolute -top-4 -right-4 w-24 h-24 rounded-full blur-2xl opacity-30 ${gradient}`} />
                <div className={`w-12 h-12 rounded-xl ${gradient.replace('bg-', 'bg-')}/20 flex items-center justify-center mb-3 group-hover:scale-110 transition`}>
                    <Icon size={22} className={iconColor} />
                </div>
                <h3 className="font-semibold text-sm">{title}</h3>
                <p className="text-xs text-white/50 mt-0.5">{subtitle}</p>
            </div>
        </Link>
    );

    return (
        <div className="min-h-screen bg-transparent text-white pb-32 relative overflow-hidden">
            {/* Animated background orbs */}
            <div className="absolute top-20 left-10 w-64 h-64 bg-ios-blue/20 rounded-full blur-[100px] animate-pulse" />
            <div className="absolute top-40 right-0 w-48 h-48 bg-ios-pink/20 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '1s' }} />

            <main className="relative z-10">
                {/* Header Section */}
                <div className="px-6 pt-12 pb-6">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-white/50 text-sm">{greeting}</p>
                            <h1 className="text-3xl font-bold mt-1">{profile.name || "Champion"} 👋</h1>
                        </div>
                        <Link href="/profile" className="relative">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-ios-blue to-ios-purple flex items-center justify-center text-lg font-bold shadow-lg">
                                {profile.name?.[0]?.toUpperCase() || "U"}
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-ios-green rounded-full border-2 border-black" />
                        </Link>
                    </div>

                    {/* Goal Badge */}
                    <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                        <Target size={14} className="text-ios-green" />
                        <span className="text-xs text-white/70 capitalize">{profile.goal?.replace("-", " ") || t("goal")}</span>
                    </div>
                </div>

                {/* Main Stats Ring Card */}
                <div className="px-6">
                    <GlassCard className="p-6 relative overflow-hidden">
                        {/* Decoration */}
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-ios-blue/20 rounded-full blur-3xl" />

                        <div className="flex items-center gap-6">
                            {/* Ring */}
                            <div className="relative w-32 h-32 flex-shrink-0">
                                <svg className="w-full h-full transform -rotate-90">
                                    <circle
                                        cx="64" cy="64" r="56"
                                        stroke="rgba(255,255,255,0.1)"
                                        strokeWidth="10"
                                        fill="none"
                                    />
                                    <motion.circle
                                        cx="64" cy="64" r="56"
                                        stroke="url(#gradient)"
                                        strokeWidth="10"
                                        fill="none"
                                        strokeLinecap="round"
                                        strokeDasharray={2 * Math.PI * 56}
                                        initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
                                        animate={{ strokeDashoffset: 2 * Math.PI * 56 * (1 - progress / 100) }}
                                        transition={{ duration: 1.5, ease: "easeOut" }}
                                    />
                                    <defs>
                                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                            <stop offset="0%" stopColor="#007AFF" />
                                            <stop offset="100%" stopColor="#5856D6" />
                                        </linearGradient>
                                    </defs>
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <Flame size={18} className="text-ios-blue mb-1" />
                                    <span className="text-2xl font-bold">{stats.caloriesBurned}</span>
                                    <span className="text-[10px] text-white/50 uppercase tracking-wider">kcal</span>
                                </div>
                            </div>

                            {/* Stats List */}
                            <div className="flex-1 space-y-3">
                                {/* Steps */}
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <div className="flex items-center gap-2">
                                            <Footprints size={14} className="text-ios-green" />
                                            <span className="text-xs text-white/60">{t("steps")}</span>
                                        </div>
                                        <span className="text-sm font-semibold">{stats.steps.toLocaleString()}</span>
                                    </div>
                                    <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                                        <motion.div
                                            className="h-full bg-gradient-to-r from-ios-green to-emerald-400 rounded-full"
                                            initial={{ width: 0 }}
                                            animate={{ width: `${stepsProgress}%` }}
                                            transition={{ duration: 1, ease: "easeOut" }}
                                        />
                                    </div>
                                </div>

                                {/* Active Minutes */}
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <div className="flex items-center gap-2">
                                            <Timer size={14} className="text-ios-pink" />
                                            <span className="text-xs text-white/60">{t("active")}</span>
                                        </div>
                                        <span className="text-sm font-semibold">{stats.activeMinutes}m</span>
                                    </div>
                                    <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                                        <motion.div
                                            className="h-full bg-gradient-to-r from-ios-pink to-rose-400 rounded-full"
                                            initial={{ width: 0 }}
                                            animate={{ width: `${activeProgress}%` }}
                                            transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                                        />
                                    </div>
                                </div>

                                {/* Workouts */}
                                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                    <div className="flex items-center gap-2">
                                        <Award size={14} className="text-ios-purple" />
                                        <span className="text-xs text-white/60">{t("this_week")}</span>
                                    </div>
                                    <span className="text-sm font-semibold">{stats.workoutsThisWeek} {t("workouts")}</span>
                                </div>
                            </div>
                        </div>
                    </GlassCard>
                </div>

                {/* Quick Actions Grid */}
                <div className="px-6 mt-6">
                    <h2 className="text-sm font-medium text-white/40 uppercase tracking-wider mb-3">{t("quick_actions")}</h2>
                    <div className="grid grid-cols-2 gap-3">
                        <QuickActionCard
                            href="/exercises"
                            icon={Dumbbell}
                            title={t("workout_library")}
                            subtitle={t("browse_exercises")}
                            gradient="bg-orange-500"
                            iconColor="text-orange-400"
                        />
                        <QuickActionCard
                            href="/diet"
                            icon={Salad}
                            title={t("diet_plan")}
                            subtitle={t("todays_meals")}
                            gradient="bg-green-500"
                            iconColor="text-green-400"
                        />
                    </div>
                </div>

                {/* Today's Focus */}
                <div className="px-6 mt-6">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-medium text-white/40 uppercase tracking-wider">{t("todays_focus")}</h2>
                        <Link href="/activity" className="text-xs text-ios-blue">View All</Link>
                    </div>

                    <Link href="/workout/vision?exercise=Full%20Body%20HIIT&details=3%20sets%20of%2015%20reps">
                        <GlassCard className="relative overflow-hidden group active:scale-[0.98] transition-all">
                            <div className="absolute inset-0 bg-gradient-to-r from-ios-blue/20 via-ios-purple/10 to-transparent" />
                            <div className="relative z-10">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-ios-blue/20 flex items-center justify-center">
                                            <Zap size={24} className="text-ios-blue" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold">Full Body HIIT</h3>
                                            <div className="flex items-center gap-3 mt-1">
                                                <span className="text-xs text-white/50 flex items-center gap-1">
                                                    <Timer size={12} /> 24 mins
                                                </span>
                                                <span className="text-xs text-white/50 flex items-center gap-1">
                                                    <Flame size={12} /> High Intensity
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="h-12 w-12 bg-ios-blue rounded-full flex items-center justify-center shadow-lg shadow-ios-blue/40 group-hover:scale-110 transition">
                                        <Play fill="white" size={20} className="translate-x-0.5" />
                                    </div>
                                </div>

                                {/* Exercise List */}
                                <div className="mt-4 pt-3 border-t border-white/10">
                                    <p className="text-xs text-white/40 mb-2">Exercises included:</p>
                                    <div className="grid grid-cols-2 gap-1">
                                        <div className="flex items-center gap-2 text-xs text-white/60">
                                            <span className="w-1 h-1 rounded-full bg-ios-blue" /> Jumping Jacks
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-white/60">
                                            <span className="w-1 h-1 rounded-full bg-ios-blue" /> Burpees
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-white/60">
                                            <span className="w-1 h-1 rounded-full bg-ios-blue" /> Mountain Climbers
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-white/60">
                                            <span className="w-1 h-1 rounded-full bg-ios-blue" /> Squat Jumps
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-white/60">
                                            <span className="w-1 h-1 rounded-full bg-ios-blue" /> Push-ups
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-white/60">
                                            <span className="w-1 h-1 rounded-full bg-ios-blue" /> High Knees
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </GlassCard>
                    </Link>
                </div>

                {/* AI Coach Teaser */}
                <div className="px-6 mt-6">
                    <Link href="/coach">
                        <GlassCard variant="thin" className="flex items-center gap-4 group hover:bg-white/10 transition">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center">
                                <Bot size={22} className="text-purple-400" />
                            </div>
                            <div className="flex-1">
                                <h4 className="font-semibold">{t("ask_buddybot")}</h4>
                                <p className="text-xs text-white/50">{t("get_personalized_advice")}</p>
                            </div>
                            <ChevronRight size={18} className="text-white/30 group-hover:text-white/60 transition" />
                        </GlassCard>
                    </Link>
                </div>

                {/* Weekly Streak */}
                <div className="px-6 mt-6">
                    <GlassCard className="p-4">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-medium text-white/60">{t("weekly_activity")}</h3>
                            <span className="text-xs text-ios-green flex items-center gap-1">
                                <TrendingUp size={12} /> +12%
                            </span>
                        </div>
                        <div className="flex justify-between">
                            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                                <div key={i} className="flex flex-col items-center gap-2">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${i < 3
                                        ? 'bg-ios-green/20 text-ios-green'
                                        : i === 3
                                            ? 'bg-ios-blue ring-2 ring-ios-blue/50 text-white'
                                            : 'bg-white/5 text-white/30'
                                        }`}>
                                        {i < 3 ? '✓' : day}
                                    </div>
                                    <span className={`text-[10px] ${i === 3 ? 'text-white' : 'text-white/40'}`}>{day}</span>
                                </div>
                            ))}
                        </div>
                    </GlassCard>
                </div>
            </main>

            <NavigationBar />
        </div>
    );
}
