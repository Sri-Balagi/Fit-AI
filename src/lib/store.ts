import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UserProfile {
    name: string;
    gender: 'male' | 'female' | 'other' | '';
    age: number | '';
    weight: number | ''; // kg
    height: number | ''; // cm
    dietPreference: string;
    goal: 'weight-loss' | 'muscle-gain' | 'endurance' | 'maintenance' | '';
    personal_goal?: string;
    injuries: string[];
    activityLevel: string;
    // Extended ML Fields
    bodyFat?: string;
    sleepQuality?: string;
    stressLevel?: string;
    biomechanics?: string;
    strengthLevel?: string;
    vo2Max?: string;
    equipment?: string;
    experienceLevel?: string;
    trainingTime?: number;
    daysPerWeek?: number;
}

interface UserState {
    userId: number | null;
    profile: UserProfile;
    isOnboarded: boolean;
    setUserId: (id: number) => void;
    updateProfile: (data: Partial<UserProfile>) => void;
    completeOnboarding: () => void;
    resetProfile: () => void;
}

const initialProfile: UserProfile = {
    name: '',
    gender: '',
    age: '',
    weight: '',
    height: '',
    dietPreference: '',
    goal: '',
    injuries: [],
    activityLevel: '',
};

export const useUserStore = create<UserState>()(
    persist(
        (set) => ({
            userId: null,
            profile: initialProfile,
            isOnboarded: false,
            setUserId: (id) => set({ userId: id }),
            updateProfile: (data) =>
                set((state) => ({
                    profile: { ...state.profile, ...data },
                })),
            completeOnboarding: () => set({ isOnboarded: true }),
            resetProfile: () => set({ profile: initialProfile, isOnboarded: false, userId: null }),
        }),
        {
            name: 'buddybot-storage',
        }
    )
);
