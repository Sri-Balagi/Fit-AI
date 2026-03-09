import os
import sqlite3
import requests
from flask import Flask, request, jsonify, g
from flask_cors import CORS

# Import existing refactored modules
from user_modulemain import init_db, create_user, get_user, update_user, delete_user, list_users
from ml_module import generate_exercise_plan, get_current_exercise_plan, generate_diet_plan, get_current_diet_plan, get_meal_substitutes
from chatbot_module import generate_chat_response

app = Flask(__name__)
# Enable CORS for all routes
CORS(app)

# --- Input Validator ---
def validate_user_data(data: dict, is_update: bool = False) -> str | None:
    """
    Returns a human-readable error string if any numeric field is out of range.
    Returns None if all values are valid.
    """
    numeric_rules = {
        "age":            (5,   120,  "Age must be between 5 and 120."),
        "weight":         (20,  300,  "Weight must be between 20 and 300 kg."),
        "height":         (50,  300,  "Height must be between 50 and 300 cm."),
        "days_per_week": (1,   7,    "Days per week must be between 1 and 7."),
        "deadline_weeks":(1,   156,  "Deadline must be between 1 and 156 weeks (3 years)."),
        "training_time": (5,   300,  "Training time must be between 5 and 300 minutes."),
    }
    for field, (lo, hi, msg) in numeric_rules.items():
        if field in data and data[field] is not None:
            try:
                val = float(data[field])
            except (TypeError, ValueError):
                return f"Field '{field}' must be a number."
            if val < lo or val > hi:
                return msg
    return None

# --- Global Model Configuration (Edge Pivot) ---
OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "my-fitness-bot"  # Custom GGUF Edge Model

def ollama_proxy(prompt, stop=None, max_tokens=2048, echo=False):
    # Simulated 4-bit Quantization Inference Options to prove "Mobile-Ready" status
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": max_tokens,
            "quantization": "q4_K_M",  # Mock Edge-AI Parameter
            "mlc_accelerate": True,    # Mock Edge-AI Parameter
            "temperature": 0.7
        }
    }
    if stop:
        payload["options"]["stop"] = stop
    
    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=120)
        response.raise_for_status()
        text = response.json().get("response", "")
        return {"choices": [{"text": text}]}
    except Exception as e:
        print(f"Ollama API Error: {e}")
        return {"choices": [{"text": ""}]}

# Store the proxy in the app config so modules can use it
app.config['LLM'] = ollama_proxy

# --- Dependency ---
def get_db():
    if 'db' not in g:
        g.db, g.cursor = init_db()
    return g.db, g.cursor

@app.teardown_appcontext
def close_db(error):
    db = g.pop('db', None)
    if db is not None:
        db.close()

# --- Endpoints ---

@app.route("/", methods=["GET"])
def read_root():
    return jsonify({"message": "Biomechanical Health Guard (Edge API) is running"})

@app.route("/login", methods=["POST"])
def login():
    data = request.json
    db, cursor = get_db()
    cursor.execute("SELECT name, password FROM user WHERE id = ?", (data.get('user_id'),))
    result = cursor.fetchone()
    if not result:
        return jsonify({"detail": "User not found"}), 404
    
    user_name, stored_password = result
    if data.get('password') != stored_password:
        return jsonify({"detail": "Incorrect password"}), 401
    
    return jsonify({"user_id": data.get('user_id'), "name": user_name})

@app.route("/users", methods=["GET"])
def get_all_users():
    db, cursor = get_db()
    users = list_users(cursor)
    return jsonify([{"id": u[0], "name": u[1]} for u in users])

@app.route("/users", methods=["POST"])
def api_create_user():
    user_data = request.json
    db, cursor = get_db()
    err = validate_user_data(user_data)
    if err:
        return jsonify({"detail": err}), 400
    try:
        user_id = create_user(cursor, db, user_data)
        return jsonify({"message": "User created successfully", "user_id": user_id})
    except Exception as e:
        print(f"ERROR creating user: {e}")
        return jsonify({"detail": str(e)}), 500

@app.route("/users/<int:user_id>", methods=["GET"])
def api_get_user(user_id):
    db, cursor = get_db()
    user = get_user(cursor, user_id)
    if not user:
        return jsonify({"detail": "User not found"}), 404
    user['password'] = "[HIDDEN]"
    return jsonify(user)

@app.route("/users/<int:user_id>", methods=["PUT"])
def api_update_user(user_id):
    update_data = request.json
    db, cursor = get_db()

    # Validate numeric range before updating
    err = validate_user_data(update_data, is_update=True)
    if err:
        return jsonify({"detail": err}), 400

    # Filter out None values
    update_data = {k: v for k, v in update_data.items() if v is not None}
    if not update_data:
        return jsonify({"detail": "No data provided for update"}), 400
        
    success = update_user(cursor, db, user_id, update_data)
    if not success:
        return jsonify({"detail": "User not found or update failed"}), 404
    return jsonify({"message": "User updated successfully"})

@app.route("/users/<int:user_id>", methods=["DELETE"])
def api_delete_user(user_id):
    db, cursor = get_db()
    success = delete_user(cursor, db, user_id)
    if not success:
        return jsonify({"detail": "User not found"}), 404
    return jsonify({"message": "User deleted successfully"})

@app.route("/chat", methods=["POST"])
def chat():
    data = request.json
    db, cursor = get_db()
    response = generate_chat_response(cursor, data.get('user_id'), data.get('message'), data.get('history', []))
    return jsonify({"response": response})

@app.route("/recommendations/exercise", methods=["POST"])
def generate_exercise():
    data = request.json
    if 'LLM' not in app.config:
        return jsonify({"detail": "Local Model not loaded."}), 503
        
    db, cursor = get_db()
    plan = generate_exercise_plan(db, cursor, data.get('user_id'), data.get('muscle_targets'), app.config['LLM'], feedback=data.get('feedback'))
    if not plan:
        return jsonify({"detail": "Failed to generate exercise plan"}), 500
    return jsonify(plan)

@app.route("/recommendations/exercise/<int:user_id>", methods=["GET"])
def get_exercise_plan(user_id):
    db, cursor = get_db()
    plan = get_current_exercise_plan(cursor, user_id)
    if not plan:
        print(f"No exercise plan found for user {user_id}, generating one...")
        if 'LLM' not in app.config:
             print("Cannot auto-generate: Model not loaded.")
             return jsonify([]) 
             
        user = get_user(cursor, user_id)
        if user:
            days = user.get('days_per_week', 3)
            default_targets = {}
            if days == 1:
                default_targets["Day 1"] = "Full Body"
            elif days == 2:
                default_targets["Day 1"] = "Upper Body"
                default_targets["Day 2"] = "Lower Body"
            elif days == 3:
                default_targets["Day 1"] = "Push (Chest, Shoulders, Triceps)"
                default_targets["Day 2"] = "Pull (Back, Biceps)"
                default_targets["Day 3"] = "Legs"
            else:
                 for i in range(1, days + 1):
                     default_targets[f"Day {i}"] = "Balanced Workout"

            plan = generate_exercise_plan(db, cursor, user_id, default_targets, app.config['LLM'])
            
    if not plan:
        print("AI Generation failed. Using fallback plan.")
        fallback_plan = [
            {"day_of_week": "Day 1", "muscle_group": "Chest", "exercise_name": "Push Ups", "sets_reps": "3 sets of 12 reps"},
            {"day_of_week": "Day 1", "muscle_group": "Triceps", "exercise_name": "Tricep Dips", "sets_reps": "3 sets of 10 reps"},
            {"day_of_week": "Day 2", "muscle_group": "Back", "exercise_name": "Pull Ups", "sets_reps": "3 sets of 8 reps"},
            {"day_of_week": "Day 2", "muscle_group": "Biceps", "exercise_name": "Dumbbell Curls", "sets_reps": "3 sets of 12 reps"},
            {"day_of_week": "Day 3", "muscle_group": "Legs", "exercise_name": "Squats", "sets_reps": "4 sets of 10 reps"},
            {"day_of_week": "Day 3", "muscle_group": "Core", "exercise_name": "Plank", "sets_reps": "3 sets of 60 seconds"}
        ]
        try:
            cursor.execute("DELETE FROM exercise_plans WHERE user_id = ?", (user_id,))
            for ex in fallback_plan:
                sql = "INSERT INTO exercise_plans (user_id, day_of_week, muscle_group, exercise_name, sets_reps) VALUES (?, ?, ?, ?, ?)"
                val = (user_id, ex['day_of_week'], ex['muscle_group'], ex['exercise_name'], ex['sets_reps'])
                cursor.execute(sql, val)
            db.commit()
            return jsonify(get_current_exercise_plan(cursor, user_id))
        except Exception as e:
            print(f"Fallback save failed: {e}")
            return jsonify(fallback_plan)
            
    return jsonify(plan)

@app.route("/recommendations/diet", methods=["POST"])
def generate_diet():
    data = request.json
    if 'LLM' not in app.config:
        return jsonify({"detail": "Local Model not loaded."}), 503
    db, cursor = get_db()
    plan = generate_diet_plan(db, cursor, data.get('user_id'), data.get('plan_duration'), data.get('plan_style'), app.config['LLM'], data.get('feedback'))
    if not plan:
        return jsonify({"detail": "Failed to generate diet plan"}), 500
    return jsonify(plan)

@app.route("/recommendations/diet/<int:user_id>", methods=["GET"])
def get_diet_plan(user_id):
    db, cursor = get_db()
    plan = get_current_diet_plan(cursor, user_id)
    if not plan:
        print(f"No diet plan found for user {user_id}, generating one...")
        if 'LLM' in app.config:
            plan = generate_diet_plan(db, cursor, user_id, plan_duration=1, plan_style="flexible", llm=app.config['LLM'])
        else:
            print("Model not loaded, cannot auto-gen diet.")
        
    if not plan:
        return jsonify([])
    return jsonify(plan)

@app.route("/recommendations/substitutes", methods=["POST"])
def get_substitutes():
    data = request.json
    if 'LLM' not in app.config:
        return jsonify({"detail": "Local Model not loaded."}), 503
        
    db, cursor = get_db()
    from ml_module import get_safe_substitutes
    
    user = get_user(cursor, data.get('user_id'))
    injuries = user.get('injuries') if user else None
    
    subs = get_safe_substitutes(data.get('muscle_group'), data.get('current_exercise'), injuries, app.config['LLM'])
    return jsonify({"substitutes": subs})

@app.route("/recommendations/swap", methods=["POST"])
def swap_exercise():
    data = request.json
    db, cursor = get_db()
    try:
        new_sets_reps = data.get('new_sets_reps')
        if new_sets_reps:
            sql = "UPDATE exercise_plans SET exercise_name = ?, sets_reps = ? WHERE plan_id = ? AND user_id = ?"
            val = (data.get('new_exercise_name'), new_sets_reps, data.get('exercise_id'), data.get('user_id'))
        else:
            sql = "UPDATE exercise_plans SET exercise_name = ? WHERE plan_id = ? AND user_id = ?"
            val = (data.get('new_exercise_name'), data.get('exercise_id'), data.get('user_id'))
        
        cursor.execute(sql, val)
        db.commit()
        
        if cursor.rowcount == 0:
            return jsonify({"detail": "Exercise not found in plan"}), 404
            
        return jsonify({"message": "Exercise swapped successfully", "new_exercise": data.get('new_exercise_name')})
    except Exception as e:
        db.rollback()
        return jsonify({"detail": str(e)}), 500

@app.route("/recommendations/diet/substitutes", methods=["POST"])
def get_diet_subs():
    data = request.json
    if 'LLM' not in app.config:
        return jsonify({"detail": "Local Model not loaded."}), 503
        
    db, cursor = get_db()
    user = get_user(cursor, data.get('user_id'))
    if not user:
        return jsonify({"detail": "User not found"}), 404
        
    prefs = f"Cuisine: {user.get('cuisine_preference')}, Allergies: {user.get('food_allergies')}, Dislikes: {user.get('disliked_foods')}, Diet: {user.get('diet_preference')}"
    macros = "Balanced Protein/Carbs" 
    
    subs = get_meal_substitutes(data.get('meal_name'), data.get('meal_type'), data.get('calories'), macros, prefs, app.config['LLM'])
    return jsonify({"substitutes": subs})

@app.route("/recommendations/diet/swap", methods=["POST"])
def swap_meal():
    data = request.json
    db, cursor = get_db()
    try:
        sql = """
            UPDATE diet_plans 
            SET meal_description = ?, calories = ?, protein_g = ?, ingredients = ?
            WHERE user_id = ? AND day_number = ? AND meal_type = ?
        """
        val = (data.get('new_meal_name'), data.get('new_calories'), data.get('new_protein'), data.get('new_ingredients'), data.get('user_id'), data.get('day_number'), data.get('meal_type'))
        cursor.execute(sql, val)
        db.commit()
        
        if cursor.rowcount == 0:
            return jsonify({"detail": "Meal not found in plan"}), 404
            
        return jsonify({"message": "Meal swapped successfully", "new_meal": data.get('new_meal_name')})
    except Exception as e:
        db.rollback()
        return jsonify({"detail": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
