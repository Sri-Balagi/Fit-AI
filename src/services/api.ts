const API_BASE_URL = "http://127.0.0.1:8000";

export const api = {
    // --- Auth & User ---
    async login(userId: number, password: string) {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, password }),
        });
        if (!response.ok) throw new Error('Login failed');
        return response.json();
    },

    async getUser(userId: number) {
        const response = await fetch(`${API_BASE_URL}/users/${userId}`);
        if (!response.ok) throw new Error('Failed to fetch user');
        return response.json();
    },

    async createUser(userData: any) {
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData),
        });
        if (!response.ok) throw new Error('Failed to create user');
        return response.json();
    },

    async updateUser(userId: number, userData: any) {
        const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData),
        });
        if (!response.ok) throw new Error('Failed to update user');
        return response.json();
    },

    async updateUserProfile(userId: number, profileData: any) {
        // Maps frontend profile format to backend API format
        const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: profileData.name,
                age: profileData.age,
                gender: profileData.gender,
                weight_kg: profileData.weight_kg,
                height_cm: profileData.height_cm,
                goal: profileData.goal,
                diet_preference: profileData.diet_preference,
                injuries: profileData.injuries,
                body_fat: profileData.body_fat,
                sleep_quality: profileData.sleep_quality,
                stress_level: profileData.stress_level,
                biomechanics: profileData.biomechanics,
                strength_level: profileData.strength_level,
                vo2_max: profileData.vo2_max,
                equipment: profileData.equipment,
                experience_level: profileData.experience_level
            }),
        });
        if (!response.ok) {
            console.error('Profile update failed:', await response.text());
            throw new Error('Failed to update profile');
        }
        return response.json();
    },

    // --- Chat ---
    async chat(userId: number, message: string, history: any[] = []) {
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, message, history }),
        });
        if (!response.ok) throw new Error('Chat request failed');
        return response.json();
    },

    // --- Recommendations ---
    async getExercisePlan(userId: number) {
        const response = await fetch(`${API_BASE_URL}/recommendations/exercise/${userId}`);
        // 404 might mean no plan, but here backend returns empty list if no plan usually, 
        // or we might need handling. Our backend returns empty list if no plan.
        if (!response.ok) throw new Error('Failed to fetch exercise plan');
        return response.json();
    },

    async generateExercisePlan(userId: number, muscleTargets: any, feedback?: string) {
        const response = await fetch(`${API_BASE_URL}/recommendations/exercise`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, muscle_targets: muscleTargets, feedback }),
        });
        if (!response.ok) throw new Error('Failed to generate exercise plan');
        return response.json();
    },

    async getDietPlan(userId: number) {
        const response = await fetch(`${API_BASE_URL}/recommendations/diet/${userId}`);
        if (!response.ok) throw new Error('Failed to fetch diet plan');
        return response.json();
    },

    async generateDietPlan(userId: number, duration: number, style: string, feedback?: string) {
        const response = await fetch(`${API_BASE_URL}/recommendations/diet`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, plan_duration: duration, plan_style: style, feedback }),
        });
        if (!response.ok) throw new Error('Failed to generate diet plan');
        return response.json();
    },

    async getSubstitutes(userId: number, muscleGroup: string, currentExercise: string) {
        const response = await fetch(`${API_BASE_URL}/recommendations/substitutes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, muscle_group: muscleGroup, current_exercise: currentExercise }),
        });
        if (!response.ok) throw new Error('Failed to fetch substitutes');
        return response.json();
    },

    async swapExercise(userId: number, exerciseId: number, newName: string, newSetsReps?: string) {
        const response = await fetch(`${API_BASE_URL}/recommendations/swap`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: userId,
                exercise_id: exerciseId,
                new_exercise_name: newName,
                new_sets_reps: newSetsReps
            }),
        });
        if (!response.ok) throw new Error('Failed to swap exercise');
        return response.json();
    },

    // --- Diet Swapping Adapter ---
    async getDietSubstitutes(userId: number, mealName: string, mealType: string, calories: number) {
        const response = await fetch(`${API_BASE_URL}/recommendations/diet/substitutes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, meal_name: mealName, meal_type: mealType, calories }),
        });
        if (!response.ok) throw new Error('Failed to fetch diet substitutes');
        return response.json();
    },

    async swapMeal(userId: number, dayNumber: number, mealType: string, oldName: string, newData: any) {
        const response = await fetch(`${API_BASE_URL}/recommendations/diet/swap`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: userId,
                day_number: dayNumber,
                meal_type: mealType,
                old_meal_name: oldName,
                new_meal_name: newData.name,
                new_calories: newData.calories,
                new_protein: newData.protein,
                new_ingredients: newData.ingredients
            }),
        });
        if (!response.ok) throw new Error('Failed to swap meal');
        return response.json();
    },
};
