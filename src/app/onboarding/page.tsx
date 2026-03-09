"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/lib/store";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { api } from "@/services/api";

// Options Configuration
const BODY_FAT_OPTIONS = [
    { label: "Very Lean (<10%)", value: "Very Lean" },
    { label: "Lean (10-15%)", value: "Lean" },
    { label: "Average (15-20%)", value: "Average" },
    { label: "Above Average (20-25%)", value: "Above Average" },
    { label: "High (>25%)", value: "High" }
];

const STRENGTH_LEVELS = [
    { label: "Beginner (0-5 Pushups)", value: "Beginner" },
    { label: "Novice (5-15 Pushups)", value: "Novice" },
    { label: "Intermediate (15-30 Pushups)", value: "Intermediate" },
    { label: "Advanced (30+ Pushups)", value: "Advanced" }
];

const SLEEP_QUALITY = [
    { label: "Poor (<5 hrs)", value: "Poor" },
    { label: "Average (5-7 hrs)", value: "Average" },
    { label: "Good (7-9 hrs)", value: "Good" },
    { label: "Optimal (9+ hrs)", value: "Optimal" }
];

const STRESS_LEVELS = [
    { label: "Low (Relaxed)", value: "Low" },
    { label: "Moderate (Normal)", value: "Moderate" },
    { label: "High (Chronic)", value: "High" }
];

const BIOMECHANICS = [
    { label: "Average Proportions", value: "Average" },
    { label: "Long Arms / Short Torso", value: "Long Arms" },
    { label: "Short Arms / Long Torso", value: "Short Arms" },
    { label: "Long Legs", value: "Long Legs" }
];

const VO2_MAX_PROXY = [
    { label: "Winded easily", value: "Low" },
    { label: "Fine", value: "Average" },
    { label: "Could run up", value: "High" }
];

export default function OnboardingPage() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const { profile, updateProfile, completeOnboarding, setUserId } = useUserStore();
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    // Extended Stats Local State (Synced to profile later)
    const [extendedStats, setExtendedStats] = useState({
        bodyFat: "Average",
        strengthLevel: "Beginner",
        sleepQuality: "Average",
        stressLevel: "Moderate",
        biomechanics: "Average",
        vo2Max: "Average",
        experienceLevel: "Beginner",
        equipment: "Full Gym",
        daysPerWeek: 3,
        trainingTime: 60,
        dietPreference: "None",
        cuisinePreference: "Any",
        injuries: ""
    });

    const updateExtended = (key: string, value: any) => {
        setExtendedStats(prev => ({ ...prev, [key]: value }));
    };

    const totalSteps = 8;
    const progress = (step / totalSteps) * 100;

    const validateStep = (checkStep = step): string | null => {
        if (checkStep === 1) {
            if (!profile.name || profile.name.trim() === "") return "Please enter your name.";
            if (!password || password.length < 4) return "Password must be at least 4 characters.";
            const age = Number(profile.age);
            if (profile.age === '' || isNaN(age) || age < 5 || age > 120)
                return "Please enter a valid age between 5 and 120.";
        }
        if (checkStep === 2) {
            const weight = Number(profile.weight);
            const height = Number(profile.height);
            if (profile.weight === '' || isNaN(weight) || weight < 20 || weight > 300)
                return "Please enter a valid weight between 20 and 300 kg.";
            if (profile.height === '' || isNaN(height) || height < 50 || height > 300)
                return "Please enter a valid height between 50 and 300 cm.";
        }
        return null;
    };

    // Reactively disables the Next button if current step is incomplete
    const isCurrentStepValid = validateStep(step) === null;

    const handleNext = async () => {
        setError("");
        const validationError = validateStep();
        if (validationError) { setError(validationError); return; }
        if (step < totalSteps) {
            setStep(step + 1);
        } else {
            // Finish & Create User
            setIsLoading(true);
            try {
                // Prepare full data payload
                const userData = {
                    name: profile.name,
                    password: password,
                    age: Number(profile.age),
                    gender: profile.gender || "other",
                    height: Number(profile.height),
                    weight: Number(profile.weight),
                    activity_level: profile.activityLevel || "moderate",
                    personal_goal: profile.goal || "maintenance",

                    // Detailed Inputs
                    training_time: extendedStats.trainingTime,
                    deadline_weeks: 12, // Default
                    experience_level: extendedStats.experienceLevel,
                    available_equipment: extendedStats.equipment,
                    days_per_week: extendedStats.daysPerWeek,
                    preferred_workout_types: "Strength", // Could expand
                    difficulty_level: "Medium",
                    diet_preference: extendedStats.dietPreference,
                    food_allergies: "None",
                    disliked_foods: "None",
                    cuisine_preference: extendedStats.cuisinePreference,
                    medical_conditions: "None",
                    injuries: extendedStats.injuries || "None",

                    // New ML Inputs
                    body_fat: extendedStats.bodyFat,
                    sleep_quality: extendedStats.sleepQuality,
                    stress_level: extendedStats.stressLevel,
                    biomechanics: extendedStats.biomechanics,
                    strength_level: extendedStats.strengthLevel,
                    vo2_max: extendedStats.vo2Max
                };

                const result = await api.createUser(userData);
                setUserId(result.user_id);
                // Also update global store
                updateProfile({
                    ...userData,
                    injuries: [extendedStats.injuries],
                    // Map extended stats to store profile
                    activityLevel: "Moderate", // Default as it's not explicitly asked in new flow
                    bodyFat: extendedStats.bodyFat,
                    sleepQuality: extendedStats.sleepQuality,
                    stressLevel: extendedStats.stressLevel,
                    biomechanics: extendedStats.biomechanics,
                    strengthLevel: extendedStats.strengthLevel,
                    vo2Max: extendedStats.vo2Max,
                    equipment: extendedStats.equipment,
                    experienceLevel: extendedStats.experienceLevel,
                    daysPerWeek: extendedStats.daysPerWeek,
                    dietPreference: extendedStats.dietPreference
                });
                completeOnboarding();
                router.push("/dashboard");
            } catch (err: any) {
                console.error(err);
                setError(err.message || "Failed to create account.");
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleBack = () => {
        if (step > 1) setStep(step - 1);
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-transparent font-sans">
            {/* Background Gradients */}
            <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-ios-blue/20 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-ios-green/10 rounded-full blur-[120px]" />

            <main className="w-full max-w-2xl z-10 space-y-8">
                {/* Header */}
                <div className="text-center space-y-2">
                    <motion.h1
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70"
                    >
                        Build Your Profile
                    </motion.h1>
                    <p className="text-white/60">Step {step} of {totalSteps}</p>
                </div>

                {/* Progress Bar */}
                <div className="h-1 bg-white/10 rounded-full w-full overflow-hidden">
                    <motion.div
                        className="h-full bg-ios-blue"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.5 }}
                    />
                </div>

                <GlassCard className="p-8 min-h-[500px] flex flex-col">
                    <AnimatePresence mode="wait">

                        {/* Step 1: Basics */}
                        {step === 1 && (
                            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">The Basics</h2>
                                <div className="space-y-4">
                                    <input type="text" value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} className="w-full bg-white/10 border border-white/20 p-4 rounded-xl text-white placeholder-white/50 focus:bg-white/20 focus:border-ios-blue transition-all outline-none" placeholder="Your Name" />
                                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-white/10 border border-white/20 p-4 rounded-xl text-white placeholder-white/50 focus:bg-white/20 focus:border-ios-blue transition-all outline-none" placeholder="Password" />
                                    <div className="grid grid-cols-2 gap-4">
                                        <input type="number" value={profile.age || ""} min={5} max={120} onChange={(e) => updateProfile({ age: Number(e.target.value) })} className="w-full bg-white/10 border border-white/20 p-4 rounded-xl text-white placeholder-white/50 focus:bg-white/20 focus:border-ios-blue transition-all outline-none" placeholder="Age (5-120)" />
                                        <select value={profile.gender} onChange={(e) => updateProfile({ gender: e.target.value as any })} className="w-full bg-white/10 border border-white/20 p-4 rounded-xl text-white focus:bg-white/20 focus:border-ios-blue transition-all outline-none bg-zinc-900">
                                            <option value="male" className="bg-zinc-800 text-white">Male</option>
                                            <option value="female" className="bg-zinc-800 text-white">Female</option>
                                            <option value="other" className="bg-zinc-800 text-white">Other</option>
                                        </select>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 2: Body Stats */}
                        {step === 2 && (
                            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Body Measurements</h2>
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-sm text-white/60">Weight (kg)</label>
                                        <input type="number" value={profile.weight || ""} min={20} max={300} onChange={(e) => updateProfile({ weight: Number(e.target.value) })} className="w-full bg-white/10 border border-white/20 p-4 rounded-xl mt-2 text-white focus:bg-white/20 focus:border-ios-blue transition-all outline-none" placeholder="20 – 300" />
                                    </div>
                                    <div>
                                        <label className="text-sm text-white/60">Height (cm)</label>
                                        <input type="number" value={profile.height || ""} min={50} max={300} onChange={(e) => updateProfile({ height: Number(e.target.value) })} className="w-full bg-white/10 border border-white/20 p-4 rounded-xl mt-2 text-white focus:bg-white/20 focus:border-ios-blue transition-all outline-none" placeholder="50 – 300" />
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 3: Body Composition (New) */}
                        {step === 3 && (
                            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Body Composition Estimate</h2>
                                <p className="text-sm text-white/60">Select the option that best matches your current look.</p>
                                <div className="grid grid-cols-1 gap-3">
                                    {BODY_FAT_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            onClick={() => updateExtended('bodyFat', opt.value)}
                                            className={`p-4 rounded-xl border text-left transition-all ${extendedStats.bodyFat === opt.value ? "bg-ios-blue border-transparent" : "bg-white/5 border-white/10"}`}
                                        >
                                            <div className="font-semibold">{opt.value}</div>
                                            <div className="text-xs opacity-70">{opt.label}</div>
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {/* Step 4: Strength & Biometrics */}
                        {step === 4 && (
                            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Strength & Engine</h2>
                                <div className="space-y-6">
                                    <div>
                                        <label className="block mb-2 font-medium">Pushup Test (Max Reps)</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {STRENGTH_LEVELS.map(l => (
                                                <button key={l.value} onClick={() => updateExtended('strengthLevel', l.value)}
                                                    className={`p-3 rounded-lg text-sm border ${extendedStats.strengthLevel === l.value ? "bg-ios-blue border-transparent" : "bg-white/5 border-white/10"}`}>
                                                    {l.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Stairs Test (VO2 Proxy)</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {VO2_MAX_PROXY.map(l => (
                                                <button key={l.value} onClick={() => updateExtended('vo2Max', l.value)}
                                                    className={`p-3 rounded-lg text-sm border ${extendedStats.vo2Max === l.value ? "bg-ios-blue border-transparent" : "bg-white/5 border-white/10"}`}>
                                                    {l.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 5: Lifestyle */}
                        {step === 5 && (
                            <motion.div key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Recovery & Lifestyle</h2>
                                <div className="space-y-6">
                                    <div>
                                        <label className="block mb-2 font-medium">Avg Sleep per Night</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {SLEEP_QUALITY.map(l => (
                                                <button key={l.value} onClick={() => updateExtended('sleepQuality', l.value)}
                                                    className={`p-3 rounded-lg text-sm border ${extendedStats.sleepQuality === l.value ? "bg-ios-blue border-transparent" : "bg-white/5 border-white/10"}`}>
                                                    {l.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Daily Stress Level</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {STRESS_LEVELS.map(l => (
                                                <button key={l.value} onClick={() => updateExtended('stressLevel', l.value)}
                                                    className={`p-3 rounded-lg text-sm border ${extendedStats.stressLevel === l.value ? "bg-ios-blue border-transparent" : "bg-white/5 border-white/10"}`}>
                                                    {l.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 6: Goal & Diet */}
                        {step === 6 && (
                            <motion.div key="step6" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Goal & Nutrition</h2>
                                <div className="space-y-6">
                                    <div>
                                        <label className="block mb-2 font-medium">Primary Goal</label>
                                        <div className="flex flex-col gap-2">
                                            {[
                                                { id: 'weight-loss', label: 'Weight Loss' },
                                                { id: 'muscle-gain', label: 'Muscle Gain' },
                                                { id: 'endurance', label: 'Endurance' },
                                                { id: 'maintenance', label: 'Maintenance' }
                                            ].map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    onClick={() => updateProfile({ goal: opt.id as any })}
                                                    className={`p-4 rounded-xl border text-left transition-all ${profile.goal === opt.id
                                                        ? "bg-ios-blue border-transparent text-white"
                                                        : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                                                        }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Diet Type</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {['None', 'Vegan', 'Vegetarian', 'Keto', 'Paleo'].map((d) => (
                                                <button
                                                    key={d}
                                                    onClick={() => updateExtended('dietPreference', d)}
                                                    className={`p-3 rounded-xl border text-sm transition-all ${extendedStats.dietPreference === d
                                                        ? "bg-ios-blue border-transparent text-white"
                                                        : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                                                        }`}
                                                >
                                                    {d === 'None' ? 'No Preference' : d}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Cuisine Preference</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {['Any', 'Indian', 'Mediterranean', 'Mexican', 'Italian', 'Asian', 'American'].map((c) => (
                                                <button
                                                    key={c}
                                                    onClick={() => updateExtended('cuisinePreference', c)}
                                                    className={`p-3 rounded-xl border text-sm transition-all ${extendedStats.cuisinePreference === c
                                                        ? "bg-ios-blue border-transparent text-white"
                                                        : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                                                        }`}
                                                >
                                                    {c}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {step === 7 && (
                            <motion.div key="step7" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Training Logistics</h2>
                                <div className="space-y-6">
                                    <div>
                                        <label className="block mb-2 font-medium">Experience Level</label>
                                        <div className="flex gap-2">
                                            {['Beginner', 'Intermediate', 'Advanced'].map(l => (
                                                <button key={l} onClick={() => updateExtended('experienceLevel', l)} className={`flex-1 p-3 rounded-lg border text-sm ${extendedStats.experienceLevel === l ? "bg-ios-blue border-transparent" : "bg-white/10 border-white/20"}`}>{l}</button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Days Per Week: {extendedStats.daysPerWeek}</label>
                                        <input type="range" min="1" max="7" value={extendedStats.daysPerWeek} onChange={(e) => updateExtended('daysPerWeek', Number(e.target.value))} className="w-full accent-ios-blue" />
                                        <div className="flex justify-between text-xs text-white/40 px-1 mt-1"><span>1</span><span>7</span></div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Session Duration: {extendedStats.trainingTime} min</label>
                                        <input type="range" min="15" max="120" step="15" value={extendedStats.trainingTime} onChange={(e) => updateExtended('trainingTime', Number(e.target.value))} className="w-full accent-ios-blue" />
                                        <div className="flex justify-between text-xs text-white/40 px-1 mt-1"><span>15m</span><span>2h</span></div>
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">Equipment</label>
                                        <div className="flex flex-col gap-2">
                                            {[
                                                { id: 'Full Gym', label: 'Full Gym Access' },
                                                { id: 'Dumbbells Only', label: 'Dumbbells Only' },
                                                { id: 'Bodyweight', label: 'Bodyweight Only' },
                                                { id: 'Home Gym', label: 'Home Gym (Barbell/Rack)' }
                                            ].map((eq) => (
                                                <button
                                                    key={eq.id}
                                                    onClick={() => updateExtended('equipment', eq.id)}
                                                    className={`p-3 rounded-xl border text-left text-sm transition-all ${extendedStats.equipment === eq.id
                                                        ? "bg-ios-blue border-transparent text-white"
                                                        : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                                                        }`}
                                                >
                                                    {eq.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 8: Injuries */}
                        {step === 8 && (
                            <motion.div key="step8" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                                <h2 className="text-2xl font-bold">Final Safety Check</h2>
                                <p className="text-white/60">Do you have any injuries we should respect?</p>
                                <textarea
                                    value={extendedStats.injuries}
                                    onChange={(e) => updateExtended('injuries', e.target.value)}
                                    className="w-full h-32 bg-white/10 border border-white/20 p-4 rounded-xl text-white placeholder-white/50 focus:bg-white/20 focus:border-ios-blue transition-all outline-none"
                                    placeholder="e.g. Bad right knee, lower back pain..."
                                />
                            </motion.div>
                        )}

                    </AnimatePresence>

                    {/* Always show current validation state live for steps 1 & 2 */}
                    {(step === 1 || step === 2) && !isCurrentStepValid && (
                        <p className="text-amber-400 text-sm mt-4 text-center">{validateStep(step)}</p>
                    )}
                    {error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}

                    <div className="flex justify-between mt-8 pt-4 border-t border-white/10">
                        <GlassButton
                            variant="ghost"
                            onClick={handleBack}
                            disabled={step === 1 || isLoading}
                            className={step === 1 ? "opacity-0" : "opacity-100"}
                        >
                            <ChevronLeft size={20} /> Back
                        </GlassButton>

                        <GlassButton
                            onClick={handleNext}
                            disabled={isLoading || !isCurrentStepValid}
                            className={(!isCurrentStepValid && !isLoading) ? "opacity-50 cursor-not-allowed" : ""}
                        >
                            {isLoading ? "Creating..." : step === totalSteps ? "Finish" : "Next"}
                            {!isLoading && <ChevronRight size={20} />}
                        </GlassButton>
                    </div>
                </GlassCard>
            </main>
        </div>
    );
}

