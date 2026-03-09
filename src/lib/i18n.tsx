"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

// Translation dictionaries
const translations: Record<string, Record<string, string>> = {
    en: {
        // Common
        "welcome_back": "Welcome back",
        "loading": "Loading...",
        "save": "Save",
        "cancel": "Cancel",
        "close": "Close",
        "back": "Back",
        "next": "Next",
        "done": "Done",
        "yes": "Yes",
        "no": "No",

        // Navigation
        "home": "Home",
        "exercises": "Exercises",
        "activity": "Activity",
        "coach": "Coach",
        "profile": "Profile",

        // Dashboard
        "your_personalized": "Your personalized",
        "workout_plan": "Workout Plan",
        "nutrition_plan": "Nutrition Plan",
        "quick_actions": "Quick Actions",
        "todays_focus": "Today's Focus",
        "workout_library": "Workout Library",
        "browse_exercises": "Browse exercises",
        "diet_plan": "Diet Plan",
        "todays_meals": "Today's meals",
        "weekly_activity": "Weekly Activity",
        "ask_buddybot": "Ask BuddyBot",
        "get_personalized_advice": "Get personalized advice",
        "kcal_burned": "KCAL Burned",
        "steps": "Steps",
        "active": "Active",
        "this_week": "This Week",
        "workouts": "Workouts",

        // Profile
        "edit_profile": "Edit Profile",
        "update_info": "Update your information",
        "reset_profile": "Reset Profile",
        "start_fresh": "Start fresh with new onboarding",
        "settings": "Settings",
        "body_composition": "Body Composition",
        "fitness_level": "Fitness Level",
        "lifestyle_preferences": "Lifestyle & Preferences",
        "injuries_limitations": "Injuries & Limitations",
        "body_fat": "Body Fat",
        "biomechanics": "Biomechanics",
        "strength": "Strength",
        "vo2_max": "VO2 Max",
        "experience": "Experience",
        "sleep_quality": "Sleep Quality",
        "stress_level": "Stress Level",
        "diet_preference": "Diet Preference",
        "equipment_access": "Equipment Access",
        "weight": "Weight",
        "height": "Height",
        "age": "Age",
        "gender": "Gender",
        "goal": "Goal",
        "name": "Name",

        // Settings
        "ai_coach": "AI Coach",
        "voice_feedback": "Voice Feedback",
        "audio_cues_workout": "Audio cues during workout",
        "rep_sensitivity": "Rep Sensitivity",
        "language": "Language",
        "app_language": "App Language",
        "workout_music": "Workout Music",
        "enable_music": "Enable Music",
        "play_during_workouts": "Play during workouts",
        "genre": "Genre",
        "volume": "Volume",
        "units": "Units",
        "data_privacy": "Data & Privacy",
        "export_data": "Export My Data",
        "clear_workout_history": "Clear Workout History",
        "about": "About",
        "app_version": "App Version",
        "privacy_policy": "Privacy Policy",
        "terms_of_service": "Terms of Service",
        "contact_support": "Contact Support",

        // Workout
        "start_workout": "Start Workout",
        "reps": "REPS",
        "show_3d_model": "Show 3D Model",
        "hide_3d_model": "Hide 3D Model",
        "stand_in_view": "Stand in full view of the camera",
    },

    de: {
        "welcome_back": "Willkommen zurück",
        "loading": "Laden...",
        "save": "Speichern",
        "cancel": "Abbrechen",
        "close": "Schließen",
        "back": "Zurück",
        "next": "Weiter",
        "done": "Fertig",
        "yes": "Ja",
        "no": "Nein",
        "home": "Startseite",
        "exercises": "Übungen",
        "activity": "Aktivität",
        "coach": "Trainer",
        "profile": "Profil",
        "your_personalized": "Dein persönlicher",
        "workout_plan": "Trainingsplan",
        "nutrition_plan": "Ernährungsplan",
        "quick_actions": "Schnellaktionen",
        "todays_focus": "Heutiger Fokus",
        "workout_library": "Übungsbibliothek",
        "browse_exercises": "Übungen durchsuchen",
        "diet_plan": "Diätplan",
        "todays_meals": "Heutige Mahlzeiten",
        "weekly_activity": "Wöchentliche Aktivität",
        "ask_buddybot": "Frag BuddyBot",
        "get_personalized_advice": "Personalisierte Beratung",
        "settings": "Einstellungen",
        "edit_profile": "Profil bearbeiten",
        "calories": "Kalorien",
        "protein": "Protein",
        "weight": "Gewicht",
        "height": "Größe",
        "start_workout": "Training starten",
        "reps": "WDHLG",
        "show_3d_model": "3D-Modell anzeigen",
        "hide_3d_model": "3D-Modell ausblenden",
        "steps": "Schritte",
        "active": "Aktiv",
        "this_week": "Diese Woche",
        "workouts": "Trainings",
    },

    hi: {
        "welcome_back": "वापसी पर स्वागत",
        "loading": "लोड हो रहा है...",
        "save": "सहेजें",
        "cancel": "रद्द करें",
        "close": "बंद करें",
        "back": "वापस",
        "next": "आगे",
        "done": "हो गया",
        "home": "होम",
        "exercises": "व्यायाम",
        "activity": "गतिविधि",
        "coach": "कोच",
        "profile": "प्रोफ़ाइल",
        "workout_plan": "वर्कआउट प्लान",
        "quick_actions": "त्वरित क्रियाएं",
        "todays_focus": "आज का फोकस",
        "workout_library": "वर्कआउट लाइब्रेरी",
        "browse_exercises": "व्यायाम देखें",
        "diet_plan": "आहार योजना",
        "todays_meals": "आज का भोजन",
        "weekly_activity": "साप्ताहिक गतिविधि",
        "ask_buddybot": "बडीबॉट से पूछें",
        "get_personalized_advice": "व्यक्तिगत सलाह लें",
        "settings": "सेटिंग्स",
        "edit_profile": "प्रोफ़ाइल संपादित करें",
        "start_workout": "वर्कआउट शुरू करें",
        "reps": "रेप्स",
        "show_3d_model": "3D मॉडल दिखाएं",
        "hide_3d_model": "3D मॉडल छुपाएं",
        "steps": "कदम",
        "active": "सक्रिय",
        "this_week": "इस सप्ताह",
        "workouts": "वर्कआउट",
    },

    es: {
        "welcome_back": "Bienvenido de nuevo",
        "loading": "Cargando...",
        "save": "Guardar",
        "cancel": "Cancelar",
        "close": "Cerrar",
        "back": "Atrás",
        "home": "Inicio",
        "exercises": "Ejercicios",
        "activity": "Actividad",
        "coach": "Entrenador",
        "profile": "Perfil",
        "settings": "Configuración",
        "workout_plan": "Plan de Entrenamiento",
        "quick_actions": "Acciones Rápidas",
        "todays_focus": "Enfoque de Hoy",
        "workout_library": "Biblioteca de Ejercicios",
        "browse_exercises": "Explorar ejercicios",
        "diet_plan": "Plan de Dieta",
        "todays_meals": "Comidas de hoy",
        "weekly_activity": "Actividad Semanal",
        "ask_buddybot": "Pregunta a BuddyBot",
        "get_personalized_advice": "Obtén consejos personalizados",
        "start_workout": "Iniciar Entrenamiento",
        "reps": "REPS",
        "show_3d_model": "Mostrar Modelo 3D",
        "hide_3d_model": "Ocultar Modelo 3D",
        "steps": "Pasos",
        "active": "Activo",
        "this_week": "Esta Semana",
        "workouts": "Entrenamientos",
    },

    fr: {
        "welcome_back": "Bienvenue",
        "back": "Retour",
        "home": "Accueil",
        "exercises": "Exercices",
        "activity": "Activité",
        "coach": "Coach",
        "profile": "Profil",
        "settings": "Paramètres",
        "quick_actions": "Actions Rapides",
        "start_workout": "Démarrer",
        "reps": "REPS",
        "show_3d_model": "Afficher le modèle 3D",
        "hide_3d_model": "Masquer le modèle 3D",
    },

    ja: {
        "welcome_back": "おかえりなさい",
        "back": "戻る",
        "home": "ホーム",
        "exercises": "エクササイズ",
        "profile": "プロフィール",
        "settings": "設定",
        "start_workout": "ワークアウト開始",
        "reps": "回",
    },

    ko: {
        "welcome_back": "다시 오셨네요",
        "back": "뒤로",
        "home": "홈",
        "exercises": "운동",
        "profile": "프로필",
        "settings": "설정",
        "start_workout": "운동 시작",
        "reps": "회",
    },

    "zh-CN": {
        "welcome_back": "欢迎回来",
        "back": "返回",
        "home": "首页",
        "exercises": "锻炼",
        "profile": "个人资料",
        "settings": "设置",
        "start_workout": "开始锻炼",
        "reps": "次",
    },
};

// Get language from localStorage
function getSavedLanguage(): string {
    if (typeof window === 'undefined') return 'en';
    try {
        const saved = localStorage.getItem("app-settings");
        if (saved) {
            const parsed = JSON.parse(saved);
            return parsed.language || 'en';
        }
    } catch (e) { }
    return 'en';
}

// Get translation for a key
function getTranslation(key: string, lang: string): string {
    if (translations[lang]?.[key]) {
        return translations[lang][key];
    }
    if (translations.en?.[key]) {
        return translations.en[key];
    }
    return key;
}

// Context type
interface I18nContextType {
    t: (key: string) => string;
    language: string;
    setLanguage: (lang: string) => void;
}

const I18nContext = createContext<I18nContextType>({
    t: (key) => translations.en[key] || key,
    language: "en",
    setLanguage: () => { },
});

// Provider Component
export function I18nProvider({ children }: { children: ReactNode }) {
    const [language, setLanguageState] = useState(() => getSavedLanguage());

    // Load language from settings on mount and when storage changes
    useEffect(() => {
        const loadLanguage = () => {
            const savedLang = getSavedLanguage();
            if (savedLang !== language) {
                console.log(`🌐 Language changed to: ${savedLang}`);
                setLanguageState(savedLang);
            }
        };

        loadLanguage();

        // Listen for storage events
        const handleStorage = () => loadLanguage();
        window.addEventListener('storage', handleStorage);

        // Also check periodically for same-tab changes
        const interval = setInterval(loadLanguage, 1000);

        return () => {
            window.removeEventListener('storage', handleStorage);
            clearInterval(interval);
        };
    }, [language]);

    const setLanguage = useCallback((lang: string) => {
        console.log(`🌐 Setting language to: ${lang}`);
        setLanguageState(lang);

        // Update localStorage
        try {
            const saved = localStorage.getItem("app-settings");
            const settings = saved ? JSON.parse(saved) : {};
            settings.language = lang;
            localStorage.setItem("app-settings", JSON.stringify(settings));
        } catch (e) {
            console.error("Failed to save language", e);
        }
    }, []);

    const t = useCallback((key: string): string => {
        return getTranslation(key, language);
    }, [language]);

    return (
        <I18nContext.Provider value={{ t, language, setLanguage }}>
            {children}
        </I18nContext.Provider>
    );
}

// Hook
export function useTranslation() {
    return useContext(I18nContext);
}
