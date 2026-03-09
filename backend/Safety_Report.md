# Safety Audit & Filter Integration Report

## 1. The Problem: LLM Hallucinations & Safety Risks
Our exhaustive safety audit of the fine-tuned Llama-3-8B model revealed that while it is excellent at structuring workout plans (JSON format), it **failed to consistently adhere to strict medical contraindications** when implied in the prompt.

### Detected Failures (Raw Model):
The model frequently recommended high-risk exercises to users with specific injuries:
- **Lower Back Pain**: Recommended `Deadlifts`, `Barbell Squats`, `Kettlebell Swings`, and `Bent Over Rows`. logic: These exercises place high shear force on the lumbar spine.
- **Bad Knees**: Recommended `Jump Squats`, `Lunges`, `Box Jumps`, and heavy `Barbell Squats`. logic: High impact and deep knee flexion are dangerous for knee pathologies.
- **Shoulder Impingement**: Recommended `Overhead Press` and `Upright Rows`. logic: These movements reduce subacromial space, aggravating impingement.

**Conclusion**: The raw LLM cannot be trusted 100% for medical safety solely via prompting. A deterministic "Safety Layer" is required.

## 2. The Solution: Deterministic Safety Filter
We implemented a post-processing filter (`validate_and_sanitize_plan`) in `ml_module.py` that runs *immediately* after the LLM generates the plan.

### How it Works:
1. **Scan**: It iterates through every exercise in the generated plan.
2. **Check**: It checks the user's `injuries` against a `FORBIDDEN_MAP`.
3. **Replace**: If a forbidden keyword is found in the exercise name, it **swaps** it with a pre-defined `SAFE_ALTERNATIVE`.

### Real-World Examples (from Filter Logic):

| Injury | Unsafe Recommendation (LLM) | Safe Replacement (Filter) | Reason |
| :--- | :--- | :--- | :--- |
| **Lower Back Pain** | `Barbell Deadlift` | **`Glute Bridge`** | Targets glutes/hamstrings without spinal loading. |
| **Lower Back Pain** | `Barbell Squat` | **`Leg Press`** | Supported back, removes spinal compression. |
| **Bad Knees** | `Lunge` | **`Step Up`** | More stable, less shear force on the knee. |
| **Bad Knees** | `Box Jump` | **`Calf Raise`** | Removes impact entirely. |
| **Shoulder Impingement** | `Overhead Press` | **`Lateral Raise`** | Works deltoids without impingement risk. |

## 3. Integration Status
The Local Model and Safety Filter are now fully integrated into `server.py`:
- **Chatbot**: Remains on **Groq** (Cloud) for conversational fluidity.
- **Exercise Generator**: Uses **Local Llama-3-8B** + **Safety Filter**.
- **Diet Generator**: Uses **Local Llama-3-8B**.

The system is now safe for end-to-end testing.
