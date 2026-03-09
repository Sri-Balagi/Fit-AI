# main.py (Complete Updated Code for Step 2)

from user_modulemain import user_menu, init_db, list_users, edit_user
from chatbot_module import start_chatbot
from ml_module import manage_exercise_plan, manage_diet_plan
# We will create ml_module in a later step
# from ml_module import get_exercise_recommendation, get_diet_recommendation

def login_user(cursor):
    """Handles the login process for a regular user."""
    print("\nPlease select your profile:")
    users = list_users(cursor)
    if not users:
        return None, None # No users to log in as

    try:
        user_id = int(input("Enter your user ID: "))
        password = input("Enter your password: ")

        cursor.execute("SELECT name, password FROM user WHERE id = ?", (user_id,))
        result = cursor.fetchone()

        if result:
            user_name, stored_password = result
            # IMPORTANT: This is a plain text password check.
            # In a real app, you would use a secure hashing library like bcrypt.
            if password == stored_password:
                print(f"\nWelcome, {user_name}!")
                return user_id, user_name
            else:
                print("Incorrect password.")
                return None, None
        else:
            print("User ID not found.")
            return None, None
    except ValueError:
        print("Invalid ID.")
        return None, None

def main_menu():
    db, cursor = init_db()
    
    role = None
    logged_in_user_id = None
    logged_in_user_name = None

    print("--- Welcome to Your Personal Fitness Advisor ---")
    while role is None:
        login_choice = input("Login as (1) Admin or (2) User: ").strip()
        if login_choice == '1':
            admin_pass = input("Enter admin password: ")
            if admin_pass == "admin": # Simple hardcoded password for the admin
                role = 'admin'
                print("\nAdmin login successful.")
            else:
                print("Incorrect admin password.")
        elif login_choice == '2':
            user_id, user_name = login_user(cursor)
            if user_id:
                role = 'user'
                logged_in_user_id = user_id
                logged_in_user_name = user_name
        else:
            print("Invalid choice.")

    # --- Main Application Loop ---
    while True:
        print(f"\n--- MAIN MENU (Logged in as: {role.title()}) ---")
        
        # User-specific options
        print("1. Personalized Chatbot")
        print("2. Get Exercise Recommendation")
        print("3. Get Diet Recommendation")
        
        # Both users and admins can edit their own profile
        if role == 'user':
            print("4. Edit My Profile")

        # Admin-only options
        if role == 'admin':
            print("4. User Management Menu")

        print("5. Exit")

        choice = input("Enter your choice: ").strip()

        if choice == "1":
            target_user_id = logged_in_user_id
            if role == 'admin':
                print("\nSelect a user to chat as:")
                users = list_users(cursor)
                if users:
                    try:
                        target_user_id = int(input("Enter user ID to act as: "))
                    except ValueError:
                        print("Invalid ID. Cancelling.")
                        continue # Go back to the menu
            
            if target_user_id:
                start_chatbot(target_user_id)

        elif choice == "2":
            target_user_id = logged_in_user_id
            if role == 'admin':
                print("\nSelect a user to manage their exercise plan:")
                users = list_users(cursor)
                if users:
                    try:
                        target_user_id = int(input("Enter user ID: "))
                    except ValueError:
                        print("Invalid ID. Cancelling.")
                        continue
            
            if target_user_id:
                manage_exercise_plan(db, cursor, target_user_id)

        elif choice == "3":
            target_user_id = logged_in_user_id
            if role == 'admin':
                print("\nSelect a user to manage their diet plan:")
                users = list_users(cursor)
                if users:
                    try:
                        target_user_id = int(input("Enter user ID: "))
                    except ValueError:
                        print("Invalid ID. Cancelling.")
                        continue

            if target_user_id:
                manage_diet_plan(db, cursor, target_user_id)

        elif choice == "4" and role == 'user':
            edit_user(cursor, db, role='user', logged_in_user_id=logged_in_user_id)
        elif choice == "4" and role == 'admin':
            user_menu(db, cursor)
        elif choice == "5":
            print("Goodbye!")
            break
        else:
            print("Invalid choice. Please try again.")

    cursor.close()
    db.close()

if __name__ == "__main__":
    main_menu()