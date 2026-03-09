"use client";

import { useRef, useMemo, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

function AnimatedFloor() {
    const gridRef = useRef<THREE.GridHelper>(null);
    useFrame((state) => {
        if (gridRef.current) {
            gridRef.current.position.z = (state.clock.elapsedTime * 0.1) % 1;
        }
    });
    return <gridHelper ref={gridRef} args={[10, 20, "#1a4a3a", "#0d2d24"]} position={[0, 0, 0]} />;
}

// ============================================================
// GLB MODEL LOADER (External FBX Animations)
// ============================================================

const EXERCISE_TO_GLB: Record<string, string> = {
    "squat": "Air Squat Bent Arms.glb",
    "bicycle crunch": "Bicycle Crunch.glb",
    "circle crunch": "Circle Crunch.glb",
    "crunch": "Bicycle Crunch.glb",
    "burpee": "Burpee.glb",
    "push-up": "Push Up To Idle.glb",
    "pushup": "Push Up To Idle.glb",
    "jumping jack": "Jumping Jacks.glb",
    "jumping jacks": "Jumping Jacks.glb",
    "pistol": "Pistol.glb",
    "pistol squat": "Pistol.glb",
    "plank": "Plank.glb",
    "situp": "Situps.glb",
    "sit-up": "Situps.glb"
};

function tryFindGLB(exercise: string): string {
    const lower = exercise.toLowerCase();
    if (EXERCISE_TO_GLB[lower]) return EXERCISE_TO_GLB[lower];

    for (const key of Object.keys(EXERCISE_TO_GLB)) {
        if (lower.includes(key) || key.includes(lower.split(' ')[0])) {
            return EXERCISE_TO_GLB[key];
        }
    }

    // Always fall back to the generic model provided by the user
    return "fall_back.glb";
}

function AnimatedGLB({ url }: { url: string }) {
    const safeUrl = encodeURI(`/models/${url}`);
    const { scene, animations } = useGLTF(safeUrl);
    const { ref, actions, names } = useAnimations(animations, scene);

    useEffect(() => {
        if (actions && names.length > 0) {
            const action = actions[names[0]];
            if (action) {
                // Play and loop the primary FBX animation track
                action.reset().fadeIn(0.5).play();
            }
        }
    }, [actions, names, safeUrl]);

    // Apply Biomechanical / Neon Theme and Auto-Scale
    useEffect(() => {
        if (!scene) return;

        // Auto-scale model height to 1.8 units (meters)
        const box = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3();
        box.getSize(size);

        if (size.y > 0 && Math.abs(size.y - 1.8) > 0.1) {
            const targetScale = 1.8 / size.y;
            scene.scale.setScalar(targetScale);
        }

        // Ensure feet touch the ground plane (Y=0)
        const updatedBox = new THREE.Box3().setFromObject(scene);
        scene.position.y = -updatedBox.min.y;

        scene.traverse((child: any) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.material = new THREE.MeshStandardMaterial({
                    color: "#00d4aa", // Neon Cyan/Green
                    metalness: 0.3,
                    roughness: 0.4,
                });
            }
        });
    }, [scene]);

    return <primitive key={safeUrl} ref={ref} object={scene} />;
}

// Pre-Load models if necessary
useGLTF.preload("/models/fall_back.glb");

// ============================================================
// MAIN EXPORT
// ============================================================

interface Props {
    exerciseName: string;
    className?: string;
}

export default function ExerciseModel3D({ exerciseName, className = "" }: Props) {
    const glbFile = useMemo(() => tryFindGLB(exerciseName), [exerciseName]);

    return (
        <div className={`relative w-full h-full bg-gradient-to-b from-[#0a1a14] to-[#050d0a] rounded-2xl overflow-hidden ${className}`}>
            <div className="absolute top-4 left-4 z-10 px-3 py-1.5 bg-black/60 backdrop-blur-sm rounded-lg border border-white/10">
                <span className="text-xs font-bold text-[#00d4aa] uppercase tracking-wider">
                    3D Reference: {exerciseName}
                </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-10 text-center">
                <span className="text-xs text-white/40">
                    Drag to rotate • Scroll to zoom • Follow the form
                </span>
            </div>

            <Canvas camera={{ position: [2, 1.5, 2.5], fov: 45 }} shadows dpr={[1, 2]}>
                <ambientLight intensity={0.4} />
                <directionalLight position={[3, 5, 3]} intensity={1.5} castShadow />
                <pointLight position={[-3, 2, -2]} intensity={0.3} color="#00ffaa" />
                <pointLight position={[3, 2, 2]} intensity={0.2} color="#0088ff" />

                <Environment preset="night" />
                <fog attach="fog" args={["#050d0a", 3, 10]} />

                <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={6} blur={2} far={3} />
                <AnimatedFloor />

                <Suspense fallback={null}>
                    <AnimatedGLB url={glbFile} />
                </Suspense>

                <OrbitControls
                    enablePan={false}
                    minDistance={1.5}
                    maxDistance={5}
                    minPolarAngle={Math.PI / 6}
                    maxPolarAngle={Math.PI / 2}
                    autoRotate
                    autoRotateSpeed={0.5}
                    target={[0, 0.7, 0]}
                />
            </Canvas>
        </div>
    );
}
