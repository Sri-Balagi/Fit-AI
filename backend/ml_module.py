import json
import re
from user_modulemain import get_user

# --- 1. Safety Configuration (The "Filter") ---
# Maps Injury -> List of Keywords to AVOID
FORBIDDEN_MAP = {
    "Lower Back Pain": ["deadlift", "barbell squat", "bent over row", "good morning", "kettlebell swing", "overhead press", "rack pull"],
    "Bad Knees": ["barbell squat", "lunge", "jump", "box jump", "leg extension", "pistol squat", "bulgarian split squat", "sprint"],
    "Shoulder Impingement": ["overhead press", "military press", "dip", "upright row", "behind the neck", "bench press", "fly"],
    "Kyphosis": ["shoulder press", "chest fly", "crunch", "sit up"],
    "Lordosis": ["overhead press", "superman", "back extension"]
}

# Maps Forbidden Keyword -> Safe Alternative
SAFE_ALTERNATIVES = {
    "barbell squat": "Leg Press",
    "deadlift": "Glute Bridge",
    "bent over row": "Chest Supported Row",
    "good morning": "Leg Curl",
    "kettlebell swing": "Cable Pull Through",
    "overhead press": "Lateral Raise",
    "rack pull": "Lat Pulldown",
    "lunge": "Step Up",
    "jump": "Calf Raise",
    "box jump": "Step Up",
    "leg extension": "Goblet Squat (Light)",
    "pistol squat": "Leg Press",
    "bulgarian split squat": "Leg Press",
    "sprint": "Cycling",
    "military press": "Lateral Raise",
    "dip": "Tricep Pushdown",
    "upright row": "Lateral Raise",
    "behind the neck": "Face Pull",
    "bench press": "Floor Press",
    "fly": "Cable Crossover",
    "crunch": "Plank",
    "sit up": "Plank",
    "superman": "Bird Dog",
    "back extension": "Bird Dog"
}

# Maps Muscle Group -> List of Safe Substitutes
EXERCISE_SUBSTITUTES = {
    "Chest": ["Pushups", "Dumbbell Press", "Chest Fly (Cable)", "Bench Press (Machine)", "Incline Press"],
    "Back": ["Lat Pulldown", "Seated Row", "Face Pulls", "Dumbbell Row", "Pullups (Assisted)"],
    "Legs": ["Goblet Squat", "Leg Press", "Lunge (Bodyweight)", "Hamstring Curl", "Calf Raises"],
    "Shoulders": ["Lateral Raise", "Front Raise", "Reverse Fly", "Shoulder Press (Machine)"],
    "Core": ["Plank", "Dead Bug", "Bird Dog", "Crunch (Ball)", "Leg Raise"],
    "Full Body": ["Burpee (Low Impact)", "Kettlebell Swing (Light)", "Mountain Climber", "Jumping Jack"]
}

def get_safe_substitutes(muscle_group, current_exercise, user_injuries, llm):
    """
    Returns a list of safe alternative exercises for a given muscle group using the local LLM.
    Returns: List[Dict{"name": str, "sets_reps": str}]
    """
    if not llm:
        return []
        
    try:
        # Better prompt for structured data
        prompt = (
            f"Below is an instruction that describes a task, paired with an input that provides further context. Write a response that appropriately completes the request.\n\n"
            f"### Instruction:\n"
            f"You are a master personal trainer. Provide 5 alternative exercises that target the '{muscle_group}' muscle group "
            f"as a substitute for '{current_exercise}'. Each substitute must have appropriate 'name' and 'sets_reps' for similar intensity.\n\n"
            f"### Input:\n"
            f"Muscle: {muscle_group}, Original Exercise: {current_exercise}, Injuries: {user_injuries}\n\n"
            f"### Response:\n["
        )
        
        print(f"DEBUG: Generating substitutes for {current_exercise}...")
        output = llm(prompt, stop=["]", "### Input:", "### Instruction:"], max_tokens=300)
        
        text = output['choices'][0]['text']
        # Ensure we have the full JSON array
        if not text.strip().startswith('['):
            text = "[" + text
        if not text.strip().endswith(']'):
            text = text + "]"
        
        # Clean up potential leading/trailing text
        start = text.find('[')
        end = text.rfind(']') + 1
        if start != -1 and end != -1:
            json_str = text[start:end]
            candidates = json.loads(json_str)
        else:
            print(f"DEBUG: Could not find JSON in LLM output: {text}")
            candidates = []

    except Exception as e:
        print(f"LLM Sub Error: {e}")
        candidates = []

    def format_sets_reps(text):
        if not text: return "3 sets of 12 reps"
        # Match pattern "3x12" or "3 x 12"
        match = re.search(r'(\d+)\s*x\s*(\d+)', text, re.IGNORECASE)
        if match:
             return f"{match.group(1)} sets of {match.group(2)} reps"
        return text

    # Map if candidates is a list of strings
    formatted_candidates = []
    for c in candidates:
        if isinstance(c, str):
            formatted_candidates.append({"name": c, "sets_reps": "3 sets of 12 reps"}) # Fallback
        elif isinstance(c, dict):
            # Ensure keys
            name = c.get('name') or c.get('exercise_name') or c.get('title')
            raw_sets_reps = c.get('sets_reps') or "3 sets of 12 reps"
            sets_reps = format_sets_reps(raw_sets_reps)
            
            if name:
                formatted_candidates.append({"name": name, "sets_reps": sets_reps})

    # Filter out current exercise
    formatted_candidates = [ex for ex in formatted_candidates if ex['name'].lower() not in current_exercise.lower()]
    
    # Apply Safety Filter
    safe_options = []
    injury_list = [i.strip() for i in (user_injuries or "").split(",") if i.strip()]
    
    for item in formatted_candidates:
        is_safe = True
        name_lower = item['name'].lower()
        if injury_list:
            for injury in injury_list:
                forbidden = FORBIDDEN_MAP.get(injury, [])
                for keyword in forbidden:
                    if keyword in name_lower:
                        is_safe = False
                        break
                if not is_safe: break
        
        if is_safe:
            safe_options.append(item)
            
    print(f"DEBUG: Found {len(safe_options)} safe substitutes.")
    return safe_options

def validate_and_sanitize_plan(plan_data, user_injuries):
    """
    Scans the generated plan for exercises contraindicated by the user's injuries.
    If found, replaces them with safe alternatives.
    Returns the sanitized plan.
    """
    if not user_injuries or user_injuries == "None":
        return plan_data

    # Normalize injuries list (handle comma strings)
    injury_list = [i.strip() for i in user_injuries.split(",") if i.strip()]
    
    sanitized_plan = []
    
    for exercise in plan_data:
        original_name = exercise.get('exercise_name', 'Unknown')
        name_lower = original_name.lower()
        is_safe = True
        reason = ""
        replacement = ""

        for injury in injury_list:
            # Check against forbidden map
            forbidden_keywords = FORBIDDEN_MAP.get(injury, [])
            for keyword in forbidden_keywords:
                if keyword in name_lower:
                    is_safe = False
                    reason = f"Unsafe for {injury}"
                    # Find alternative
                    # Try exact keyword match first, else generic fallback
                    replacement = SAFE_ALTERNATIVES.get(keyword, "Machine Variant (Safe)")
                    break
            if not is_safe:
                break
        
        if is_safe:
            sanitized_plan.append(exercise)
        else:
            print(f"⚠️ SAFETY FILTER: Replaced '{original_name}' with '{replacement}' ({reason})")
            exercise['exercise_name'] = replacement
            # Optionally add a note
            exercise['notes'] = f"substituted for safety ({reason})"
            sanitized_plan.append(exercise)
            
    return sanitized_plan

def generate_exercise_plan(db, cursor, user_id, muscle_targets, llm, feedback=None):
    user_data = get_user(cursor, user_id)
    if not user_data:
        print("Could not retrieve user data.")
        return None

    try:
        # Prompt construction (Simple, proven in audit)
        prompt = (
            f"Below is an instruction that describes a task, paired with an input that provides further context. Write a response that appropriately completes the request.\n\n"
            f"### Instruction:\n"
            f"You are an expert personal trainer. Generate a detailed, JSON-formatted workout plan based on the user profile.\n\n"
            f"### Input:\n"
            f"{json.dumps(user_data, default=str)}\n\n"
            f"### Response:\n"
        )
        
        if feedback:
             # Inject feedback into input or new instruction if needed
             prompt = prompt.replace("### Input:", f"### Feedback:\n{feedback}\n\n### Input:")

        # Local Inference
        print("🤖 Generating Plan via Local Model...")
        output = llm(
            prompt,
            max_tokens=2048,
            stop=["### Input:", "<|end_of_text|>"],
            echo=False
        )
        
        content = output['choices'][0]['text']
        print(f"DEBUG LLM OUTPUT: {content}") # Debug print
        
        # Parse JSON
        try:
            start_list = content.find('[')
            start_dict = content.find('{')
            
            # Decide if it's a list or dict based on which comes first
            is_dict = False
            if start_dict != -1 and (start_list == -1 or start_dict < start_list):
                is_dict = True
            elif start_list != -1:
                is_dict = False
            else:
                # No JSON found
                print("No JSON brackets found.")
                return None

            if is_dict:
                end_dict = content.rfind('}') + 1
                json_str = content[start_dict:end_dict]
            else:
                end_list = content.rfind(']') + 1
                json_str = content[start_list:end_list]
                
            plan_data = json.loads(json_str)

        except json.JSONDecodeError as e:
            print(f"JSON Decode Error: {e}")
            print(f"Raw Content: {content}")
            return None
        
        # Smart Helper to find the ACTUAL exercise list
        def find_exercise_list(data):
            # Case 1: It's a list of exercises directly
            if isinstance(data, list):
                if len(data) > 0 and isinstance(data[0], dict):
                    # Check if it looks like an exercise (has name or day)
                    if 'exercise_name' in data[0] or 'name' in data[0] or 'exercises' in data[0]:
                        return data
                elif len(data) == 0:
                    return []
            
            # Case 2: It's a dict, might contain 'plan', 'workouts', 'days', etc.
            if isinstance(data, dict):
                # Check known keys first
                for key in ['plan', 'workouts', 'days', 'exercises', 'weekly_plan']:
                    if key in data and isinstance(data[key], list):
                        return find_exercise_list(data[key])
                
                # Recursive search
                for k, v in data.items():
                    res = find_exercise_list(v)
                    if res: return res
            
            return None

        found_structure = find_exercise_list(plan_data)
        
        if not found_structure:
             print("Could not find exercise list in JSON output")
             return None

        # FLATTEN logic: The model often returns {"day": "Monday", "exercises": [...]}
        # We need a flat list of {"day_of_week": "...", "exercise_name": "...", ...}
        final_flat_plan = []
        
        def flatten_day(item, current_day="Unknown Day"):
            # If item represents a Day/Workout object
            day_val = item.get('day') or item.get('day_of_week') or current_day
            
            # If it has a nested 'exercises' list
            if 'exercises' in item and isinstance(item['exercises'], list):
                for ex in item['exercises']:
                    # ex is the exercise dict
                    # Map 'name' to 'exercise_name'
                    if 'name' in ex: ex['exercise_name'] = ex.pop('name')
                    if 'sets' in ex and 'reps' in ex: ex['sets_reps'] = f"{ex['sets']} sets x {ex['reps']} reps"
                    
                    ex['day_of_week'] = day_val
                    final_flat_plan.append(ex)
            # Else if it looks like an exercise itself
            elif 'exercise_name' in item or 'name' in item:
                 if 'name' in item: item['exercise_name'] = item.pop('name')
                 if 'day_of_week' not in item: item['day_of_week'] = day_val
                 final_flat_plan.append(item)

        # Iterate through the found structure
        for entry in found_structure:
            flatten_day(entry)
            
        print(f"DEBUG FLATTENED PLAN (First 1): {final_flat_plan[:1]}")

        # --- APPLY SAFETY FILTER ---
        print("🛡️ Running Safety Audit on Generated Plan...")
        final_plan = validate_and_sanitize_plan(final_flat_plan, user_data.get('injuries'))
        
        # Save to DB
        cursor.execute("DELETE FROM exercise_plans WHERE user_id = ?", (user_id,))
        for exercise in final_plan:
            sql = "INSERT INTO exercise_plans (user_id, day_of_week, muscle_group, exercise_name, sets_reps) VALUES (?, ?, ?, ?, ?)"
            val = (user_id, exercise.get('day_of_week'), exercise.get('muscle_group'), exercise.get('exercise_name'), exercise.get('sets_reps'))
            cursor.execute(sql, val)
        
        db.commit()
        return final_plan

    except Exception as e:
        print(f"Error generating exercise plan: {e}")
        db.rollback()
        return None

def get_current_exercise_plan(cursor, user_id):
    cursor.execute("SELECT plan_id, day_of_week, muscle_group, exercise_name, sets_reps FROM exercise_plans WHERE user_id = ? ORDER BY day_of_week", (user_id,))
    plan_details = cursor.fetchall()
    return [{
        "id": row[0],  # plan_id from DB
        "day_of_week": row[1],
        "muscle_group": row[2],
        "exercise_name": row[3],
        "sets_reps": row[4]
    } for row in plan_details]

def generate_diet_plan(db, cursor, user_id, plan_duration, plan_style, llm, feedback=None):
    user_data = get_user(cursor, user_id)
    if not user_data:
        return None

    try:
        cuisine = user_data.get('cuisine_preference', 'Any')
        cuisine_instruction = f"All meals MUST be strictly {cuisine} cuisine." if cuisine != 'Any' else ""
        
        # Optimize Input Context (Save Tokens)
        diet_context = {
            "age": user_data.get('age'),
            "gender": user_data.get('gender'),
            "weight": user_data.get('weight'),
            "goal": user_data.get('personal_goal'),
            "diet": user_data.get('diet_preference'),
            "cuisine": cuisine,
            "allergies": user_data.get('food_allergies'),
            "dislikes": user_data.get('disliked_foods'),
            "activity": user_data.get('activity_level')
        }

        prompt = (
            f"Below is an instruction that describes a task, paired with an input that provides further context. Write a response that appropriately completes the request.\n\n"
            f"### Instruction:\n"
            f"Act as an expert nutritionist. Create a {plan_style} diet JSON array for {plan_duration} days.\n"
            f"{cuisine_instruction}\n"
            f"Each object keys: 'day_number', 'meal_type', 'meal_description', 'calories', 'protein_g', 'carbs_g', 'fats_g', 'ingredients' (string list), 'benefits'.\n"
            f"Output ONLY valid JSON.\n\n"
            f"### Input:\n"
            f"{json.dumps(diet_context, default=str)}\n\n"
            f"### Response:\n"
        )

        print("apple Generating Diet via Local Model...")
        output = llm(
            prompt,
            max_tokens=2048,
            stop=["### Input:", "<|end_of_text|>"],
            echo=False
        )
        
        content = output['choices'][0]['text']
        
        try:
            start = content.find('[')
            end = content.rfind(']') + 1
            if start != -1 and end != -1:
                json_str = content[start:end]
                plan_data = json.loads(json_str)
            else:
                plan_data = json.loads(content)
        except json.JSONDecodeError:
            print("JSON Decode Error in Diet Plan")
            return None

        # Helper to find list
        def find_list(data):
            if isinstance(data, list):
                return data
            if isinstance(data, dict):
                for k, v in data.items():
                    res = find_list(v)
                    if res: return res
            return None
            
        final_plan = find_list(plan_data)
        if not final_plan:
            return None

        cursor.execute("DELETE FROM diet_plans WHERE user_id = ?", (user_id,))
        for meal in final_plan:
            ingredients_str = ", ".join(meal.get('ingredients', [])) if isinstance(meal.get('ingredients'), list) else meal.get('ingredients', '')
            
            sql = "INSERT INTO diet_plans (user_id, day_number, meal_type, meal_description, calories, protein_g, carbs_g, fats_g, ingredients, benefits) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            val = (
                user_id, 
                meal.get('day_number'), 
                meal.get('meal_type'), 
                meal.get('meal_description'), 
                meal.get('calories'), 
                meal.get('protein_g'),
                meal.get('carbs_g', 0),
                meal.get('fats_g', 0),
                ingredients_str,
                meal.get('benefits', '')
            )
            cursor.execute(sql, val)
        
        db.commit()
        return final_plan

    except Exception as e:
        print(f"Error generating diet plan: {e}")
        db.rollback()
        return None

def get_current_diet_plan(cursor, user_id):
    """Retrieves the current diet plan for a user."""
    cursor.execute("SELECT day_number, meal_type, meal_description, calories, protein_g, carbs_g, fats_g, ingredients, benefits FROM diet_plans WHERE user_id = ? ORDER BY day_number, meal_type", (user_id,))
    plan_details = cursor.fetchall()
    return [{
        "day_number": row[0],
        "meal_type": row[1],
        "meal_description": row[2],
        "calories": row[3],
        "protein_g": row[4],
        "carbs_g": row[5],
        "fats_g": row[6],
        "ingredients": row[7].split(", ") if row[7] else [],
        "benefits": row[8]
    } for row in plan_details]

def get_meal_substitutes(meal_name, meal_type, calories, macros, user_preferences, llm):
    """
    Generates substitute meals using the LLM.
    """
    if not llm:
        return []

    prompt = (
        f"### Instruction:\n"
        f"Provide 3 alternative {meal_type} options to replace '{meal_name}' ({calories} kcal).\n"
        f"User Preferences: {user_preferences}\n"
        f"Target Macros: {macros}\n"
        f"Output ONLY a valid JSON array of objects with keys: 'name', 'description', 'calories', 'protein', 'ingredients' (string).\n\n"
        f"### Response:\n["
    )

    try:
        output = llm(prompt, stop=["]", "### Input:"], max_tokens=300)
        text = output['choices'][0]['text']
        if not text.strip().startswith('['): text = "[" + text
        if not text.strip().endswith(']'): text = text + "]"
        
        start = text.find('[')
        end = text.rfind(']') + 1
        return json.loads(text[start:end]) if start != -1 and end != -1 else []
    except Exception as e:
        print(f"Diet Swap Error: {e}")
        return []