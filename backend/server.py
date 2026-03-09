from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uvicorn
from contextlib import asynccontextmanager
import requests
import json

# Import our refactored modules
from user_modulemain import init_db, create_user, get_user, update_user, delete_user, list_users
from ml_module import generate_exercise_plan, get_current_exercise_plan, generate_diet_plan, get_current_diet_plan, get_meal_substitutes
from chatbot_module import generate_chat_response

# --- Global Model Configuration ---
OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "my-fitness-bot"  # Custom imported GGUF

def ollama_proxy(prompt, stop=None, max_tokens=2048, echo=False):
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": max_tokens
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

@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"🚀 Connecting to local Ollama on {OLLAMA_URL}...")
    try:
        # Check if Ollama is running
        res = requests.get("http://localhost:11434/", timeout=3)
        if res.status_code == 200:
            print("✅ Ollama Service is running!")
        else:
            print("⚠️ Ollama Service returned unexpected response.")
    except Exception as e:
        print(f"❌ FAILED to connect to Ollama (Is it running?): {e}")
        
    app.state.llm = ollama_proxy
    yield
    print("🛑 Shutting down...")

app = FastAPI(lifespan=lifespan)

# --- CORS Configuration ---
origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Dependency ---
def get_db():
    try:
        db, cursor = init_db()
    except Exception as e:
        print(f"DB CONNECTION ERROR: {e}")
        raise HTTPException(status_code=500, detail=f"Database connection failed: {e}")
    try:
        yield db, cursor
    finally:
        cursor.close()
        db.close()

# --- Pydantic Models ---
class LoginRequest(BaseModel):
    user_id: int
    password: str

class UserCreate(BaseModel):
    name: str
    password: str
    age: int
    gender: str
    height: float
    weight: float
    activity_level: str
    personal_goal: str
    training_time: int
    deadline_weeks: int
    experience_level: str
    available_equipment: str
    days_per_week: int
    preferred_workout_types: str
    difficulty_level: str
    diet_preference: str
    food_allergies: str
    disliked_foods: str
    cuisine_preference: str
    medical_conditions: str
    injuries: str
    # New ML Inputs
    body_fat: Optional[str] = "Average"
    sleep_quality: Optional[str] = "Average"
    stress_level: Optional[str] = "Moderate"
    biomechanics: Optional[str] = "Average"
    strength_level: Optional[str] = "Beginner"
    vo2_max: Optional[str] = "Average"

class UserUpdate(BaseModel):
    name: Optional[str] = None
    password: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    activity_level: Optional[str] = None
    personal_goal: Optional[str] = None
    training_time: Optional[int] = None
    deadline_weeks: Optional[int] = None
    experience_level: Optional[str] = None
    available_equipment: Optional[str] = None
    days_per_week: Optional[int] = None
    preferred_workout_types: Optional[str] = None
    difficulty_level: Optional[str] = None
    diet_preference: Optional[str] = None
    food_allergies: Optional[str] = None
    disliked_foods: Optional[str] = None
    cuisine_preference: Optional[str] = None
    medical_conditions: Optional[str] = None
    injuries: Optional[str] = None

class ChatRequest(BaseModel):
    user_id: int
    message: str
    history: Optional[List[Dict[str, Any]]] = []

class ExercisePlanRequest(BaseModel):
    user_id: int
    muscle_targets: Dict[str, str] # e.g. {"Day 1": "Chest", "Day 2": "Legs"}
    feedback: Optional[str] = None

class DietPlanRequest(BaseModel):
    user_id: int
    plan_duration: int
    plan_style: str # 'strict' or 'flexible'
    feedback: Optional[str] = None

class SubstitutesRequest(BaseModel):
    user_id: int
    muscle_group: str
    current_exercise: str

class SwapExerciseRequest(BaseModel):
    user_id: int
    exercise_id: int  # The unique ID of the exercise to swap
    new_exercise_name: str
    new_sets_reps: Optional[str] = None

class DietSubstituteRequest(BaseModel):
    user_id: int
    meal_name: str
    meal_type: str
    calories: int
    img_url: Optional[str] = None

class SwapMealRequest(BaseModel):
    user_id: int
    day_number: int
    meal_type: str
    old_meal_name: str
    new_meal_name: str
    new_calories: int
    new_protein: str
    new_ingredients: str

# --- Endpoints ---

@app.get("/")
def read_root():
    return {"message": "Fitness Advisor API is running"}

@app.post("/login")
def login(request: LoginRequest, db_conn=Depends(get_db)):
    db, cursor = db_conn
    cursor.execute("SELECT name, password FROM user WHERE id = ?", (request.user_id,))
    result = cursor.fetchone()
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_name, stored_password = result
    if request.password != stored_password:
        raise HTTPException(status_code=401, detail="Incorrect password")
    
    return {"user_id": request.user_id, "name": user_name}

@app.get("/users")
def get_all_users(db_conn=Depends(get_db)):
    db, cursor = db_conn
    users = list_users(cursor)
    return [{"id": u[0], "name": u[1]} for u in users]

@app.post("/users")
def api_create_user(user: UserCreate, db_conn=Depends(get_db)):
    db, cursor = db_conn
    try:
        user_id = create_user(cursor, db, user.dict())
        return {"message": "User created successfully", "user_id": user_id}
    except Exception as e:
        print(f"ERROR creating user: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/users/{user_id}")
def api_get_user(user_id: int, db_conn=Depends(get_db)):
    db, cursor = db_conn
    user = get_user(cursor, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    # Hide password
    user['password'] = "[HIDDEN]"
    return user

@app.put("/users/{user_id}")
def api_update_user(user_id: int, user_update: UserUpdate, db_conn=Depends(get_db)):
    db, cursor = db_conn
    # Filter out None values
    update_data = {k: v for k, v in user_update.dict().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data provided for update")
        
    success = update_user(cursor, db, user_id, update_data)
    if not success:
        raise HTTPException(status_code=404, detail="User not found or update failed")
    return {"message": "User updated successfully"}

@app.delete("/users/{user_id}")
def api_delete_user(user_id: int, db_conn=Depends(get_db)):
    db, cursor = db_conn
    success = delete_user(cursor, db, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

@app.post("/chat")
def chat(request: ChatRequest, db_conn=Depends(get_db)):
    db, cursor = db_conn
    # Chatbot still uses Groq (cloud) as per instructions
    response = generate_chat_response(cursor, request.user_id, request.message, request.history)
    return {"response": response}

@app.post("/recommendations/exercise")
def generate_exercise(request: ExercisePlanRequest, db_conn=Depends(get_db)):
    if not app.state.llm:
        raise HTTPException(status_code=503, detail="Local Model not loaded.")
        
    db, cursor = db_conn
    # Pass local LLM instance
    plan = generate_exercise_plan(db, cursor, request.user_id, request.muscle_targets, app.state.llm, feedback=request.feedback)
    if not plan:
        raise HTTPException(status_code=500, detail="Failed to generate exercise plan")
    return plan

@app.get("/recommendations/exercise/{user_id}")
def get_exercise_plan(user_id: int, db_conn=Depends(get_db)):
    db, cursor = db_conn
    plan = get_current_exercise_plan(cursor, user_id)
    if not plan:
        # Auto-generate if missing
        print(f"No exercise plan found for user {user_id}, generating one...")
        if not app.state.llm:
             print("Cannot auto-generate: Model not loaded.")
             return [] # Or return fallback
             
        # Get user to determine preferences
        user = get_user(cursor, user_id)
        if user:
            # Default to a balanced split
            days = user.get('days_per_week', 3)
            default_targets = {}
            
            # Simple heuristic for defaults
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
                 # Generic fill
                 for i in range(1, days + 1):
                     default_targets[f"Day {i}"] = "Balanced Workout"

            # Use these targets
            plan = generate_exercise_plan(db, cursor, user_id, default_targets, app.state.llm)
            
    if not plan:
        print("AI Generation failed. Using fallback plan.")
        # Fallback Plan
        fallback_plan = [
            {"day_of_week": "Day 1", "muscle_group": "Chest", "exercise_name": "Push Ups", "sets_reps": "3 sets of 12 reps"},
            {"day_of_week": "Day 1", "muscle_group": "Triceps", "exercise_name": "Tricep Dips", "sets_reps": "3 sets of 10 reps"},
            {"day_of_week": "Day 2", "muscle_group": "Back", "exercise_name": "Pull Ups", "sets_reps": "3 sets of 8 reps"},
            {"day_of_week": "Day 2", "muscle_group": "Biceps", "exercise_name": "Dumbbell Curls", "sets_reps": "3 sets of 12 reps"},
            {"day_of_week": "Day 3", "muscle_group": "Legs", "exercise_name": "Squats", "sets_reps": "4 sets of 10 reps"},
            {"day_of_week": "Day 3", "muscle_group": "Core", "exercise_name": "Plank", "sets_reps": "3 sets of 60 seconds"}
        ]
        # Try to save to DB so we don't gen every time
        try:
            cursor.execute("DELETE FROM exercise_plans WHERE user_id = ?", (user_id,))
            for ex in fallback_plan:
                sql = "INSERT INTO exercise_plans (user_id, day_of_week, muscle_group, exercise_name, sets_reps) VALUES (?, ?, ?, ?, ?)"
                val = (user_id, ex['day_of_week'], ex['muscle_group'], ex['exercise_name'], ex['sets_reps'])
                cursor.execute(sql, val)
            db.commit()
            return get_current_exercise_plan(cursor, user_id)
        except Exception as e:
            print(f"Fallback save failed: {e}")
            return fallback_plan
            
    return plan

@app.post("/recommendations/diet")
def generate_diet(request: DietPlanRequest, db_conn=Depends(get_db)):
    if not app.state.llm:
        raise HTTPException(status_code=503, detail="Local Model not loaded.")
    db, cursor = db_conn
    plan = generate_diet_plan(db, cursor, request.user_id, request.plan_duration, request.plan_style, app.state.llm, request.feedback)
    if not plan:
        raise HTTPException(status_code=500, detail="Failed to generate diet plan")
    return plan

@app.get("/recommendations/diet/{user_id}")
def get_diet_plan(user_id: int, db_conn=Depends(get_db)):
    db, cursor = db_conn
    plan = get_current_diet_plan(cursor, user_id)
    if not plan:
        print(f"No diet plan found for user {user_id}, generating one...")
        if app.state.llm:
            # Default to 1 day sample or 7 days, "flexible" style
            plan = generate_diet_plan(db, cursor, user_id, plan_duration=1, plan_style="flexible", llm=app.state.llm)
        else:
            print("Model not loaded, cannot auto-gen diet.")
        
    if not plan:
        return []
    return plan

@app.post("/recommendations/substitutes")
def get_substitutes(request: SubstitutesRequest, db_conn=Depends(get_db)):
    if not app.state.llm:
        raise HTTPException(status_code=503, detail="Local Model not loaded.")
        
    db, cursor = db_conn
    from ml_module import get_safe_substitutes
    
    # Get user to check injuries
    user = get_user(cursor, request.user_id)
    injuries = user.get('injuries') if user else None
    
    subs = get_safe_substitutes(request.muscle_group, request.current_exercise, injuries, app.state.llm)
    return {"substitutes": subs}

@app.post("/recommendations/swap")
def swap_exercise(request: SwapExerciseRequest, db_conn=Depends(get_db)):
    db, cursor = db_conn
    try:
        # Update using the unique plan_id for precise targeting
        if request.new_sets_reps:
            sql = "UPDATE exercise_plans SET exercise_name = ?, sets_reps = ? WHERE plan_id = ? AND user_id = ?"
            val = (request.new_exercise_name, request.new_sets_reps, request.exercise_id, request.user_id)
        else:
            sql = "UPDATE exercise_plans SET exercise_name = ? WHERE plan_id = ? AND user_id = ?"
            val = (request.new_exercise_name, request.exercise_id, request.user_id)
        
        cursor.execute(sql, val)
        db.commit()
        
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Exercise not found in plan")
            
        return {"message": "Exercise swapped successfully", "new_exercise": request.new_exercise_name}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/recommendations/diet/substitutes")
def get_diet_subs(request: DietSubstituteRequest, db_conn=Depends(get_db)):
    if not app.state.llm:
        raise HTTPException(status_code=503, detail="Local Model not loaded.")
        
    db, cursor = db_conn
    user = get_user(cursor, request.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    prefs = f"Cuisine: {user.get('cuisine_preference')}, Allergies: {user.get('food_allergies')}, Dislikes: {user.get('disliked_foods')}, Diet: {user.get('diet_preference')}"
    
    # Simple macro estimation (could be passed in request)
    macros = "Balanced Protein/Carbs" 
    
    subs = get_meal_substitutes(request.meal_name, request.meal_type, request.calories, macros, prefs, app.state.llm)
    return {"substitutes": subs}

@app.post("/recommendations/diet/swap")
def swap_meal(request: SwapMealRequest, db_conn=Depends(get_db)):
    db, cursor = db_conn
    try:
        sql = """
            UPDATE diet_plans 
            SET meal_description = ?, calories = ?, protein_g = ?, ingredients = ?
            WHERE user_id = ? AND day_number = ? AND meal_type = ?
        """
        val = (request.new_meal_name, request.new_calories, request.new_protein, request.new_ingredients, request.user_id, request.day_number, request.meal_type)
        cursor.execute(sql, val)
        db.commit()
        
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Meal not found in plan")
            
        return {"message": "Meal swapped successfully", "new_meal": request.new_meal_name}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
