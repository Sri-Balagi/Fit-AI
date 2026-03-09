import os
from groq import Groq
import logging
from user_modulemain import get_user

logging.getLogger('groq').setLevel(logging.WARNING)

# API Key Configuration
GROQ_API_KEY = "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"
client = Groq(api_key=GROQ_API_KEY)

def generate_chat_response(cursor, user_id, message, history=[]):
    """
    Generates a response from the chatbot using Groq (Llama 3.3).
    """
    
    # 1. Format History for Groq/OpenAI style
    # Gemini: [{'role': 'user', 'parts': ['text']}, {'role': 'model', 'parts': ['text']}]
    # Groq:   [{'role': 'user', 'content': 'text'}, {'role': 'assistant', 'content': 'text'}]
    
    formatted_history = []
    
    # If no history, build system context
    if not history:
        user_data = get_user(cursor, user_id)
        if not user_data:
            return "Error: User profile not found."

        system_instruction = (
            f"You are Buddy Bot 🤖, a friendly, knowledgeable, and encouraging personal fitness advisor. "
            f"You're helping {user_data['name']} achieve their fitness goals. "
            f"Be conversational, supportive, and give actionable advice. "
            f"For detailed diet/exercise plans, guide them to use the app's dedicated features.\n\n"
            f"USER PROFILE:\n"
            f"- Name: {user_data['name']}\n"
            f"- Age: {user_data['age']} years old\n"
            f"- Gender: {user_data['gender']}\n"
            f"- Height: {user_data['height']} cm\n"
            f"- Weight: {user_data['weight']} kg\n"
            f"- Activity Level: {user_data.get('activity_level', 'Moderate')}\n"
            f"- Experience Level: {user_data['experience_level']}\n"
            f"- Primary Goal: {user_data['personal_goal']}\n"
            f"- Available Equipment: {user_data['available_equipment']}\n"
            f"- Training Time: {user_data.get('training_time', 45)} minutes/session\n"
            f"- Deadline: {user_data.get('deadline_weeks', 12)} weeks\n\n"
            f"HEALTH CONSIDERATIONS:\n"
            f"- Injuries/Limitations: {user_data['injuries'] or 'None reported'}\n"
            f"- Medical Conditions: {user_data.get('medical_conditions', 'None reported')}\n\n"
            f"DIETARY PREFERENCES:\n"
            f"- Diet Type: {user_data.get('diet_preference', 'No specific preference')}\n"
            f"- Food Allergies: {user_data.get('food_allergies', 'None reported')}\n"
            f"- Disliked Foods: {user_data.get('disliked_foods', 'None')}\n"
            f"- Cuisine Preference: {user_data.get('cuisine_preference', 'Any')}\n\n"
            f"Start by warmly greeting them by name and asking how you can help them today."
        )
        formatted_history.append({"role": "system", "content": system_instruction})
        # Simulate initial greeting if creating fresh history, 
        # but the backend API adds the *new* message from user below. 
        # So we just seed the system prompt.
    else:
        # Convert existing history
        for turn in history:
            role = 'assistant' if turn['role'] == 'model' else 'user'
            # Handle 'parts' being a list of strings
            content = turn.get('parts', [''])[0] if isinstance(turn.get('parts'), list) else turn.get('content', '')
            formatted_history.append({"role": role, "content": content})

    # Add the new message
    formatted_history.append({"role": "user", "content": message})

    try:
        completion = client.chat.completions.create(
            messages=formatted_history,
            model="llama-3.3-70b-versatile",
            temperature=0.7,
            max_tokens=1024,
            top_p=1,
        )
        return completion.choices[0].message.content
    except Exception as e:
        return f"I'm having trouble connecting to Groq right now. ({e})"
