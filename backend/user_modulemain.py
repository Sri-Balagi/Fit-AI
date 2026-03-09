import sqlite3

# --- Database Initialization ---
def init_db():
    db = sqlite3.connect("fitness.db", check_same_thread=False)
    cursor = db.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(100),
            password VARCHAR(255),
            age INT,
            gender VARCHAR(10),
            height FLOAT,
            weight FLOAT,
            activity_level VARCHAR(50),
            personal_goal VARCHAR(100),
            training_time INT,
            deadline_weeks INT,
            experience_level VARCHAR(50),
            available_equipment VARCHAR(100),
            days_per_week INT,
            preferred_workout_types VARCHAR(255),
            difficulty_level VARCHAR(50),
            diet_preference VARCHAR(50),
            food_allergies TEXT,
            disliked_foods TEXT,
            cuisine_preference VARCHAR(100),
            medical_conditions TEXT,
            injuries TEXT,
            body_fat VARCHAR(50) DEFAULT 'Average',
            sleep_quality VARCHAR(50) DEFAULT 'Average',
            stress_level VARCHAR(50) DEFAULT 'Moderate',
            biomechanics VARCHAR(50) DEFAULT 'Average',
            strength_level VARCHAR(50) DEFAULT 'Beginner',
            vo2_max VARCHAR(50) DEFAULT 'Average'
        )
    """)
    # Migration for new columns
    new_cols = ['body_fat', 'sleep_quality', 'stress_level', 'biomechanics', 'strength_level', 'vo2_max', 'cuisine_preference']
    for col in new_cols:
        try:
            cursor.execute(f"ALTER TABLE user ADD COLUMN {col} VARCHAR(50) DEFAULT 'Average'")
        except:
            pass
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS exercise_plans (
            plan_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            day_of_week VARCHAR(50),
            muscle_group VARCHAR(100),
            exercise_name VARCHAR(100),
            sets_reps VARCHAR(100),
            FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS diet_plans (
            plan_entry_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            day_number INT,
            meal_type VARCHAR(50),
            meal_description TEXT,
            calories INT,
            protein_g INT,
            carbs_g INT,
            fats_g INT,
            ingredients TEXT,
            benefits TEXT,
            FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
        )
    """)

    # Migration for existing tables
    try:
        cursor.execute("ALTER TABLE diet_plans ADD COLUMN carbs_g INT DEFAULT 0")
    except:
        pass
    try:
        cursor.execute("ALTER TABLE diet_plans ADD COLUMN fats_g INT DEFAULT 0")
    except:
        pass
    try:
        cursor.execute("ALTER TABLE diet_plans ADD COLUMN ingredients TEXT")
    except:
        pass
    try:
        cursor.execute("ALTER TABLE diet_plans ADD COLUMN benefits TEXT")
    except:
        pass

    return db, cursor

# --- Helper Functions ---
def list_users(cursor):
    cursor.execute("SELECT id, name FROM user")
    users = cursor.fetchall()
    return users

# --- User Management Functions (API Friendly) ---
def create_user(cursor, db, user_data):
    """
    Creates a new user with the provided data dictionary.
    """
    query = """
    INSERT INTO user (
        name, password, age, gender, height, weight, activity_level, personal_goal, training_time, 
        deadline_weeks, experience_level, available_equipment, days_per_week, preferred_workout_types, 
        difficulty_level, diet_preference, food_allergies, disliked_foods, cuisine_preference, 
        medical_conditions, injuries, body_fat, sleep_quality, stress_level, biomechanics, strength_level, vo2_max
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """
    values = (
        user_data['name'], user_data['password'], user_data['age'], user_data['gender'], 
        user_data['height'], user_data['weight'], user_data['activity_level'], user_data['personal_goal'], 
        user_data['training_time'], user_data['deadline_weeks'], user_data['experience_level'], 
        user_data['available_equipment'], user_data['days_per_week'], user_data['preferred_workout_types'], 
        user_data['difficulty_level'], user_data['diet_preference'], user_data['food_allergies'], 
        user_data['disliked_foods'], user_data['cuisine_preference'], user_data['medical_conditions'], 
        user_data['injuries'], user_data.get('body_fat', 'Average'), user_data.get('sleep_quality', 'Average'),
        user_data.get('stress_level', 'Moderate'), user_data.get('biomechanics', 'Average'),
        user_data.get('strength_level', 'Beginner'), user_data.get('vo2_max', 'Average')
    )
    cursor.execute(query, values)
    db.commit()
    return cursor.lastrowid

def get_user(cursor, user_id):
    """
    Retrieves user details by ID.
    Returns a dictionary or None.
    """
    cursor.execute("SELECT * FROM user WHERE id=?", (user_id,))
    user = cursor.fetchone()
    if user:
        columns = [desc[0] for desc in cursor.description]
        return dict(zip(columns, user))
    return None

def update_user(cursor, db, user_id, user_data):
    """
    Updates a user with the provided data dictionary.
    Excludes password update if it's not provided or empty.
    """
    # Build query dynamically based on keys in user_data
    # For simplicity, we assume user_data contains keys that map to columns.
    # However, to be safe and match the previous logic, we'll explicitly list fields.
    
    # Check if user exists
    cursor.execute("SELECT * FROM user WHERE id=?", (user_id,))
    if not cursor.fetchone():
        return False

    fields = [
        "name", "age", "gender", "height", "weight", "activity_level",
        "personal_goal", "training_time", "deadline_weeks", "experience_level", 
        "available_equipment", "days_per_week", "preferred_workout_types",
        "difficulty_level", "diet_preference", "food_allergies", "disliked_foods",
        "cuisine_preference", "medical_conditions", "injuries"
    ]
    
    set_clauses = []
    values = []

    for field in fields:
        if field in user_data:
            set_clauses.append(f"{field}=?")
            values.append(user_data[field])
            
    if 'password' in user_data and user_data['password']:
        set_clauses.append("password=?")
        values.append(user_data['password'])

    if not set_clauses:
        return True # Nothing to update

    query = f"UPDATE user SET {', '.join(set_clauses)} WHERE id=?"
    values.append(user_id)

    cursor.execute(query, tuple(values))
    db.commit()
    return True

def delete_user(cursor, db, user_id):
    """
    Deletes a user by ID.
    """
    cursor.execute("DELETE FROM user WHERE id=?", (user_id,))
    # Reordering IDs is generally bad practice in production but keeping it to match legacy behavior if desired.
    # For now, I'll remove the reordering logic as it's dangerous for concurrent access and referential integrity.
    # If the user really wants it, we can add it back, but standard practice is to leave gaps.
    db.commit()
    return True
