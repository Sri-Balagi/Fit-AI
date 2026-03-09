"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// Using audio from public folder to avoid CORS issues
// For demo, we'll use Web Audio API to generate music
const MUSIC_CONFIG: Record<string, { frequency: number; tempo: number }> = {
    "Pop": { frequency: 440, tempo: 120 },
    "Hip Hop": { frequency: 220, tempo: 90 },
    "EDM": { frequency: 330, tempo: 140 },
    "Rock": { frequency: 196, tempo: 130 },
    "Classical": { frequency: 262, tempo: 80 },
    "Lo-fi": { frequency: 294, tempo: 70 },
    "Motivational": { frequency: 392, tempo: 100 },
};

interface MusicSettings {
    musicEnabled: boolean;
    musicGenre: string;
    musicVolume: number;
}

// Generate simple workout beat using Web Audio API
function createWorkoutBeat(audioContext: AudioContext, genre: string, volume: number) {
    const config = MUSIC_CONFIG[genre] || MUSIC_CONFIG["EDM"];

    // Create oscillator for melody
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = config.frequency;
    gainNode.gain.value = volume / 100 * 0.3;

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Create beat pattern
    const beatInterval = 60000 / config.tempo;
    let noteTime = audioContext.currentTime;

    // Schedule notes
    for (let i = 0; i < 32; i++) {
        const note = oscillator.frequency.value * (1 + (i % 4) * 0.1);
        oscillator.frequency.setValueAtTime(note, noteTime);
        noteTime += beatInterval / 1000;
    }

    return { oscillator, gainNode };
}

export function useWorkoutMusic() {
    const audioContextRef = useRef<AudioContext | null>(null);
    const oscillatorRef = useRef<OscillatorNode | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false); // User manually muted
    const [settings, setSettings] = useState<MusicSettings>({
        musicEnabled: false,
        musicGenre: "EDM",
        musicVolume: 70
    });

    // Load settings from localStorage
    useEffect(() => {
        const loadSettings = () => {
            if (typeof window === 'undefined') return;
            const saved = localStorage.getItem("app-settings");
            if (saved) {
                const parsed = JSON.parse(saved);
                setSettings({
                    musicEnabled: parsed.musicEnabled ?? false,
                    musicGenre: parsed.musicGenre ?? "EDM",
                    musicVolume: parsed.musicVolume ?? 70
                });
            }
        };

        loadSettings();
        window.addEventListener('storage', loadSettings);
        return () => window.removeEventListener('storage', loadSettings);
    }, []);

    const startMusic = useCallback(() => {
        if (!settings.musicEnabled) {
            console.log("🎵 Music is disabled in settings");
            return;
        }

        if (isPlaying) {
            console.log("🎵 Music already playing");
            return;
        }

        try {
            // Create audio context
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            audioContextRef.current = new AudioContextClass();

            const ctx = audioContextRef.current;
            const config = MUSIC_CONFIG[settings.musicGenre] || MUSIC_CONFIG["EDM"];

            console.log(`🎵 Starting ${settings.musicGenre} beat at ${config.tempo} BPM`);

            // Create gain node for volume control
            gainNodeRef.current = ctx.createGain();
            gainNodeRef.current.gain.value = settings.musicVolume / 100 * 0.4;
            gainNodeRef.current.connect(ctx.destination);

            let noteIndex = 0;
            const notes = [1, 1.25, 1.5, 1.25]; // Pattern

            // Play beat loop
            const playBeat = () => {
                if (!audioContextRef.current || !gainNodeRef.current) return;

                const osc = ctx.createOscillator();
                const noteGain = ctx.createGain();

                osc.type = noteIndex % 4 === 0 ? 'square' : 'sine';
                osc.frequency.value = config.frequency * notes[noteIndex % 4];

                noteGain.gain.setValueAtTime(settings.musicVolume / 100 * 0.3, ctx.currentTime);
                noteGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

                osc.connect(noteGain);
                noteGain.connect(ctx.destination);

                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.2);

                noteIndex++;
            };

            // Start beat loop
            playBeat();
            intervalRef.current = setInterval(playBeat, 60000 / config.tempo);

            setIsPlaying(true);
            console.log("🎵 Music playing!");

        } catch (error) {
            console.error("🎵 Failed to start music:", error);
        }
    }, [settings, isPlaying]);

    const stopMusic = useCallback(() => {
        console.log("🎵 Stopping music...");

        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        oscillatorRef.current = null;
        gainNodeRef.current = null;
        setIsPlaying(false);
    }, []);

    const toggleMusic = useCallback(() => {
        if (isPlaying) {
            stopMusic();
            setIsMuted(true); // User explicitly muted
        } else {
            setIsMuted(false);
            startMusic();
        }
    }, [isPlaying, startMusic, stopMusic]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopMusic();
        };
    }, [stopMusic]);

    return {
        isPlaying,
        isMusicEnabled: settings.musicEnabled,
        isMuted,
        genre: settings.musicGenre,
        startMusic,
        stopMusic,
        toggleMusic
    };
}
