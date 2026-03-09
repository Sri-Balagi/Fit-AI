import { api } from "@/services/api";

// Helper to map backend exercise to frontend display format if needed
// For now, we'll return raw data or map it if possible.
const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80";

export class AIService {

    /**
     * Generates a context-aware chatbot response via Backend API.
     */
    static async generateResponse(userId: number, input: string): Promise<string> {
        try {
            const response = await api.chat(userId, input);
            return response.response; // Backend returns { response: "text" }
        } catch (error) {
            console.error("Chat Error:", error);
            return "I'm having trouble connecting to my brain right now. Please try again later.";
        }
    }


    /**
     * Returns recommended exercises from Backend.
     */
    static async getRecommendations(userId: number) {
        try {
            // content: [{day_of_week, muscle_group, exercise_name, sets_reps}, ...]
            const plan = await api.getExercisePlan(userId);

            // Map to frontend format
            if (Array.isArray(plan) && plan.length > 0) {
                return plan.map((item: any, index: number) => ({
                    id: item.id || index + 1, // Use database ID
                    title: item.exercise_name,
                    muscle: item.muscle_group,
                    day: item.day_of_week, // Preserve day info
                    level: "Custom", // Backend doesn't return level yet
                    duration: item.sets_reps, // Repurpose duration field or add new one
                    calories: 100, // Placeholder
                    tags: [],
                    avoid_injuries: [],
                    image: DEFAULT_IMAGE // We'd need an image search or mapping
                }));
            } else {
                // If no plan, maybe generate one? 
                // For now return empty or trigger generation in UI.
                return [];
            }

        } catch (error) {
            console.error("Exercise Plan Error:", error);
            return [];
        }
    }

    /**
     * Calculates daily calorie and macro targets via Backend Diet Plan.
     */
    static async calculateMacros(userId: number) {
        try {
            const plan = await api.getDietPlan(userId);
            if (Array.isArray(plan) && plan.length > 0) {
                // Backend returns daily meals. We might need to sum them up or backend should return summary.
                // For now, let's sum up calories from the plan for Day 1
                const day1 = plan.filter((p: any) => p.day_number === 1);
                const calories = day1.reduce((sum: number, item: any) => sum + (item.calories || 0), 0);
                const protein = day1.reduce((sum: number, item: any) => sum + (item.protein_g || 0), 0);

                return {
                    calories,
                    protein,
                    carbs: 0, // Backend doesn't give this yet
                    fat: 0    // Backend doesn't give this yet
                };
            }
            return { calories: 0, protein: 0, carbs: 0, fat: 0 };
        } catch (error) {
            console.error("Diet Plan Error:", error);
            return { calories: 0, protein: 0, carbs: 0, fat: 0 };
        }
    }

    /**
     * Gets safe substitutes for an exercise.
     */
    static async getSubstitutes(userId: number, muscleGroup: string, currentExercise: string) {
        try {
            const data = await api.getSubstitutes(userId, muscleGroup, currentExercise);
            return data.substitutes || [];
        } catch (error) {
            console.error("Substitutes Error:", error);
            return [];
        }
    }

    /**
     * Swaps an exercise in the user's plan.
     */
    static async swapExercise(userId: number, exerciseId: number, newName: string, newSetsReps?: string) {
        try {
            return await api.swapExercise(userId, exerciseId, newName, newSetsReps);
        } catch (error) {
            console.error("Swap Error:", error);
            throw error;
        }
    }
}
