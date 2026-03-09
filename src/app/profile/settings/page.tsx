"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { motion } from "framer-motion";
import {
    ChevronLeft, ChevronRight, Globe, Music, Volume2, Bot, Ruler,
    Trash2, Download, Info, Shield, Mail, Moon, Sun, Check, Search,
    Smartphone, Bell, Gauge
} from "lucide-react";

// Language options
const INDIAN_LANGUAGES = [
    { code: "hi", name: "हिंदी", english: "Hindi" },
    { code: "bn", name: "বাংলা", english: "Bengali" },
    { code: "te", name: "తెలుగు", english: "Telugu" },
    { code: "mr", name: "मराठी", english: "Marathi" },
    { code: "ta", name: "தமிழ்", english: "Tamil" },
    { code: "gu", name: "ગુજરાતી", english: "Gujarati" },
    { code: "kn", name: "ಕನ್ನಡ", english: "Kannada" },
    { code: "ml", name: "മലയാളം", english: "Malayalam" },
    { code: "or", name: "ଓଡ଼ିଆ", english: "Odia" },
    { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi" },
    { code: "as", name: "অসমীয়া", english: "Assamese" },
    { code: "mai", name: "मैथिली", english: "Maithili" },
    { code: "sa", name: "संस्कृतम्", english: "Sanskrit" },
    { code: "ur", name: "اردو", english: "Urdu" },
    { code: "kok", name: "कोंकणी", english: "Konkani" },
    { code: "ne", name: "नेपाली", english: "Nepali" },
    { code: "sd", name: "سنڌي", english: "Sindhi" },
    { code: "doi", name: "डोगरी", english: "Dogri" },
    { code: "mni", name: "মৈতৈলোন্", english: "Manipuri" },
    { code: "brx", name: "बड़ो", english: "Bodo" },
    { code: "sat", name: "ᱥᱟᱱᱛᱟᱲᱤ", english: "Santali" },
    { code: "ks", name: "کٲشُر", english: "Kashmiri" }
];

const WORLD_LANGUAGES = [
    { code: "en", name: "English", english: "English" },
    { code: "es", name: "Español", english: "Spanish" },
    { code: "fr", name: "Français", english: "French" },
    { code: "de", name: "Deutsch", english: "German" },
    { code: "pt", name: "Português", english: "Portuguese" },
    { code: "ru", name: "Русский", english: "Russian" },
    { code: "ja", name: "日本語", english: "Japanese" },
    { code: "ko", name: "한국어", english: "Korean" },
    { code: "zh-CN", name: "简体中文", english: "Chinese (Simplified)" },
    { code: "zh-TW", name: "繁體中文", english: "Chinese (Traditional)" },
    { code: "ar", name: "العربية", english: "Arabic" },
    { code: "it", name: "Italiano", english: "Italian" }
];

const MUSIC_GENRES = ["Pop", "Hip Hop", "EDM", "Rock", "Classical", "Lo-fi", "Motivational"];

export default function SettingsPage() {
    const router = useRouter();

    // Settings state (persisted to localStorage)
    const [settings, setSettings] = useState({
        language: "en",
        voiceFeedback: true,
        repSensitivity: 50,
        musicEnabled: false,
        musicGenre: "EDM",
        musicVolume: 70,
        weightUnit: "kg",
        heightUnit: "cm",
        notifications: true
    });

    const [showLanguageModal, setShowLanguageModal] = useState(false);
    const [languageSearch, setLanguageSearch] = useState("");

    // Load settings from localStorage
    useEffect(() => {
        const saved = localStorage.getItem("app-settings");
        if (saved) {
            setSettings(JSON.parse(saved));
        }
    }, []);

    // Save settings
    const updateSetting = (key: string, value: any) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        localStorage.setItem("app-settings", JSON.stringify(newSettings));
    };

    // Get current language name
    const getCurrentLanguageName = () => {
        const all = [...WORLD_LANGUAGES, ...INDIAN_LANGUAGES];
        const lang = all.find(l => l.code === settings.language);
        return lang ? lang.english : "English";
    };

    // Filter languages
    const filteredLanguages = (langs: typeof WORLD_LANGUAGES) => {
        if (!languageSearch) return langs;
        return langs.filter(l =>
            l.name.toLowerCase().includes(languageSearch.toLowerCase()) ||
            l.english.toLowerCase().includes(languageSearch.toLowerCase())
        );
    };

    // Setting row component
    const SettingRow = ({ icon: Icon, label, value, onClick, showChevron = true }: {
        icon: any, label: string, value?: string, onClick?: () => void, showChevron?: boolean
    }) => (
        <button
            onClick={onClick}
            className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition rounded-xl"
        >
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center">
                    <Icon size={18} className="text-white/60" />
                </div>
                <span className="text-sm">{label}</span>
            </div>
            <div className="flex items-center gap-2">
                {value && <span className="text-sm text-white/50">{value}</span>}
                {showChevron && <ChevronRight size={18} className="text-white/30" />}
            </div>
        </button>
    );

    // Toggle component
    const Toggle = ({ enabled, onChange }: { enabled: boolean, onChange: (v: boolean) => void }) => (
        <button
            onClick={() => onChange(!enabled)}
            className={`w-12 h-7 rounded-full transition-all ${enabled ? 'bg-ios-green' : 'bg-white/20'}`}
        >
            <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-all ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
    );

    // Slider component
    const Slider = ({ value, onChange, min = 0, max = 100 }: { value: number, onChange: (v: number) => void, min?: number, max?: number }) => (
        <div className="flex items-center gap-3 w-full">
            <input
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="flex-1 h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-ios-blue"
            />
            <span className="text-sm text-white/50 w-10 text-right">{value}%</span>
        </div>
    );

    return (
        <div className="min-h-screen bg-transparent text-white pb-32">
            {/* Header */}
            <div className="sticky top-0 z-20 bg-black/50 backdrop-blur-xl border-b border-white/10">
                <div className="flex items-center gap-4 p-4">
                    <button onClick={() => router.back()} className="p-2 -ml-2 rounded-full hover:bg-white/10 transition">
                        <ChevronLeft size={24} />
                    </button>
                    <h1 className="text-xl font-bold">Settings</h1>
                </div>
            </div>

            <div className="p-6 space-y-6">
                {/* AI Coach Section */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3 px-2">AI Coach</h3>
                    <GlassCard className="p-2">
                        <div className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-ios-blue/20 flex items-center justify-center">
                                    <Bot size={18} className="text-ios-blue" />
                                </div>
                                <div>
                                    <p className="text-sm">Voice Feedback</p>
                                    <p className="text-xs text-white/40">Audio cues during workout</p>
                                </div>
                            </div>
                            <Toggle enabled={settings.voiceFeedback} onChange={(v) => updateSetting("voiceFeedback", v)} />
                        </div>
                        <div className="p-4 border-t border-white/5">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center">
                                    <Gauge size={18} className="text-white/60" />
                                </div>
                                <span className="text-sm">Rep Sensitivity</span>
                            </div>
                            <Slider value={settings.repSensitivity} onChange={(v) => updateSetting("repSensitivity", v)} />
                        </div>
                    </GlassCard>
                </div>

                {/* Language Section */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3 px-2">Language</h3>
                    <GlassCard className="p-2">
                        <SettingRow
                            icon={Globe}
                            label="App Language"
                            value={getCurrentLanguageName()}
                            onClick={() => setShowLanguageModal(true)}
                        />
                    </GlassCard>
                </div>

                {/* Music Section */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3 px-2">Workout Music</h3>
                    <GlassCard className="p-2">
                        <div className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-ios-purple/20 flex items-center justify-center">
                                    <Music size={18} className="text-ios-purple" />
                                </div>
                                <div>
                                    <p className="text-sm">Enable Music</p>
                                    <p className="text-xs text-white/40">Play during workouts</p>
                                </div>
                            </div>
                            <Toggle enabled={settings.musicEnabled} onChange={(v) => updateSetting("musicEnabled", v)} />
                        </div>

                        {settings.musicEnabled && (
                            <>
                                <div className="p-4 border-t border-white/5">
                                    <p className="text-xs text-white/40 mb-3">Genre</p>
                                    <div className="flex flex-wrap gap-2">
                                        {MUSIC_GENRES.map(genre => (
                                            <button
                                                key={genre}
                                                onClick={() => updateSetting("musicGenre", genre)}
                                                className={`px-4 py-2 rounded-full text-xs transition ${settings.musicGenre === genre
                                                    ? "bg-ios-purple text-white"
                                                    : "bg-white/5 text-white/60 hover:bg-white/10"
                                                    }`}
                                            >
                                                {genre}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="p-4 border-t border-white/5">
                                    <div className="flex items-center gap-3 mb-3">
                                        <Volume2 size={16} className="text-white/50" />
                                        <span className="text-sm">Volume</span>
                                    </div>
                                    <Slider value={settings.musicVolume} onChange={(v) => updateSetting("musicVolume", v)} />
                                </div>
                            </>
                        )}
                    </GlassCard>
                </div>

                {/* Units Section */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3 px-2">Units</h3>
                    <GlassCard className="p-2">
                        <div className="p-4">
                            <p className="text-xs text-white/40 mb-3">Weight</p>
                            <div className="flex gap-2">
                                {["kg", "lbs"].map(unit => (
                                    <button
                                        key={unit}
                                        onClick={() => updateSetting("weightUnit", unit)}
                                        className={`flex-1 py-3 rounded-xl text-sm font-medium transition ${settings.weightUnit === unit
                                            ? "bg-ios-blue text-white"
                                            : "bg-white/5 text-white/60"
                                            }`}
                                    >
                                        {unit.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="p-4 border-t border-white/5">
                            <p className="text-xs text-white/40 mb-3">Height</p>
                            <div className="flex gap-2">
                                {["cm", "ft-in"].map(unit => (
                                    <button
                                        key={unit}
                                        onClick={() => updateSetting("heightUnit", unit)}
                                        className={`flex-1 py-3 rounded-xl text-sm font-medium transition ${settings.heightUnit === unit
                                            ? "bg-ios-blue text-white"
                                            : "bg-white/5 text-white/60"
                                            }`}
                                    >
                                        {unit.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </GlassCard>
                </div>

                {/* Data & Privacy */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3 px-2">Data & Privacy</h3>
                    <GlassCard className="p-2">
                        <SettingRow icon={Download} label="Export My Data" onClick={() => alert("Export feature coming soon!")} />
                        <SettingRow
                            icon={Trash2}
                            label="Clear Workout History"
                            onClick={() => {
                                if (confirm("Clear all workout history?")) {
                                    localStorage.removeItem("completedExercises");
                                    alert("History cleared!");
                                }
                            }}
                        />
                    </GlassCard>
                </div>

                {/* About */}
                <div>
                    <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium mb-3 px-2">About</h3>
                    <GlassCard className="p-2">
                        <SettingRow icon={Info} label="App Version" value="1.0.0" showChevron={false} />
                        <SettingRow icon={Shield} label="Privacy Policy" onClick={() => { }} />
                        <SettingRow icon={Info} label="Terms of Service" onClick={() => { }} />
                        <SettingRow icon={Mail} label="Contact Support" onClick={() => window.open("mailto:support@fitai.app")} />
                    </GlassCard>
                </div>
            </div>

            {/* Language Selection Modal */}
            {showLanguageModal && (
                <div className="fixed inset-0 z-50 flex items-end justify-center">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => setShowLanguageModal(false)}
                        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        className="relative w-full max-w-lg bg-[#0f0f1a] rounded-t-3xl max-h-[85vh] overflow-hidden"
                    >
                        <div className="sticky top-0 z-10 bg-[#0f0f1a] border-b border-white/10 p-4">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-xl font-bold">Select Language</h2>
                                <button onClick={() => setShowLanguageModal(false)} className="p-2 rounded-full bg-white/10">
                                    <ChevronLeft size={20} />
                                </button>
                            </div>
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                                <input
                                    type="text"
                                    placeholder="Search languages..."
                                    value={languageSearch}
                                    onChange={(e) => setLanguageSearch(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm"
                                />
                            </div>
                        </div>

                        <div className="overflow-y-auto max-h-[60vh] p-4">
                            {/* World Languages */}
                            <p className="text-xs text-white/40 uppercase tracking-wider mb-2">World Languages</p>
                            <div className="space-y-1 mb-6">
                                {filteredLanguages(WORLD_LANGUAGES).map(lang => (
                                    <button
                                        key={lang.code}
                                        onClick={() => {
                                            updateSetting("language", lang.code);
                                            setShowLanguageModal(false);
                                            setTimeout(() => window.location.reload(), 100);
                                        }}
                                        className={`w-full flex items-center justify-between p-3 rounded-xl transition ${settings.language === lang.code ? "bg-ios-blue" : "hover:bg-white/5"
                                            }`}
                                    >
                                        <div>
                                            <p className="text-sm font-medium">{lang.name}</p>
                                            <p className="text-xs text-white/50">{lang.english}</p>
                                        </div>
                                        {settings.language === lang.code && <Check size={18} />}
                                    </button>
                                ))}
                            </div>

                            {/* Indian Languages */}
                            <p className="text-xs text-white/40 uppercase tracking-wider mb-2">Indian Languages</p>
                            <div className="space-y-1">
                                {filteredLanguages(INDIAN_LANGUAGES).map(lang => (
                                    <button
                                        key={lang.code}
                                        onClick={() => {
                                            updateSetting("language", lang.code);
                                            setShowLanguageModal(false);
                                            setTimeout(() => window.location.reload(), 100);
                                        }}
                                        className={`w-full flex items-center justify-between p-3 rounded-xl transition ${settings.language === lang.code ? "bg-ios-blue" : "hover:bg-white/5"
                                            }`}
                                    >
                                        <div>
                                            <p className="text-sm font-medium">{lang.name}</p>
                                            <p className="text-xs text-white/50">{lang.english}</p>
                                        </div>
                                        {settings.language === lang.code && <Check size={18} />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}

            <NavigationBar />
        </div>
    );
}
