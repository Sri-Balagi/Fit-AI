"use client";

import { useState } from "react";
import { useUserStore } from "@/lib/store";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { useTranslation } from "@/lib/i18n";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/services/api";
import Link from "next/link";
import {
    User, Target, Scale, Ruler, Brain, Heart, Moon, Zap,
    Utensils, Dumbbell, AlertTriangle, Settings, LogOut, ChevronRight,
    X, Check, Minus, Plus, Edit3
} from "lucide-react";

// Field options
const GOALS = ["weight-loss", "muscle-gain", "endurance", "maintenance"];
const GENDERS = ["male", "female", "other"];
const BODY_FAT = ["Very Low", "Low", "Average", "High", "Very High"];
const BIOMECHANICS = ["Poor", "Average", "Good", "Excellent"];
const STRENGTH = ["Beginner", "Intermediate", "Advanced", "Elite"];
const VO2_MAX = ["Low", "Average", "Good", "Excellent"];
const EXPERIENCE = ["Beginner", "Intermediate", "Advanced"];
const SLEEP = ["Poor", "Average", "Good", "Excellent"];
const STRESS = ["Low", "Moderate", "High", "Very High"];
const DIET = ["None", "Vegetarian", "Vegan", "Keto", "Paleo", "Mediterranean"];
const EQUIPMENT = ["Bodyweight", "Dumbbells", "Full Gym", "Home Gym", "Resistance Bands"];
const INJURIES = ["None", "Back", "Knee", "Shoulder", "Hip", "Ankle", "Wrist", "Neck"];

export default function ProfilePage() {
    const { profile, updateProfile, resetProfile, userId } = useUserStore();
    const { t } = useTranslation();
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [activeTab, setActiveTab] = useState(0);
    const [isSaving, setIsSaving] = useState(false);

    // Local edit state
    const [editData, setEditData] = useState({ ...profile });

    const openEdit = () => {
        setEditData({ ...profile });
        setIsEditOpen(true);
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            // Update local store
            updateProfile(editData);

            // Sync to backend
            if (userId) {
                await api.updateUserProfile(userId, {
                    name: editData.name,
                    age: Number(editData.age) || 0,
                    gender: editData.gender,
                    weight_kg: Number(editData.weight) || 0,
                    height_cm: Number(editData.height) || 0,
                    goal: editData.goal,
                    diet_preference: editData.dietPreference,
                    injuries: editData.injuries?.filter(i => i && i !== "None") || [],
                    body_fat: editData.bodyFat,
                    sleep_quality: editData.sleepQuality,
                    stress_level: editData.stressLevel,
                    biomechanics: editData.biomechanics,
                    strength_level: editData.strengthLevel,
                    vo2_max: editData.vo2Max,
                    equipment: editData.equipment,
                    experience_level: editData.experienceLevel
                });
            }
            setIsEditOpen(false);
        } catch (e) {
            console.error("Failed to save profile", e);
        } finally {
            setIsSaving(false);
        }
    };

    // Tab configuration
    const tabs = [
        { label: "Basic", icon: User },
        { label: "Fitness", icon: Dumbbell },
        { label: "Lifestyle", icon: Moon },
        { label: "Health", icon: Heart }
    ];

    // Stat item helper
    const StatItem = ({ icon: Icon, label, value, color = "text-white" }: {
        icon: any, label: string, value: string | number, color?: string
    }) => (
        <div className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                    <Icon size={16} className="text-white/60" />
                </div>
                <span className="text-white/60 text-sm">{label}</span>
            </div>
            <span className={`font-medium ${color}`}>{value || "—"}</span>
        </div>
    );

    // Quick stat card
    const QuickStat = ({ value, unit, label, icon: Icon, gradient }: {
        value: string | number, unit: string, label: string, icon: any, gradient: string
    }) => (
        <div className="relative overflow-hidden rounded-2xl p-4 bg-white/5 border border-white/10">
            <div className={`absolute top-0 right-0 w-20 h-20 rounded-full blur-2xl opacity-30 ${gradient}`} />
            <Icon size={20} className="text-white/40 mb-2" />
            <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold">{value || "—"}</span>
                <span className="text-sm text-white/50">{unit}</span>
            </div>
            <p className="text-xs text-white/40 mt-1">{label}</p>
        </div>
    );

    // Select field component
    const SelectField = ({ label, value, options, onChange }: {
        label: string, value: string, options: string[], onChange: (v: string) => void
    }) => (
        <div className="mb-4">
            <label className="text-xs text-white/50 uppercase tracking-wider block mb-2">{label}</label>
            <div className="flex flex-wrap gap-2">
                {options.map(opt => (
                    <button
                        key={opt}
                        onClick={() => onChange(opt)}
                        className={`px-4 py-2 rounded-full text-sm transition-all ${value === opt
                            ? "bg-ios-blue text-white"
                            : "bg-white/5 text-white/60 hover:bg-white/10"
                            }`}
                    >
                        {opt.replace("-", " ")}
                    </button>
                ))}
            </div>
        </div>
    );

    // Number field with +/- buttons
    const NumberField = ({ label, value, onChange, unit, min = 0, max = 500, step = 1 }: {
        label: string, value: number | string, onChange: (v: number) => void, unit: string, min?: number, max?: number, step?: number
    }) => (
        <div className="mb-4">
            <label className="text-xs text-white/50 uppercase tracking-wider block mb-2">{label}</label>
            <div className="flex items-center gap-4">
                <button
                    onClick={() => onChange(Math.max(min, (Number(value) || 0) - step))}
                    className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
                >
                    <Minus size={20} />
                </button>
                <div className="flex-1 text-center">
                    <span className="text-3xl font-bold">{value || 0}</span>
                    <span className="text-white/50 ml-2">{unit}</span>
                </div>
                <button
                    onClick={() => onChange(Math.min(max, (Number(value) || 0) + step))}
                    className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
                >
                    <Plus size={20} />
                </button>
            </div>
        </div>
    );

    // Multi-select for injuries
    const MultiSelect = ({ label, values, options, onChange }: {
        label: string, values: string[], options: string[], onChange: (v: string[]) => void
    }) => (
        <div className="mb-4">
            <label className="text-xs text-white/50 uppercase tracking-wider block mb-2">{label}</label>
            <div className="flex flex-wrap gap-2">
                {options.map(opt => {
                    const isSelected = values?.includes(opt);
                    return (
                        <button
                            key={opt}
                            onClick={() => {
                                if (opt === "None") {
                                    onChange(["None"]);
                                } else {
                                    const filtered = values?.filter(v => v !== "None") || [];
                                    onChange(isSelected ? filtered.filter(v => v !== opt) : [...filtered, opt]);
                                }
                            }}
                            className={`px-4 py-2 rounded-full text-sm transition-all ${isSelected
                                ? opt === "None" ? "bg-ios-green text-white" : "bg-ios-red text-white"
                                : "bg-white/5 text-white/60 hover:bg-white/10"
                                }`}
                        >
                            {opt}
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-transparent text-white pb-32">
            {/* Header */}
            <div className="relative pt-12 pb-24 px-6">
                <div className="absolute inset-0 bg-gradient-to-b from-ios-blue/20 to-transparent" />

                {/* Settings Icon */}
                <div className="relative flex justify-end mb-4">
                    <Link href="/profile/settings" className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition">
                        <Settings size={20} />
                    </Link>
                </div>

                {/* Avatar & Name */}
                <div className="relative flex flex-col items-center text-center">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-ios-blue to-ios-purple flex items-center justify-center text-4xl font-bold shadow-lg shadow-ios-blue/30 mb-4">
                        {profile.name?.[0]?.toUpperCase() || "U"}
                    </div>
                    <h1 className="text-2xl font-bold">{profile.name || "User"}</h1>
                    <div className="flex items-center gap-2 mt-2">
                        <Target size={14} className="text-ios-green" />
                        <span className="text-white/60 text-sm capitalize">{profile.goal?.replace("-", " ") || "Not set"}</span>
                    </div>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="px-6 -mt-12">
                <div className="grid grid-cols-2 gap-3">
                    <QuickStat value={profile.weight} unit="kg" label="Weight" icon={Scale} gradient="bg-ios-blue" />
                    <QuickStat value={profile.height} unit="cm" label="Height" icon={Ruler} gradient="bg-ios-green" />
                </div>
            </div>

            {/* Content Cards */}
            <div className="px-6 mt-6 space-y-4">
                <GlassCard className="p-4">
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3">Body Composition</h3>
                    <StatItem icon={Scale} label="Body Fat" value={profile.bodyFat || "Not set"} />
                    <StatItem icon={User} label="Biomechanics" value={profile.biomechanics || "Average"} />
                </GlassCard>

                <GlassCard className="p-4">
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3">Fitness Level</h3>
                    <StatItem icon={Dumbbell} label="Strength" value={profile.strengthLevel || "Intermediate"} color={profile.strengthLevel === "Advanced" ? "text-ios-green" : "text-white"} />
                    <StatItem icon={Heart} label="VO2 Max" value={profile.vo2Max || "Average"} />
                    <StatItem icon={Zap} label="Experience" value={profile.experienceLevel || "Intermediate"} />
                </GlassCard>

                <GlassCard className="p-4">
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3">Lifestyle & Preferences</h3>
                    <StatItem icon={Moon} label="Sleep Quality" value={profile.sleepQuality || "Average"} color={profile.sleepQuality === "Poor" ? "text-ios-red" : profile.sleepQuality === "Good" ? "text-ios-green" : "text-white"} />
                    <StatItem icon={Brain} label="Stress Level" value={profile.stressLevel || "Moderate"} color={profile.stressLevel === "High" ? "text-ios-red" : "text-white"} />
                    <StatItem icon={Utensils} label="Diet Preference" value={profile.dietPreference || "None"} />
                    <StatItem icon={Dumbbell} label="Equipment Access" value={profile.equipment || "Bodyweight"} />
                </GlassCard>

                {/* Injuries */}
                {profile.injuries && profile.injuries.length > 0 && profile.injuries[0] !== "" && profile.injuries[0] !== "None" && (
                    <GlassCard className="p-4 border-ios-red/30 bg-ios-red/5">
                        <div className="flex items-center gap-2 mb-3">
                            <AlertTriangle size={16} className="text-ios-red" />
                            <h3 className="text-xs text-ios-red uppercase tracking-wider font-medium">Injuries & Limitations</h3>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {profile.injuries.filter(i => i && i !== "None").map((injury, i) => (
                                <span key={i} className="px-3 py-1.5 rounded-full bg-ios-red/20 text-ios-red text-xs font-medium">{injury}</span>
                            ))}
                        </div>
                    </GlassCard>
                )}

                {/* Actions */}
                <div className="pt-4 space-y-3">
                    <button onClick={openEdit} className="w-full flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition group">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-ios-blue/20 flex items-center justify-center">
                                <Edit3 size={18} className="text-ios-blue" />
                            </div>
                            <div className="text-left">
                                <p className="font-medium">Edit Profile</p>
                                <p className="text-xs text-white/40">Update your information</p>
                            </div>
                        </div>
                        <ChevronRight size={20} className="text-white/30 group-hover:text-white/60 transition" />
                    </button>

                    <button
                        onClick={() => {
                            if (confirm("Are you sure you want to reset your profile?")) {
                                resetProfile();
                                window.location.href = "/";
                            }
                        }}
                        className="w-full flex items-center justify-between p-4 rounded-2xl bg-ios-red/5 border border-ios-red/20 hover:bg-ios-red/10 transition group"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-ios-red/20 flex items-center justify-center">
                                <LogOut size={18} className="text-ios-red" />
                            </div>
                            <div className="text-left">
                                <p className="font-medium text-ios-red">Reset Profile</p>
                                <p className="text-xs text-white/40">Start fresh with onboarding</p>
                            </div>
                        </div>
                        <ChevronRight size={20} className="text-ios-red/30 group-hover:text-ios-red/60 transition" />
                    </button>
                </div>
            </div>

            {/* Edit Profile Modal */}
            <AnimatePresence>
                {isEditOpen && (
                    <div className="fixed inset-0 z-50 flex items-end justify-center">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsEditOpen(false)}
                            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="relative w-full max-w-lg bg-[#0f0f1a] rounded-t-3xl max-h-[90vh] overflow-hidden"
                        >
                            {/* Modal Header */}
                            <div className="sticky top-0 z-10 bg-[#0f0f1a] border-b border-white/10 p-4 flex items-center justify-between">
                                <h2 className="text-xl font-bold">Edit Profile</h2>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={handleSave}
                                        disabled={isSaving}
                                        className="px-4 py-2 bg-ios-blue rounded-full text-sm font-medium flex items-center gap-2"
                                    >
                                        {isSaving ? (
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <Check size={16} />
                                        )}
                                        Save
                                    </button>
                                    <button onClick={() => setIsEditOpen(false)} className="p-2 rounded-full bg-white/10">
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Tabs */}
                            <div className="flex border-b border-white/10 px-4">
                                {tabs.map((tab, i) => (
                                    <button
                                        key={tab.label}
                                        onClick={() => setActiveTab(i)}
                                        className={`flex-1 py-3 text-sm font-medium transition-all border-b-2 ${activeTab === i
                                            ? "text-ios-blue border-ios-blue"
                                            : "text-white/50 border-transparent hover:text-white/70"
                                            }`}
                                    >
                                        <tab.icon size={16} className="mx-auto mb-1" />
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* Tab Content */}
                            <div className="p-6 overflow-y-auto max-h-[60vh]">
                                {activeTab === 0 && (
                                    <div>
                                        <div className="mb-4">
                                            <label className="text-xs text-white/50 uppercase tracking-wider block mb-2">Name</label>
                                            <input
                                                type="text"
                                                value={editData.name || ""}
                                                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white"
                                                placeholder="Your name"
                                            />
                                        </div>
                                        <NumberField label="Age" value={editData.age} onChange={(v) => setEditData({ ...editData, age: v })} unit="years" min={10} max={100} />
                                        <SelectField label="Gender" value={editData.gender} options={GENDERS} onChange={(v) => setEditData({ ...editData, gender: v as any })} />
                                        <NumberField label="Weight" value={editData.weight} onChange={(v) => setEditData({ ...editData, weight: v })} unit="kg" min={30} max={200} />
                                        <NumberField label="Height" value={editData.height} onChange={(v) => setEditData({ ...editData, height: v })} unit="cm" min={100} max={250} />
                                        <SelectField label="Goal" value={editData.goal} options={GOALS} onChange={(v) => setEditData({ ...editData, goal: v as any })} />
                                    </div>
                                )}

                                {activeTab === 1 && (
                                    <div>
                                        <SelectField label="Body Fat Level" value={editData.bodyFat || ""} options={BODY_FAT} onChange={(v) => setEditData({ ...editData, bodyFat: v })} />
                                        <SelectField label="Biomechanics" value={editData.biomechanics || ""} options={BIOMECHANICS} onChange={(v) => setEditData({ ...editData, biomechanics: v })} />
                                        <SelectField label="Strength Level" value={editData.strengthLevel || ""} options={STRENGTH} onChange={(v) => setEditData({ ...editData, strengthLevel: v })} />
                                        <SelectField label="VO2 Max" value={editData.vo2Max || ""} options={VO2_MAX} onChange={(v) => setEditData({ ...editData, vo2Max: v })} />
                                        <SelectField label="Experience" value={editData.experienceLevel || ""} options={EXPERIENCE} onChange={(v) => setEditData({ ...editData, experienceLevel: v })} />
                                    </div>
                                )}

                                {activeTab === 2 && (
                                    <div>
                                        <SelectField label="Sleep Quality" value={editData.sleepQuality || ""} options={SLEEP} onChange={(v) => setEditData({ ...editData, sleepQuality: v })} />
                                        <SelectField label="Stress Level" value={editData.stressLevel || ""} options={STRESS} onChange={(v) => setEditData({ ...editData, stressLevel: v })} />
                                        <SelectField label="Diet Preference" value={editData.dietPreference || ""} options={DIET} onChange={(v) => setEditData({ ...editData, dietPreference: v })} />
                                        <SelectField label="Equipment Access" value={editData.equipment || ""} options={EQUIPMENT} onChange={(v) => setEditData({ ...editData, equipment: v })} />
                                    </div>
                                )}

                                {activeTab === 3 && (
                                    <div>
                                        <MultiSelect
                                            label="Injuries & Limitations"
                                            values={editData.injuries || []}
                                            options={INJURIES}
                                            onChange={(v) => setEditData({ ...editData, injuries: v })}
                                        />
                                        <p className="text-xs text-white/40 mt-4">
                                            Select any injuries or limitations. Workouts will be automatically adjusted to avoid strain on these areas.
                                        </p>
                                    </div>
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
