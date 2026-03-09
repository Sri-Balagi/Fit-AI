"use client";

import { useState, useEffect } from "react";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { Plus, ChevronRight, Apple, Flame, Beef, Wheat, Droplets, X, RefreshCw, Utensils } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUserStore } from "@/lib/store";
import { api } from "@/services/api";

export default function DietPage() {
    const { userId, profile } = useUserStore();
    const [meals, setMeals] = useState<any[]>([]);
    const [macros, setMacros] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
    const [selectedMeal, setSelectedMeal] = useState<any>(null);
    const [substitutes, setSubstitutes] = useState<any[]>([]);
    const [isThinking, setIsThinking] = useState(false);

    const handleFindSubstitutes = async () => {
        if (!selectedMeal) return;
        setIsThinking(true);
        try {
            const result = await api.getDietSubstitutes(userId || 1, selectedMeal.title, selectedMeal.type, selectedMeal.cals);
            setSubstitutes(result.substitutes || []);
        } catch (e) {
            console.error("Failed to find substitutes", e);
        } finally {
            setIsThinking(false);
        }
    };

    const handleSwap = async (sub: any) => {
        if (!selectedMeal) return;
        try {
            const cleanCalories = parseInt(String(sub.calories).replace(/\D/g, '')) || 0;
            const cleanProteinVal = parseInt(String(sub.protein).replace(/\D/g, '')) || 0;
            const cleanIngredients = Array.isArray(sub.ingredients) ? sub.ingredients.join(", ") : String(sub.ingredients);

            const newMeal = {
                ...selectedMeal,
                title: sub.name,
                cals: cleanCalories,
                protein: cleanProteinVal,
                ingredients: cleanIngredients.split(", "),
                benefits: sub.description || "Swapped via AI"
            };

            const swapData = {
                name: sub.name,
                calories: cleanCalories,
                protein: String(cleanProteinVal),
                ingredients: cleanIngredients
            };

            await api.swapMeal(userId || 1, 1, selectedMeal.type, selectedMeal.title, swapData);
            setMeals(prev => prev.map(m => m === selectedMeal ? newMeal : m));
            setSelectedMeal(null);
            setSubstitutes([]);
        } catch (e) {
            console.error("Swap failed", e);
        }
    };

    const closeModal = () => {
        setSelectedMeal(null);
        setSubstitutes([]);
        setIsThinking(false);
    }

    useEffect(() => {
        const fetchData = async () => {
            try {
                const plan = await api.getDietPlan(userId || 1);
                if (Array.isArray(plan)) {
                    const day1 = plan.filter((p: any) => p.day_number === 1);

                    const uiMeals = day1.map((p: any) => ({
                        type: p.meal_type,
                        title: p.meal_description,
                        cals: p.calories,
                        protein: p.protein_g,
                        carbs: p.carbs_g,
                        fat: p.fats_g,
                        ingredients: p.ingredients,
                        benefits: p.benefits,
                        time: getMealTime(p.meal_type)
                    }));
                    setMeals(uiMeals);

                    const calories = day1.reduce((sum: number, item: any) => sum + (item.calories || 0), 0);
                    const protein = day1.reduce((sum: number, item: any) => sum + (item.protein_g || 0), 0);
                    const carbs = day1.reduce((sum: number, item: any) => sum + (item.carbs_g || 0), 0);
                    const fats = day1.reduce((sum: number, item: any) => sum + (item.fats_g || 0), 0);

                    const estCarbs = Math.round((calories - (protein * 4) - (fats * 9)) / 4);

                    setMacros({
                        calories,
                        protein,
                        carbs: carbs || estCarbs,
                        fat: fats
                    });
                }
            } catch (e) {
                console.error(e);
            }
        };
        fetchData();
    }, [userId]);

    const getMealEmoji = (type: string) => {
        switch (type?.toLowerCase()) {
            case 'breakfast': return '🍳';
            case 'lunch': return '🥗';
            case 'dinner': return '🍽️';
            case 'snack': return '🍎';
            default: return '🍴';
        }
    };

    const getMealTime = (type: string) => {
        switch (type?.toLowerCase()) {
            case 'breakfast': return '8:00 AM';
            case 'lunch': return '1:00 PM';
            case 'dinner': return '7:00 PM';
            case 'snack': return '4:00 PM';
            default: return '';
        }
    };

    const MacroRing = ({ value, max, color, label, icon: Icon }: { value: number, max: number, color: string, label: string, icon: any }) => {
        const progress = Math.min((value / max) * 100, 100);
        return (
            <div className="flex flex-col items-center">
                <div className="relative w-16 h-16">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="32" cy="32" r="28" stroke="rgba(255,255,255,0.1)" strokeWidth="6" fill="none" />
                        <circle
                            cx="32" cy="32" r="28"
                            stroke={color}
                            strokeWidth="6"
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 28}
                            strokeDashoffset={2 * Math.PI * 28 * (1 - progress / 100)}
                            className="transition-all duration-500"
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Icon size={18} className="text-white/60" />
                    </div>
                </div>
                <p className="text-sm font-bold mt-2">{value}g</p>
                <p className="text-[10px] text-white/50 uppercase">{label}</p>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-transparent text-white pb-32">
            {/* Header */}
            <div className="pt-12 pb-6 px-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-white/50 text-sm">Your personalized</p>
                        <h1 className="text-3xl font-bold">Nutrition Plan</h1>
                    </div>
                    <button className="w-12 h-12 rounded-full bg-ios-green/20 flex items-center justify-center">
                        <Plus size={24} className="text-ios-green" />
                    </button>
                </div>
            </div>

            <div className="px-6 space-y-6">
                {/* Daily Summary Card */}
                <GlassCard className="p-5 relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-ios-green/20 rounded-full blur-3xl" />

                    <div className="flex items-start justify-between mb-6">
                        <div>
                            <p className="text-sm text-white/50">Daily Target</p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-4xl font-bold">{macros.calories}</span>
                                <span className="text-lg text-white/40">kcal</span>
                            </div>
                        </div>
                        <div className="w-14 h-14 rounded-2xl bg-ios-green/20 flex items-center justify-center">
                            <Flame size={28} className="text-ios-green" />
                        </div>
                    </div>

                    {/* Macro Rings */}
                    <div className="flex justify-around">
                        <MacroRing value={macros.protein} max={150} color="#60A5FA" label="Protein" icon={Beef} />
                        <MacroRing value={macros.carbs} max={250} color="#FB923C" label="Carbs" icon={Wheat} />
                        <MacroRing value={macros.fat} max={80} color="#A78BFA" label="Fats" icon={Droplets} />
                    </div>
                </GlassCard>

                {/* Meal Plan */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs text-white/40 uppercase tracking-wider font-medium">Today's Meals</h3>
                        <span className="text-xs text-ios-blue">{meals.length} meals</span>
                    </div>

                    <div className="space-y-3">
                        {meals.length === 0 ? (
                            <div className="text-center py-16">
                                <Utensils size={40} className="mx-auto text-white/20 mb-3" />
                                <p className="text-white/40">Loading your meal plan...</p>
                            </div>
                        ) : (
                            meals.map((meal, i) => (
                                <motion.div
                                    key={meal.type + i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                >
                                    <GlassCard
                                        className="p-4 flex items-center gap-4 group cursor-pointer hover:bg-white/10 transition-all"
                                        onClick={() => setSelectedMeal(meal)}
                                    >
                                        <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-2xl group-hover:scale-110 transition">
                                            {getMealEmoji(meal.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className="text-[10px] font-semibold uppercase text-white/40">{meal.type}</span>
                                                <span className="text-[10px] text-white/30">•</span>
                                                <span className="text-[10px] text-white/40">{meal.time}</span>
                                            </div>
                                            <h4 className="font-semibold truncate">{meal.title}</h4>
                                            <div className="flex items-center gap-3 mt-1 text-xs text-white/50">
                                                <span>{meal.cals} kcal</span>
                                                <span className="text-blue-400">{meal.protein}g protein</span>
                                            </div>
                                        </div>
                                        <ChevronRight size={18} className="text-white/30 group-hover:text-white/60 transition" />
                                    </GlassCard>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Meal Details Modal */}
            <AnimatePresence>
                {selectedMeal && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={closeModal}>
                        <motion.div
                            initial={{ y: "100%", opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: "100%", opacity: 0 }}
                            className="w-full max-w-md bg-[#1a1a2e] rounded-3xl p-6 space-y-5 border border-white/10 max-h-[85vh] overflow-y-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-2xl">{getMealEmoji(selectedMeal.type)}</span>
                                        <span className="text-xs text-white/50 uppercase tracking-wider">{selectedMeal.type}</span>
                                    </div>
                                    <h2 className="text-xl font-bold pr-4">{selectedMeal.title}</h2>
                                </div>
                                <button onClick={closeModal} className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition">
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Nutrition Grid */}
                            <div className="grid grid-cols-3 gap-2">
                                <div className="bg-white/5 p-3 rounded-2xl text-center">
                                    <Flame size={18} className="mx-auto text-orange-400 mb-1" />
                                    <span className="block text-lg font-bold">{selectedMeal.cals}</span>
                                    <span className="text-[10px] text-white/50">Calories</span>
                                </div>
                                <div className="bg-white/5 p-3 rounded-2xl text-center">
                                    <Beef size={18} className="mx-auto text-blue-400 mb-1" />
                                    <span className="block text-lg font-bold">{selectedMeal.protein}g</span>
                                    <span className="text-[10px] text-white/50">Protein</span>
                                </div>
                                <div className="bg-white/5 p-3 rounded-2xl text-center">
                                    <Wheat size={18} className="mx-auto text-orange-300 mb-1" />
                                    <span className="block text-lg font-bold">{selectedMeal.carbs || '—'}g</span>
                                    <span className="text-[10px] text-white/50">Carbs</span>
                                </div>
                            </div>

                            {/* Substitutes or Details */}
                            {substitutes.length > 0 ? (
                                <div className="space-y-3">
                                    <h3 className="font-bold text-ios-blue flex items-center gap-2">
                                        <RefreshCw size={16} /> Select Alternative
                                    </h3>
                                    {substitutes.map((sub, i) => (
                                        <button key={i} onClick={() => handleSwap(sub)} className="w-full bg-white/5 border border-white/10 p-4 rounded-xl text-left hover:bg-white/10 transition">
                                            <p className="font-semibold">{sub.name}</p>
                                            <p className="text-xs text-white/50 mt-1 line-clamp-2">{sub.description}</p>
                                            <div className="mt-2 flex gap-3 text-[10px] text-white/40">
                                                <span>{sub.calories} kcal</span>
                                                <span>{sub.protein}</span>
                                            </div>
                                        </button>
                                    ))}
                                    <button onClick={() => setSubstitutes([])} className="w-full py-2 text-sm text-white/40">Cancel</button>
                                </div>
                            ) : (
                                <>
                                    {selectedMeal.benefits && (
                                        <div>
                                            <h3 className="font-semibold text-sm mb-2 text-white/60">Health Benefits</h3>
                                            <p className="text-sm text-white/70 leading-relaxed">{selectedMeal.benefits}</p>
                                        </div>
                                    )}

                                    {selectedMeal.ingredients?.length > 0 && (
                                        <div>
                                            <h3 className="font-semibold text-sm mb-2 text-white/60">Ingredients</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedMeal.ingredients.map((ing: string, i: number) => (
                                                    <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-xs">{ing}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex gap-3 pt-2">
                                        <GlassButton className="flex-1 justify-center bg-ios-blue/20 hover:bg-ios-blue/30" onClick={handleFindSubstitutes} disabled={isThinking}>
                                            <RefreshCw size={16} className={isThinking ? "animate-spin" : ""} />
                                            {isThinking ? "Finding..." : "Find Substitute"}
                                        </GlassButton>
                                        <GlassButton className="flex-1 justify-center" onClick={closeModal}>
                                            Close
                                        </GlassButton>
                                    </div>
                                </>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <NavigationBar />
        </div>
    );
}
