/**
 * COMPREHENSIVE EXERCISE DEFINITION SYSTEM
 * 
 * This file contains configuration for ALL exercises the Virtual Coach can track.
 * The LLM may suggest any of these exercises, and the coach will automatically
 * use the correct form analysis and rep counting logic.
 * 
 * MediaPipe Pose Landmark Indices Reference:
 * 0: nose, 1: left_eye_inner, 2: left_eye, 3: left_eye_outer,
 * 4: right_eye_inner, 5: right_eye, 6: right_eye_outer,
 * 7: left_ear, 8: right_ear, 9: mouth_left, 10: mouth_right,
 * 11: left_shoulder, 12: right_shoulder, 13: left_elbow, 14: right_elbow,
 * 15: left_wrist, 16: right_wrist, 17: left_pinky, 18: right_pinky,
 * 19: left_index, 20: right_index, 21: left_thumb, 22: right_thumb,
 * 23: left_hip, 24: right_hip, 25: left_knee, 26: right_knee,
 * 27: left_ankle, 28: right_ankle, 29: left_heel, 30: right_heel,
 * 31: left_foot_index, 32: right_foot_index
 */

export interface FormCheck {
    angleType: 'primary' | 'secondary' | 'hip' | 'back';
    condition: 'lt' | 'gt';
    threshold: number;
    feedback: string;
    errorSegments: number[][];
}

export interface ExerciseDefinition {
    name: string;
    aliases: string[];
    category: 'upper' | 'lower' | 'core' | 'full' | 'cardio';
    side: 'left' | 'right' | 'both' | 'auto';
    difficulty: 'beginner' | 'intermediate' | 'advanced';

    primaryAngle: {
        leftPoints: [number, number, number];
        rightPoints: [number, number, number];
        upThreshold: number;
        downThreshold: number;
        decreasesOnDown: boolean;
    };

    secondaryAngle?: {
        leftPoints: [number, number, number];
        rightPoints: [number, number, number];
    };

    formChecks: FormCheck[];
    tips: string[];
    targetMuscles: string[];

    // Ideal tempo in seconds (down, pause, up)
    idealTempo?: [number, number, number];
    // Quality thresholds
    qualityThresholds?: {
        depthAngle: number;      // Minimum angle for "good" depth
        formAngle?: number;      // Secondary angle threshold
    };
}

// ============================================================
// COMPREHENSIVE EXERCISE LIBRARY (40+ Exercises)
// ============================================================

export const EXERCISES: Record<string, ExerciseDefinition> = {

    // ==================== LOWER BODY ====================

    squat: {
        name: "Squat",
        aliases: ["squats", "bodyweight squat", "air squat", "back squat", "front squat", "goblet squat"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],   // Hip -> Knee -> Ankle
            rightPoints: [24, 26, 28],
            upThreshold: 165,
            downThreshold: 100,
            decreasesOnDown: true,
        },
        secondaryAngle: {
            leftPoints: [11, 23, 25],   // Shoulder -> Hip -> Knee (back angle)
            rightPoints: [12, 24, 26],
        },
        formChecks: [
            {
                angleType: 'secondary',
                condition: 'lt',
                threshold: 70,
                feedback: "Keep your chest UP!",
                errorSegments: [[11, 23], [12, 24]],
            },
        ],
        tips: ["Keep back straight", "Push knees outward", "Go until thighs parallel"],
        targetMuscles: ["Quadriceps", "Glutes", "Hamstrings"],
        idealTempo: [2, 1, 2],
        qualityThresholds: { depthAngle: 95, formAngle: 75 },
    },

    lunge: {
        name: "Lunge",
        aliases: ["lunges", "forward lunge", "walking lunge", "reverse lunge", "static lunge"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 170,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        secondaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
        },
        formChecks: [
            {
                angleType: 'secondary',
                condition: 'lt',
                threshold: 80,
                feedback: "Keep torso upright!",
                errorSegments: [[11, 23], [12, 24]],
            }
        ],
        tips: ["Front knee over ankle", "Back knee nearly touches ground", "Core engaged"],
        targetMuscles: ["Quadriceps", "Glutes", "Hamstrings"],
        idealTempo: [2, 0, 2],
        qualityThresholds: { depthAngle: 90 },
    },

    deadlift: {
        name: "Deadlift",
        aliases: ["deadlifts", "romanian deadlift", "rdl", "stiff leg deadlift", "sumo deadlift", "conventional deadlift"],
        category: "lower",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 25],   // Shoulder -> Hip -> Knee (hip hinge)
            rightPoints: [12, 24, 26],
            upThreshold: 170,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        secondaryAngle: {
            leftPoints: [23, 25, 27],   // Hip -> Knee -> Ankle
            rightPoints: [24, 26, 28],
        },
        formChecks: [
            {
                angleType: 'secondary',
                condition: 'lt',
                threshold: 140,
                feedback: "Keep legs straighter!",
                errorSegments: [[23, 25], [24, 26], [25, 27], [26, 28]],
            }
        ],
        tips: ["Hinge at hips", "Keep back flat", "Slight knee bend only"],
        targetMuscles: ["Hamstrings", "Glutes", "Lower Back", "Traps"],
        idealTempo: [2, 0, 2],
        qualityThresholds: { depthAngle: 90 },
    },

    calf_raise: {
        name: "Calf Raise",
        aliases: ["calf raises", "heel raise", "toe raise", "standing calf raise", "seated calf raise"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 27, 31],
            rightPoints: [24, 28, 32],
            upThreshold: 160,
            downThreshold: 175,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Rise fully onto toes", "Control descent", "Keep knees straight"],
        targetMuscles: ["Calves", "Soleus"],
        idealTempo: [1, 1, 1],
    },

    glute_bridge: {
        name: "Glute Bridge",
        aliases: ["glute bridges", "hip bridge", "bridge", "hip thrust"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 25],   // Shoulder -> Hip -> Knee
            rightPoints: [12, 24, 26],
            upThreshold: 180,
            downThreshold: 120,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Squeeze glutes at top", "Keep core tight", "Don't hyperextend back"],
        targetMuscles: ["Glutes", "Hamstrings", "Core"],
        idealTempo: [1, 2, 2],
    },

    step_up: {
        name: "Step Up",
        aliases: ["step ups", "box step up", "bench step up"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 170,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Drive through heel", "Keep torso upright", "Control the step down"],
        targetMuscles: ["Quadriceps", "Glutes"],
        idealTempo: [1, 0, 1],
    },

    wall_sit: {
        name: "Wall Sit",
        aliases: ["wall sits", "wall squat"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 170,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Thighs parallel to floor", "Back flat against wall", "Hold position"],
        targetMuscles: ["Quadriceps", "Glutes"],
    },

    sumo_squat: {
        name: "Sumo Squat",
        aliases: ["sumo squats", "wide stance squat", "plie squat"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 165,
            downThreshold: 100,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Wide stance, toes out", "Keep knees tracking toes", "Squeeze glutes at top"],
        targetMuscles: ["Inner Thighs", "Glutes", "Quadriceps"],
        idealTempo: [2, 1, 2],
    },

    // ==================== UPPER BODY - PUSH ====================

    pushup: {
        name: "Push-Up",
        aliases: ["pushups", "push up", "press up", "press-up", "push ups"],
        category: "upper",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 13, 15],   // Shoulder -> Elbow -> Wrist
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        secondaryAngle: {
            leftPoints: [11, 23, 27],   // Body alignment
            rightPoints: [12, 24, 28],
        },
        formChecks: [
            {
                angleType: 'secondary',
                condition: 'lt',
                threshold: 160,
                feedback: "Keep body straight!",
                errorSegments: [[11, 23], [12, 24], [23, 25], [24, 26]],
            },
        ],
        tips: ["Core tight", "Elbows at 45°", "Full range of motion"],
        targetMuscles: ["Chest", "Triceps", "Shoulders"],
        idealTempo: [2, 0, 1],
        qualityThresholds: { depthAngle: 90 },
    },

    diamond_pushup: {
        name: "Diamond Push-Up",
        aliases: ["diamond pushups", "close grip pushup", "triangle pushup"],
        category: "upper",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Hands form diamond shape", "Elbows close to body", "Focus on triceps"],
        targetMuscles: ["Triceps", "Chest", "Shoulders"],
        idealTempo: [2, 0, 1],
    },

    wide_pushup: {
        name: "Wide Push-Up",
        aliases: ["wide pushups", "wide grip pushup"],
        category: "upper",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Hands wider than shoulders", "Focus on chest", "Control descent"],
        targetMuscles: ["Chest", "Shoulders"],
        idealTempo: [2, 0, 1],
    },

    pike_pushup: {
        name: "Pike Push-Up",
        aliases: ["pike pushups", "pike press"],
        category: "upper",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Hips high", "Head toward floor", "Focus on shoulders"],
        targetMuscles: ["Shoulders", "Triceps"],
        idealTempo: [2, 0, 1],
    },

    shoulder_press: {
        name: "Shoulder Press",
        aliases: ["overhead press", "ohp", "military press", "dumbbell press", "db press", "standing press"],
        category: "upper",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [13, 11, 23],   // Elbow -> Shoulder -> Hip
            rightPoints: [14, 12, 24],
            upThreshold: 170,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [
            {
                angleType: 'primary',
                condition: 'lt',
                threshold: 80,
                feedback: "Press higher!",
                errorSegments: [[11, 13], [12, 14]],
            }
        ],
        tips: ["Press straight up", "Core braced", "Full lockout"],
        targetMuscles: ["Shoulders", "Triceps"],
        idealTempo: [1, 0, 2],
    },

    tricep_dip: {
        name: "Tricep Dip",
        aliases: ["dips", "bench dip", "chair dip", "triceps dip"],
        category: "upper",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Elbows close to body", "90° elbow bend", "Push through palms"],
        targetMuscles: ["Triceps", "Chest", "Shoulders"],
        idealTempo: [2, 0, 1],
    },

    handstand_pushup: {
        name: "Handstand Push-Up",
        aliases: ["handstand pushups", "hspu", "wall handstand pushup"],
        category: "upper",
        side: "auto",
        difficulty: "advanced",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Stay tight against wall", "Control descent", "Push back up explosively"],
        targetMuscles: ["Shoulders", "Triceps", "Core"],
        idealTempo: [2, 0, 2],
    },

    // ==================== UPPER BODY - PULL ====================

    bicep_curl: {
        name: "Bicep Curl",
        aliases: ["bicep curls", "curl", "curls", "arm curl", "dumbbell curl", "db curl", "hammer curl"],
        category: "upper",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 30,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Elbows stationary", "Control weight down", "Full contraction"],
        targetMuscles: ["Biceps", "Forearms"],
        idealTempo: [1, 1, 2],
        qualityThresholds: { depthAngle: 40 },
    },

    pullup: {
        name: "Pull-Up",
        aliases: ["pullups", "pull up", "pull ups", "chin up", "chinup", "chin-up"],
        category: "upper",
        side: "both",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 60,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Full hang at bottom", "Chin over bar", "Control descent"],
        targetMuscles: ["Back", "Biceps", "Forearms"],
        idealTempo: [1, 1, 2],
    },

    inverted_row: {
        name: "Inverted Row",
        aliases: ["inverted rows", "body row", "australian pullup", "horizontal row"],
        category: "upper",
        side: "both",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 60,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Body straight", "Pull chest to bar", "Squeeze shoulder blades"],
        targetMuscles: ["Back", "Biceps", "Rear Delts"],
        idealTempo: [1, 1, 2],
    },

    lateral_raise: {
        name: "Lateral Raise",
        aliases: ["side raise", "shoulder raise", "dumbbell lateral raise", "lateral raises"],
        category: "upper",
        side: "both",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [13, 11, 23],
            rightPoints: [14, 12, 24],
            upThreshold: 90,
            downThreshold: 20,
            decreasesOnDown: false,
        },
        formChecks: [
            {
                angleType: 'primary',
                condition: 'gt',
                threshold: 100,
                feedback: "Don't go above shoulder!",
                errorSegments: [[11, 13], [12, 14]],
            }
        ],
        tips: ["Slight elbow bend", "Lead with elbows", "Control descent"],
        targetMuscles: ["Side Deltoids"],
        idealTempo: [2, 1, 2],
    },

    front_raise: {
        name: "Front Raise",
        aliases: ["front raises", "front delt raise"],
        category: "upper",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [13, 11, 23],
            rightPoints: [14, 12, 24],
            upThreshold: 90,
            downThreshold: 20,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Arms straight", "Shoulder height only", "Control the movement"],
        targetMuscles: ["Front Deltoids"],
        idealTempo: [2, 0, 2],
    },

    bent_over_row: {
        name: "Bent Over Row",
        aliases: ["bent over rows", "barbell row", "dumbbell row", "db row"],
        category: "upper",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 13, 15],
            rightPoints: [12, 14, 16],
            upThreshold: 160,
            downThreshold: 60,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Back flat", "Pull to hip", "Squeeze at top"],
        targetMuscles: ["Back", "Biceps", "Rear Delts"],
        idealTempo: [1, 1, 2],
    },

    // ==================== CORE ====================

    crunch: {
        name: "Crunch",
        aliases: ["crunches", "sit up", "situp", "sit-up", "ab crunch", "abdominal crunch"],
        category: "core",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
            upThreshold: 140,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Don't pull neck", "Exhale on crunch", "Focus on abs"],
        targetMuscles: ["Abs", "Core"],
        idealTempo: [1, 1, 2],
    },

    leg_raise: {
        name: "Leg Raise",
        aliases: ["leg raises", "lying leg raise", "ab leg raise", "hanging leg raise"],
        category: "core",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 27],
            rightPoints: [12, 24, 28],
            upThreshold: 90,
            downThreshold: 170,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Legs straight", "Lower back on floor", "Control descent"],
        targetMuscles: ["Lower Abs", "Hip Flexors"],
        idealTempo: [2, 0, 2],
    },

    plank: {
        name: "Plank",
        aliases: ["planks", "front plank", "forearm plank", "high plank"],
        category: "core",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 27],   // Shoulder -> Hip -> Ankle (body line)
            rightPoints: [12, 24, 28],
            upThreshold: 180,
            downThreshold: 160,
            decreasesOnDown: true,
        },
        formChecks: [
            {
                angleType: 'primary',
                condition: 'lt',
                threshold: 160,
                feedback: "Keep hips up!",
                errorSegments: [[11, 23], [12, 24], [23, 25], [24, 26]],
            },
            {
                angleType: 'primary',
                condition: 'gt',
                threshold: 190,
                feedback: "Lower your hips!",
                errorSegments: [[11, 23], [12, 24]],
            }
        ],
        tips: ["Body in straight line", "Core tight", "Don't hold breath"],
        targetMuscles: ["Core", "Shoulders", "Back"],
    },

    side_plank: {
        name: "Side Plank",
        aliases: ["side planks"],
        category: "core",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 27],
            rightPoints: [12, 24, 28],
            upThreshold: 180,
            downThreshold: 160,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Hips stacked", "Body in line", "Don't let hips sag"],
        targetMuscles: ["Obliques", "Core"],
    },

    bicycle_crunch: {
        name: "Bicycle Crunch",
        aliases: ["bicycle crunches", "bicycle", "cross body crunch"],
        category: "core",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
            upThreshold: 140,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Rotate torso", "Elbow to opposite knee", "Keep other leg extended"],
        targetMuscles: ["Abs", "Obliques"],
        idealTempo: [1, 0, 1],
    },

    russian_twist: {
        name: "Russian Twist",
        aliases: ["russian twists", "seated twist"],
        category: "core",
        side: "both",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
            upThreshold: 120,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Lean back slightly", "Rotate fully each side", "Keep feet elevated"],
        targetMuscles: ["Obliques", "Core"],
        idealTempo: [1, 0, 1],
    },

    mountain_climber: {
        name: "Mountain Climber",
        aliases: ["mountain climbers", "running planks"],
        category: "core",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 170,
            downThreshold: 70,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Keep hips low", "Drive knees forward", "Maintain plank"],
        targetMuscles: ["Core", "Hip Flexors", "Cardio"],
        idealTempo: [0.5, 0, 0.5],
    },

    dead_bug: {
        name: "Dead Bug",
        aliases: ["dead bugs"],
        category: "core",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
            upThreshold: 90,
            downThreshold: 160,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Lower back flat", "Opposite arm and leg", "Move slowly"],
        targetMuscles: ["Core", "Hip Flexors"],
        idealTempo: [2, 0, 2],
    },

    flutter_kick: {
        name: "Flutter Kick",
        aliases: ["flutter kicks", "scissor kicks"],
        category: "core",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 27],
            rightPoints: [12, 24, 28],
            upThreshold: 160,
            downThreshold: 140,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Lower back pressed down", "Small controlled kicks", "Keep legs straight"],
        targetMuscles: ["Lower Abs", "Hip Flexors"],
    },

    // ==================== FULL BODY & CARDIO ====================

    burpee: {
        name: "Burpee",
        aliases: ["burpees", "squat thrust"],
        category: "full",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
            upThreshold: 165,
            downThreshold: 60,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Chest touches ground", "Jump at top", "Land softly"],
        targetMuscles: ["Full Body", "Cardio"],
        idealTempo: [1, 0, 1],
    },

    jumping_jack: {
        name: "Jumping Jack",
        aliases: ["jumping jacks", "star jump", "star jumps"],
        category: "cardio",
        side: "both",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [13, 11, 23],
            rightPoints: [14, 12, 24],
            upThreshold: 160,
            downThreshold: 30,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Land softly", "Arms touch overhead", "Keep rhythm"],
        targetMuscles: ["Full Body", "Cardio"],
    },

    high_knees: {
        name: "High Knees",
        aliases: ["high knee", "running in place"],
        category: "cardio",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 170,
            downThreshold: 90,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Drive knees to hip height", "Stay on balls of feet", "Pump arms"],
        targetMuscles: ["Hip Flexors", "Cardio"],
    },

    butt_kicks: {
        name: "Butt Kicks",
        aliases: ["butt kick", "heel kicks"],
        category: "cardio",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 160,
            downThreshold: 40,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Kick heels to glutes", "Stay upright", "Pump arms"],
        targetMuscles: ["Hamstrings", "Cardio"],
    },

    box_jump: {
        name: "Box Jump",
        aliases: ["box jumps", "jump squat", "jump squats", "squat jump"],
        category: "cardio",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 165,
            downThreshold: 100,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Land softly", "Full hip extension at top", "Step down to save knees"],
        targetMuscles: ["Quadriceps", "Glutes", "Cardio"],
    },

    skater: {
        name: "Skater",
        aliases: ["skaters", "skater jumps", "lateral bounds"],
        category: "cardio",
        side: "auto",
        difficulty: "intermediate",
        primaryAngle: {
            leftPoints: [23, 25, 27],
            rightPoints: [24, 26, 28],
            upThreshold: 170,
            downThreshold: 110,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Land softly on one leg", "Swing arms for balance", "Bound side to side"],
        targetMuscles: ["Glutes", "Quads", "Cardio"],
    },

    // ==================== FLEXIBILITY/MOBILITY ====================

    toe_touch: {
        name: "Toe Touch",
        aliases: ["toe touches", "standing toe touch", "forward fold"],
        category: "lower",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 25],
            rightPoints: [12, 24, 26],
            upThreshold: 170,
            downThreshold: 60,
            decreasesOnDown: true,
        },
        formChecks: [],
        tips: ["Keep legs straight", "Reach for toes", "Exhale as you fold"],
        targetMuscles: ["Hamstrings", "Lower Back"],
    },

    superman: {
        name: "Superman",
        aliases: ["supermans", "back extension", "prone back extension"],
        category: "core",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 27],
            rightPoints: [12, 24, 28],
            upThreshold: 190,
            downThreshold: 170,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Lift arms and legs together", "Squeeze glutes", "Hold at top"],
        targetMuscles: ["Lower Back", "Glutes"],
        idealTempo: [2, 2, 2],
    },

    bird_dog: {
        name: "Bird Dog",
        aliases: ["bird dogs", "quadruped reach"],
        category: "core",
        side: "auto",
        difficulty: "beginner",
        primaryAngle: {
            leftPoints: [11, 23, 27],
            rightPoints: [12, 24, 28],
            upThreshold: 180,
            downThreshold: 170,
            decreasesOnDown: false,
        },
        formChecks: [],
        tips: ["Extend opposite arm and leg", "Keep back flat", "Move slowly"],
        targetMuscles: ["Core", "Lower Back", "Glutes"],
        idealTempo: [2, 1, 2],
    },

};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

export function findExercise(name: string): ExerciseDefinition | null {
    const normalized = name.toLowerCase().trim();

    // Direct key match
    const key = normalized.replace(/\s+/g, '_').replace(/-/g, '_');
    if (EXERCISES[key]) {
        return EXERCISES[key];
    }

    // Search through all exercises
    for (const [exerciseKey, exercise] of Object.entries(EXERCISES)) {
        // Exact name match
        if (exercise.name.toLowerCase() === normalized) {
            return exercise;
        }
        // Alias match
        if (exercise.aliases.some(alias =>
            normalized.includes(alias.toLowerCase()) ||
            alias.toLowerCase().includes(normalized) ||
            normalized === alias.toLowerCase()
        )) {
            return exercise;
        }
    }

    // Fuzzy keyword match
    for (const [exerciseKey, exercise] of Object.entries(EXERCISES)) {
        const keywords = [exercise.name, ...exercise.aliases].join(' ').toLowerCase();
        const searchTerms = normalized.split(' ').filter(t => t.length > 2);
        if (searchTerms.length > 0 && searchTerms.every(term => keywords.includes(term))) {
            return exercise;
        }
    }

    // Single keyword match (last resort)
    for (const [exerciseKey, exercise] of Object.entries(EXERCISES)) {
        const keywords = [exercise.name, ...exercise.aliases].join(' ').toLowerCase();
        if (normalized.split(' ').some(term => term.length > 3 && keywords.includes(term))) {
            return exercise;
        }
    }

    return null;
}

export function getExercisesByCategory(category: ExerciseDefinition['category']): ExerciseDefinition[] {
    return Object.values(EXERCISES).filter(ex => ex.category === category);
}

export function getExercisesByMuscle(muscle: string): ExerciseDefinition[] {
    const normalizedMuscle = muscle.toLowerCase();
    return Object.values(EXERCISES).filter(ex =>
        ex.targetMuscles.some(m => m.toLowerCase().includes(normalizedMuscle))
    );
}

export function getAllExerciseNames(): string[] {
    return Object.values(EXERCISES).map(ex => ex.name);
}

export function getExerciseCount(): number {
    return Object.keys(EXERCISES).length;
}
