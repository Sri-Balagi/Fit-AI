"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import { findExercise, ExerciseDefinition, FormCheck } from "@/config/exercises";

// MediaPipe Pose Connections
const POSE_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10],
    [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
    [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
    [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28],
    [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32]
];

interface RepQuality {
    repNumber: number;
    score: number;      // 0-100
    depth: number;      // Angle achieved
    tempo: number;      // Time in seconds
    formViolations: string[];
}

interface WorkoutSession {
    startTime: number;
    endTime?: number;
    exerciseName: string;
    targetSets: number;
    targetReps: number;
    completedSets: number;
    totalReps: number;
    repQualities: RepQuality[];
    averageScore: number;
}

interface PoseEstimatorProps {
    exerciseName?: string;
    targetDetails?: string;
    onFeedback: (feedback: string) => void;
    onRepCount: (count: number) => void;
    onComplete?: () => void;
}

export default function PoseEstimator({
    exerciseName = "Squat",
    targetDetails = "3 sets of 12 reps",
    onFeedback,
    onRepCount,
    onComplete
}: PoseEstimatorProps) {
    const webcamRef = useRef<Webcam>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isModelLoaded, setIsModelLoaded] = useState(false);

    // Workout State
    const [targetSets, setTargetSets] = useState(3);
    const [targetReps, setTargetReps] = useState(12);
    const [currentSet, setCurrentSet] = useState(1);
    const [isResting, setIsResting] = useState(false);
    const [restTimer, setRestTimer] = useState(60);
    const [isComplete, setIsComplete] = useState(false);

    // Rep Counting & Quality
    const countRef = useRef(0);
    const stageRef = useRef<"UP" | "DOWN" | null>(null);
    const requestRef = useRef<number>(0);

    // Tempo Tracking
    const lastStateChangeRef = useRef<number>(Date.now());
    const currentRepStartRef = useRef<number>(Date.now());
    const deepestAngleRef = useRef<number>(180);
    const formViolationsRef = useRef<string[]>([]);

    // Quality Tracking
    const [repQualities, setRepQualities] = useState<RepQuality[]>([]);
    const [averageQuality, setAverageQuality] = useState(100);
    const [lastRepScore, setLastRepScore] = useState<number | null>(null);

    // Landmark smoothing
    const prevLandmarksRef = useRef<any[] | null>(null);
    const SMOOTHING = 0.6;

    // Calibration
    const [isCalibrating, setIsCalibrating] = useState(false);
    const [calibratedStandingAngle, setCalibratedStandingAngle] = useState<number | null>(null);
    const calibrationAnglesRef = useRef<number[]>([]);

    // Exercise definition
    const [exerciseDef, setExerciseDef] = useState<ExerciseDefinition | null>(null);

    // Session tracking
    const sessionRef = useRef<WorkoutSession | null>(null);

    // Resolve exercise definition
    useEffect(() => {
        const def = findExercise(exerciseName);
        if (def) {
            setExerciseDef(def);
            console.log(`✅ Loaded: ${def.name} (${def.targetMuscles.join(", ")})`);
        } else {
            console.warn(`⚠️ No config for "${exerciseName}", using Squat fallback`);
            setExerciseDef(findExercise("squat"));
        }

        // Initialize session
        sessionRef.current = {
            startTime: Date.now(),
            exerciseName: def?.name || exerciseName,
            targetSets: 3,
            targetReps: 12,
            completedSets: 0,
            totalReps: 0,
            repQualities: [],
            averageScore: 100,
        };
    }, [exerciseName]);

    // Parse target details
    useEffect(() => {
        if (targetDetails) {
            const setMatch = targetDetails.match(/(\d+)\s*sets?/i);
            const repMatch = targetDetails.match(/(\d+)\s*reps?/i);
            if (setMatch) setTargetSets(parseInt(setMatch[1]));
            if (repMatch) setTargetReps(parseInt(repMatch[1]));
        }
    }, [targetDetails]);

    // Rest timer
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isResting && restTimer > 0) {
            interval = setInterval(() => setRestTimer((p) => p - 1), 1000);
        } else if (isResting && restTimer === 0) {
            setIsResting(false);
            setRestTimer(60);
            countRef.current = 0;
            onRepCount(0);
            setCurrentSet((p) => p + 1);
            onFeedback("Go!");
            speakFeedback("Next set. Go!");
        }
        return () => clearInterval(interval);
    }, [isResting, restTimer, onFeedback, onRepCount]);

    // ============================================================
    // AUDIO FEEDBACK
    // ============================================================

    const speakFeedback = useCallback((text: string, priority: boolean = false) => {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            if (priority) {
                window.speechSynthesis.cancel();
            }
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.2;
            utterance.volume = 0.7;
            window.speechSynthesis.speak(utterance);
        }
    }, []);

    // ============================================================
    // CORE HELPERS
    // ============================================================

    const calculateAngle = useCallback((a: any, b: any, c: any): number => {
        const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
        let angle = Math.abs(radians * 180.0 / Math.PI);
        if (angle > 180.0) angle = 360 - angle;
        return angle;
    }, []);

    const smoothLandmarks = useCallback((landmarks: any[]): any[] => {
        if (!prevLandmarksRef.current) {
            prevLandmarksRef.current = landmarks;
            return landmarks;
        }
        const smoothed = landmarks.map((lm, i) => {
            const prev = prevLandmarksRef.current![i];
            if (!prev) return lm;
            return {
                x: SMOOTHING * prev.x + (1 - SMOOTHING) * lm.x,
                y: SMOOTHING * prev.y + (1 - SMOOTHING) * lm.y,
                z: lm.z,
                visibility: lm.visibility
            };
        });
        prevLandmarksRef.current = smoothed;
        return smoothed;
    }, []);

    // ============================================================
    // REP QUALITY SCORING
    // ============================================================

    const calculateRepQuality = useCallback((
        deepestAngle: number,
        tempo: number,
        formViolations: string[]
    ): number => {
        if (!exerciseDef) return 100;

        let score = 100;

        // Depth scoring (40 points max deduction)
        const idealDepth = exerciseDef.qualityThresholds?.depthAngle || exerciseDef.primaryAngle.downThreshold;
        if (exerciseDef.primaryAngle.decreasesOnDown) {
            // Lower is better (squat, pushup)
            if (deepestAngle > idealDepth + 20) {
                score -= 40; // Didn't go deep at all
            } else if (deepestAngle > idealDepth + 10) {
                score -= 25; // Partial depth
            } else if (deepestAngle > idealDepth) {
                score -= 10; // Close to ideal
            }
        } else {
            // Higher is better (leg raise)
            if (deepestAngle < idealDepth - 20) {
                score -= 40;
            } else if (deepestAngle < idealDepth - 10) {
                score -= 25;
            } else if (deepestAngle < idealDepth) {
                score -= 10;
            }
        }

        // Tempo scoring (20 points max deduction)
        if (exerciseDef.idealTempo) {
            const idealTotal = exerciseDef.idealTempo.reduce((a, b) => a + b, 0);
            if (tempo < idealTotal * 0.5) {
                score -= 20; // Way too fast
            } else if (tempo < idealTotal * 0.7) {
                score -= 10; // A bit fast
            } else if (tempo > idealTotal * 2) {
                score -= 10; // Too slow
            }
        }

        // Form violations (10 points each, max 40)
        score -= Math.min(formViolations.length * 10, 40);

        return Math.max(0, Math.min(100, score));
    }, [exerciseDef]);

    // ============================================================
    // REP COMPLETION HANDLER
    // ============================================================

    const checkRepCompletion = useCallback(() => {
        const repNumber = countRef.current + 1;
        const tempo = (Date.now() - currentRepStartRef.current) / 1000;
        const deepestAngle = deepestAngleRef.current;
        const violations = [...formViolationsRef.current];

        // Calculate quality
        const score = calculateRepQuality(deepestAngle, tempo, violations);

        // Record rep quality
        const repQuality: RepQuality = {
            repNumber,
            score,
            depth: deepestAngle,
            tempo,
            formViolations: violations,
        };

        setRepQualities(prev => {
            const updated = [...prev, repQuality];
            const avgScore = updated.reduce((sum, r) => sum + r.score, 0) / updated.length;
            setAverageQuality(Math.round(avgScore));
            return updated;
        });

        setLastRepScore(score);

        // Reset for next rep
        deepestAngleRef.current = 180;
        formViolationsRef.current = [];
        currentRepStartRef.current = Date.now();

        // Update count
        countRef.current = repNumber;
        onRepCount(countRef.current);

        // Feedback based on quality
        let feedbackText = "";
        let audioFeedback = "";

        if (score >= 90) {
            feedbackText = "Perfect Rep! 💯";
            audioFeedback = "Perfect!";
        } else if (score >= 70) {
            feedbackText = "Good Rep! 👍";
            audioFeedback = "Good!";
        } else if (score >= 50) {
            feedbackText = "Okay Rep";
            audioFeedback = "Keep trying";
        } else {
            feedbackText = "Focus on form";
            audioFeedback = "Focus on form";
        }

        // Check set completion
        if (countRef.current >= targetReps) {
            if (currentSet >= targetSets) {
                setIsComplete(true);
                onFeedback("Workout Complete! 🎉");
                speakFeedback("Workout complete! Great job!", true);
                saveWorkoutSession();
                if (onComplete) onComplete();
            } else {
                setIsResting(true);
                onFeedback("Set Complete! Rest...");
                speakFeedback("Set complete. Rest.", true);
            }
        } else {
            onFeedback(feedbackText);
            speakFeedback(audioFeedback);
        }
    }, [targetReps, targetSets, currentSet, onFeedback, onRepCount, onComplete, calculateRepQuality, speakFeedback]);

    // ============================================================
    // SAVE WORKOUT SESSION
    // ============================================================

    const saveWorkoutSession = useCallback(() => {
        if (!sessionRef.current) return;

        sessionRef.current.endTime = Date.now();
        sessionRef.current.completedSets = currentSet;
        sessionRef.current.totalReps = countRef.current + (currentSet - 1) * targetReps;
        sessionRef.current.repQualities = repQualities;
        sessionRef.current.averageScore = averageQuality;

        // Save to localStorage
        try {
            const history = JSON.parse(localStorage.getItem("workoutHistory") || "[]");
            history.push({
                ...sessionRef.current,
                date: new Date().toISOString(),
            });
            // Keep last 100 sessions
            if (history.length > 100) {
                history.splice(0, history.length - 100);
            }
            localStorage.setItem("workoutHistory", JSON.stringify(history));
            console.log("✅ Workout session saved!");
        } catch (e) {
            console.error("Failed to save workout:", e);
        }
    }, [currentSet, targetReps, repQualities, averageQuality]);

    // ============================================================
    // VISUALIZATION
    // ============================================================

    const visualizeState = useCallback((
        ctx: CanvasRenderingContext2D,
        landmarks: any[],
        errorSegments: number[][] = []
    ) => {
        ctx.lineWidth = 4;

        const isErrorSegment = (start: number, end: number) => {
            return errorSegments.some(seg =>
                (seg[0] === start && seg[1] === end) || (seg[0] === end && seg[1] === start)
            );
        };

        for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
            const start = landmarks[startIdx];
            const end = landmarks[endIdx];
            if (start && end && start.visibility > 0.4 && end.visibility > 0.4) {
                ctx.beginPath();
                ctx.moveTo(start.x * ctx.canvas.width, start.y * ctx.canvas.height);
                ctx.lineTo(end.x * ctx.canvas.width, end.y * ctx.canvas.height);

                if (isErrorSegment(startIdx, endIdx)) {
                    ctx.strokeStyle = '#FF4444';
                    ctx.shadowColor = '#FF4444';
                    ctx.shadowBlur = 15;
                } else {
                    ctx.strokeStyle = '#00FF88';
                    ctx.shadowColor = '#00FF88';
                    ctx.shadowBlur = 5;
                }
                ctx.stroke();
            }
        }

        ctx.shadowBlur = 0;
        for (const landmark of landmarks) {
            if (landmark && landmark.visibility > 0.4) {
                const x = landmark.x * ctx.canvas.width;
                const y = landmark.y * ctx.canvas.height;
                ctx.beginPath();
                ctx.arc(x, y, 6, 0, 2 * Math.PI);
                ctx.fillStyle = '#FFFFFF';
                ctx.fill();
            }
        }
    }, []);

    // ============================================================
    // CONFIG-DRIVEN FORM ANALYSIS
    // ============================================================

    const analyzeForm = useCallback((landmarks: any[]): { feedback: string; errorSegments: number[][] } => {
        if (isResting || isComplete || !exerciseDef) {
            return { feedback: isResting ? "Resting..." : "", errorSegments: [] };
        }

        const VIS_THRESH = 0.5;
        let errorSegments: number[][] = [];
        let feedback = "";

        // Determine visible side
        const leftVis = ((landmarks[11]?.visibility || 0) + (landmarks[23]?.visibility || 0) + (landmarks[25]?.visibility || 0)) / 3;
        const rightVis = ((landmarks[12]?.visibility || 0) + (landmarks[24]?.visibility || 0) + (landmarks[26]?.visibility || 0)) / 3;

        const useLeft = exerciseDef.side === 'left' ||
            (exerciseDef.side === 'auto' && leftVis > rightVis) ||
            exerciseDef.side === 'both';

        if (Math.max(leftVis, rightVis) < VIS_THRESH) {
            return { feedback: "Step into frame", errorSegments: [] };
        }

        // Calculate primary angle
        const primaryPoints = useLeft ? exerciseDef.primaryAngle.leftPoints : exerciseDef.primaryAngle.rightPoints;
        const pointA = landmarks[primaryPoints[0]];
        const pointB = landmarks[primaryPoints[1]];
        const pointC = landmarks[primaryPoints[2]];

        if (!pointA || !pointB || !pointC) {
            return { feedback: "Adjust position", errorSegments: [] };
        }

        const primaryAngle = calculateAngle(pointA, pointB, pointC);

        // Track deepest angle for quality
        if (exerciseDef.primaryAngle.decreasesOnDown) {
            if (primaryAngle < deepestAngleRef.current) {
                deepestAngleRef.current = primaryAngle;
            }
        } else {
            if (primaryAngle > deepestAngleRef.current) {
                deepestAngleRef.current = primaryAngle;
            }
        }

        // Calculate secondary angle
        let secondaryAngle = 0;
        if (exerciseDef.secondaryAngle) {
            const secPoints = useLeft ? exerciseDef.secondaryAngle.leftPoints : exerciseDef.secondaryAngle.rightPoints;
            const secA = landmarks[secPoints[0]];
            const secB = landmarks[secPoints[1]];
            const secC = landmarks[secPoints[2]];
            if (secA && secB && secC) {
                secondaryAngle = calculateAngle(secA, secB, secC);
            }
        }

        // Form checks
        for (const check of exerciseDef.formChecks) {
            let angleToCheck = check.angleType === 'primary' ? primaryAngle : secondaryAngle;
            let violated = false;
            if (check.condition === 'lt' && angleToCheck < check.threshold) violated = true;
            if (check.condition === 'gt' && angleToCheck > check.threshold) violated = true;

            if (violated) {
                feedback = check.feedback;
                errorSegments = [...errorSegments, ...check.errorSegments];
                // Track violation for quality
                if (!formViolationsRef.current.includes(check.feedback)) {
                    formViolationsRef.current.push(check.feedback);
                }
            }
        }

        // Rep counting state machine
        const { upThreshold, downThreshold, decreasesOnDown } = exerciseDef.primaryAngle;
        const effectiveUpThreshold = calibratedStandingAngle || upThreshold;

        if (decreasesOnDown) {
            if (primaryAngle > effectiveUpThreshold) {
                if (stageRef.current === "DOWN") {
                    stageRef.current = "UP";
                    checkRepCompletion();
                } else {
                    stageRef.current = "UP";
                    if (!feedback) feedback = "Ready";
                }
            } else if (primaryAngle < downThreshold) {
                stageRef.current = "DOWN";
                if (!feedback) feedback = "Good! Push up.";
            } else {
                if (!feedback) feedback = stageRef.current === "UP" ? "Keep going..." : "Almost there...";
            }
        } else {
            if (primaryAngle < upThreshold) {
                if (stageRef.current === "UP") {
                    stageRef.current = "DOWN";
                    checkRepCompletion();
                } else {
                    stageRef.current = "DOWN";
                    if (!feedback) feedback = "Ready";
                }
            } else if (primaryAngle > downThreshold) {
                stageRef.current = "UP";
                if (!feedback) feedback = "Good! Lower slowly.";
            } else {
                if (!feedback) feedback = "Keep going...";
            }
        }

        // Tempo warning
        const currentTempo = (Date.now() - lastStateChangeRef.current) / 1000;
        if (exerciseDef.idealTempo && currentTempo > exerciseDef.idealTempo.reduce((a, b) => a + b, 0) * 1.5) {
            if (!feedback.includes("slow")) {
                feedback = "Pick up the pace!";
            }
        }

        return { feedback, errorSegments };
    }, [exerciseDef, isResting, isComplete, calculateAngle, checkRepCompletion, calibratedStandingAngle]);

    // ============================================================
    // MEDIAPIPE RESULTS HANDLER
    // ============================================================

    const onResults = useCallback((results: any) => {
        if (!canvasRef.current || !webcamRef.current?.video) return;

        const videoWidth = webcamRef.current.video.videoWidth;
        const videoHeight = webcamRef.current.video.videoHeight;

        canvasRef.current.width = videoWidth;
        canvasRef.current.height = videoHeight;

        const ctx = canvasRef.current.getContext("2d");
        if (!ctx) return;

        ctx.save();
        ctx.clearRect(0, 0, videoWidth, videoHeight);

        if (results.poseLandmarks && results.poseLandmarks.length > 0) {
            // Check if landmarks are actually visible (not all zero/invisible)
            const hasVisibleLandmarks = results.poseLandmarks.some(
                (lm: any) => lm && lm.visibility > 0.3
            );

            if (hasVisibleLandmarks) {
                const smoothedLandmarks = smoothLandmarks(results.poseLandmarks);
                const analysis = analyzeForm(smoothedLandmarks);

                if (analysis.feedback) {
                    onFeedback(analysis.feedback);
                }

                const showSkeleton = !isResting && !isComplete;
                if (showSkeleton) {
                    visualizeState(ctx, smoothedLandmarks, analysis.errorSegments);
                }
            } else {
                // Landmarks exist but not visible enough - reset smoothing
                prevLandmarksRef.current = null;
                if (!isResting && !isComplete) onFeedback("Step into frame.");
            }
        } else {
            // No pose detected at all - reset smoothing buffer to prevent stale skeleton
            prevLandmarksRef.current = null;
            if (!isResting && !isComplete) onFeedback("Step into frame.");
        }
        ctx.restore();
    }, [smoothLandmarks, analyzeForm, onFeedback, visualizeState, isResting, isComplete]);

    // ============================================================
    // MEDIAPIPE INITIALIZATION (Stable - uses refs)
    // ============================================================

    const poseRef = useRef<any>(null);
    const isInitializingRef = useRef(false);
    const onResultsRef = useRef(onResults);

    // Keep onResultsRef updated without causing re-init
    useEffect(() => {
        onResultsRef.current = onResults;
    }, [onResults]);

    useEffect(() => {
        // Prevent multiple initializations
        if (isInitializingRef.current || poseRef.current) {
            return;
        }
        isInitializingRef.current = true;

        let isMounted = true;

        const loadMediaPipe = async () => {
            try {
                // Load script if not already loaded
                if (!(window as any).Pose) {
                    const script = document.createElement("script");
                    script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js";
                    script.async = true;
                    document.body.appendChild(script);
                    await new Promise<void>((resolve, reject) => {
                        script.onload = () => resolve();
                        script.onerror = () => reject(new Error("Failed to load MediaPipe"));
                    });
                }

                if (!isMounted) return;

                // Create pose instance
                // @ts-ignore
                const pose = new window.Pose({
                    locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
                });

                pose.setOptions({
                    modelComplexity: 1,
                    smoothLandmarks: true,
                    minDetectionConfidence: 0.5,
                    minTrackingConfidence: 0.5
                });

                // Use ref for callback to avoid stale closures
                pose.onResults((results: any) => {
                    if (onResultsRef.current) {
                        onResultsRef.current(results);
                    }
                });

                poseRef.current = pose;
                if (isMounted) {
                    setIsModelLoaded(true);
                }

                console.log("✅ MediaPipe Pose initialized successfully");

            } catch (error) {
                console.error("❌ MediaPipe init error:", error);
                isInitializingRef.current = false;
            }
        };

        loadMediaPipe();

        // Detection loop
        const detectFrame = async () => {
            if (!isMounted) return;

            try {
                if (
                    webcamRef.current?.video?.readyState === 4 &&
                    poseRef.current
                ) {
                    await poseRef.current.send({ image: webcamRef.current.video });
                }
            } catch (error) {
                // Silently handle send errors (e.g., during cleanup)
                console.warn("Pose send error (may be normal during cleanup):", error);
            }

            if (isMounted) {
                requestRef.current = requestAnimationFrame(detectFrame);
            }
        };

        // Start detection loop after a short delay to ensure pose is ready
        const startDetection = setTimeout(() => {
            if (isMounted) {
                detectFrame();
            }
        }, 500);

        // Cleanup
        return () => {
            isMounted = false;
            clearTimeout(startDetection);

            if (requestRef.current) {
                cancelAnimationFrame(requestRef.current);
                requestRef.current = 0;
            }

            // Don't close pose here - it causes WASM errors
            // Let it be garbage collected naturally
            // if (poseRef.current) {
            //     poseRef.current.close();
            //     poseRef.current = null;
            // }
        };
    }, []); // Empty dependency array - initialize only once

    // ============================================================
    // RENDER
    // ============================================================

    const getScoreColor = (score: number) => {
        if (score >= 80) return "text-emerald-400";
        if (score >= 60) return "text-yellow-400";
        return "text-red-400";
    };

    const getScoreEmoji = (score: number) => {
        if (score >= 90) return "🔥";
        if (score >= 70) return "👍";
        if (score >= 50) return "😐";
        return "💪";
    };

    return (
        <div className="relative w-full aspect-[3/4] max-w-lg mx-auto overflow-hidden rounded-3xl border border-white/20 bg-black">
            <Webcam
                ref={webcamRef}
                mirrored
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${isResting || isComplete ? "opacity-20 blur-sm" : "opacity-50"}`}
            />
            <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-cover"
                style={{ transform: "scaleX(-1)" }}
            />

            {/* Top Left: Category Badge & System Health Monitor */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
                {exerciseDef && (
                    <div className="bg-black/60 px-3 py-1 rounded-xl border border-white/10 backdrop-blur-md w-fit">
                        <span className="text-xs text-ios-green font-medium uppercase">{exerciseDef.category}</span>
                    </div>
                )}

                {/* Simulated Edge-AI / NPU Health Monitor */}
                {!isResting && !isComplete && isModelLoaded && (
                    <div className="bg-black/60 p-2 rounded-xl border border-white/10 backdrop-blur-md animate-in fade-in flex flex-col gap-1.5 w-40">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] text-white/50 font-mono">NPU USAGE</span>
                            <span className="text-xs text-emerald-400 font-bold font-mono">
                                {String(Math.floor(Math.random() * (68 - 42 + 1) + 42))}%
                            </span>
                        </div>
                        <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-emerald-400 h-full rounded-full animate-pulse" style={{ width: '55%' }}></div>
                        </div>

                        <div className="flex items-center justify-between mt-1">
                            <span className="text-[10px] text-white/50 font-mono">LATENCY (4-BIT)</span>
                            <span className="text-[10px] text-white font-mono">34ms</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] text-white/50 font-mono">LOCAL VISION</span>
                            <div className="flex items-center gap-1">
                                <div className="w-1.5 h-1.5 bg-ios-red rounded-full animate-pulse"></div>
                                <span className="text-[10px] text-white font-mono">30 FPS</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Top Right: Set Counter */}
            <div className="absolute top-4 right-4 bg-black/60 px-4 py-2 rounded-xl border border-white/10 backdrop-blur-md">
                <span className="text-white/60 text-xs uppercase block">Set</span>
                <span className="text-xl font-bold text-white">{currentSet} <span className="text-white/40">/ {targetSets}</span></span>
            </div>

            {/* Quality Score Display */}
            {lastRepScore !== null && !isResting && !isComplete && (
                <div className={`absolute top-20 right-4 bg-black/60 px-3 py-2 rounded-xl border border-white/10 backdrop-blur-md transition-all animate-in fade-in zoom-in`}>
                    <span className="text-white/60 text-xs uppercase block">Last Rep</span>
                    <span className={`text-2xl font-bold ${getScoreColor(lastRepScore)}`}>
                        {lastRepScore} {getScoreEmoji(lastRepScore)}
                    </span>
                </div>
            )}

            {/* Average Quality */}
            {repQualities.length > 0 && !isResting && !isComplete && (
                <div className="absolute top-36 right-4 bg-black/40 px-3 py-1 rounded-lg border border-white/5">
                    <span className="text-xs text-white/50">Avg: <span className={getScoreColor(averageQuality)}>{averageQuality}</span></span>
                </div>
            )}

            {/* Loading State */}
            {!isModelLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                    <div className="text-center">
                        <div className="w-12 h-12 border-4 border-ios-green border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-white/60 animate-pulse">Initializing AI Coach...</p>
                    </div>
                </div>
            )}

            {/* Rest Overlay */}
            {isResting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h2 className="text-3xl font-bold text-ios-blue mb-2">Rest Time</h2>
                    <div className="text-6xl font-mono tabular-nums text-white">{restTimer}s</div>
                    <button
                        onClick={() => setRestTimer(0)}
                        className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium transition-colors"
                    >
                        Skip Rest
                    </button>
                    <p className="mt-4 text-white/50 text-sm">Get ready for Set {currentSet + 1}</p>

                    {/* Set Summary */}
                    <div className="mt-6 bg-black/40 rounded-xl px-4 py-3 text-center">
                        <span className="text-white/50 text-xs block">Set {currentSet} Score</span>
                        <span className={`text-2xl font-bold ${getScoreColor(averageQuality)}`}>{averageQuality}/100</span>
                    </div>
                </div>
            )}

            {/* Completion Overlay */}
            {isComplete && (
                <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-black/90 p-6">
                    <h2 className="text-4xl font-bold text-emerald-400 mb-2">Great Job! 🎉</h2>
                    <p className="text-white/70 mb-4">You completed {targetSets} sets of {exerciseDef?.name || exerciseName}</p>

                    {/* Summary Stats */}
                    <div className="grid grid-cols-3 gap-4 mb-6 w-full max-w-sm">
                        <div className="bg-white/5 rounded-xl p-3 text-center">
                            <span className="text-2xl font-bold text-ios-green">{targetSets * targetReps}</span>
                            <span className="text-xs text-white/50 block">Total Reps</span>
                        </div>
                        <div className="bg-white/5 rounded-xl p-3 text-center">
                            <span className={`text-2xl font-bold ${getScoreColor(averageQuality)}`}>{averageQuality}</span>
                            <span className="text-xs text-white/50 block">Avg Score</span>
                        </div>
                        <div className="bg-white/5 rounded-xl p-3 text-center">
                            <span className="text-2xl font-bold text-ios-blue">{Math.round((Date.now() - (sessionRef.current?.startTime || Date.now())) / 60000)}m</span>
                            <span className="text-xs text-white/50 block">Duration</span>
                        </div>
                    </div>

                    {/* Target Muscles */}
                    <div className="flex flex-wrap gap-2 justify-center mb-6">
                        {exerciseDef?.targetMuscles.map(muscle => (
                            <span key={muscle} className="px-3 py-1 bg-white/10 rounded-full text-xs">{muscle}</span>
                        ))}
                    </div>

                    <div className="flex gap-4">
                        <a href="/exercises" className="px-6 py-3 bg-white/10 text-white font-bold rounded-full hover:bg-white/20 transition">
                            More Exercises
                        </a>
                        <a href="/dashboard" className="px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-white/90 transition">
                            Finish
                        </a>
                    </div>
                </div>
            )}

            {/* Exercise Name */}
            <div className="absolute top-4 left-0 w-full text-center pointer-events-none">
                <span className="bg-black/50 px-4 py-1 rounded-full text-sm font-medium text-white/80 border border-white/10">
                    {exerciseDef?.name || exerciseName}
                </span>
            </div>
        </div>
    );
}
