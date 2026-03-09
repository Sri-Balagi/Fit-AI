"""
Cuisine Adapter Module - Uses fine-tuned Llama 3 LoRA adapter for diet recommendations
"""

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import PeftModel
import json
import os

# Global model instance
_model = None
_tokenizer = None

ADAPTER_PATH = os.path.join(os.path.dirname(__file__), "models/cuisine_adapter/final_adapter")
BASE_MODEL = "unsloth/llama-3-8b-instruct-bnb-4bit"

def load_cuisine_model():
    """Load the fine-tuned cuisine adapter model."""
    global _model, _tokenizer
    
    if _model is not None:
        return _model, _tokenizer
    
    print("🍽️ Loading Cuisine Adapter Model...")
    
    # 4-bit quantization config
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.float16,
        bnb_4bit_use_double_quant=True,
    )
    
    # Load base model
    base_model = AutoModelForCausalLM.from_pretrained(
        BASE_MODEL,
        quantization_config=bnb_config,
        device_map="auto",
        trust_remote_code=True,
    )
    
    # Load tokenizer from adapter (has chat template)
    _tokenizer = AutoTokenizer.from_pretrained(ADAPTER_PATH, trust_remote_code=True)
    
    # Apply LoRA adapter
    _model = PeftModel.from_pretrained(base_model, ADAPTER_PATH)
    _model.eval()
    
    print("✅ Cuisine Adapter loaded successfully!")
    return _model, _tokenizer


def generate_diet_with_adapter(user_context: dict, plan_duration: int, plan_style: str) -> list:
    """
    Generate diet plan using the fine-tuned cuisine adapter.
    
    Args:
        user_context: Dict with user preferences (cuisine, allergies, diet type, etc.)
        plan_duration: Number of days for the diet plan
        plan_style: Style like "balanced", "high-protein", etc.
    
    Returns:
        List of meal dictionaries
    """
    model, tokenizer = load_cuisine_model()
    
    # Build prompt
    system_msg = """You are an expert nutritionist specializing in personalized diet plans. 
Create detailed, culturally appropriate meal plans based on user preferences.
Output ONLY valid JSON array with no extra text."""

    user_msg = f"""Create a {plan_style} diet plan for {plan_duration} days.

User Preferences:
- Cuisine: {user_context.get('cuisine', 'Any')}
- Diet Type: {user_context.get('diet', 'balanced')}
- Allergies: {user_context.get('allergies', 'None')}
- Disliked Foods: {user_context.get('dislikes', 'None')}
- Daily Calorie Target: {user_context.get('calories', 2000)} kcal

Output JSON array where each object has:
{{"day": 1, "meal_type": "Breakfast/Lunch/Dinner/Snack", "meal_name": "...", "calories": 400, "protein_g": 20, "carbs_g": 50, "fats_g": 15, "ingredients": "...", "benefits": "..."}}"""

    messages = [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": user_msg}
    ]
    
    # Apply chat template
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=2048,
            temperature=0.7,
            do_sample=True,
            top_p=0.9,
            pad_token_id=tokenizer.eos_token_id,
        )
    
    response = tokenizer.decode(outputs[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
    
    # Parse JSON from response
    try:
        # Find JSON array in response
        start = response.find('[')
        end = response.rfind(']') + 1
        if start != -1 and end > start:
            json_str = response[start:end]
            return json.loads(json_str)
    except json.JSONDecodeError:
        pass
    
    return []


def get_meal_substitutes_with_adapter(user_context: dict, meal_name: str, meal_type: str) -> list:
    """Get alternative meals using the cuisine adapter."""
    model, tokenizer = load_cuisine_model()
    
    system_msg = "You are a nutritionist. Suggest 3 alternative meals. Output ONLY valid JSON array."
    
    user_msg = f"""Suggest 3 alternatives for {meal_type}: "{meal_name}"

User preferences:
- Cuisine: {user_context.get('cuisine', 'Any')}
- Allergies: {user_context.get('allergies', 'None')}

Output JSON: [{{"meal_name": "...", "calories": 400, "protein_g": 20, "ingredients": "...", "reason": "..."}}]"""

    messages = [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": user_msg}
    ]
    
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=512,
            temperature=0.7,
            do_sample=True,
            pad_token_id=tokenizer.eos_token_id,
        )
    
    response = tokenizer.decode(outputs[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
    
    try:
        start = response.find('[')
        end = response.rfind(']') + 1
        if start != -1 and end > start:
            return json.loads(response[start:end])
    except:
        pass
    
    return []


# Quick test
if __name__ == "__main__":
    print("\n🧪 Testing Cuisine Adapter...")
    
    test_context = {
        "cuisine": "South Indian",
        "diet": "vegetarian",
        "allergies": "None",
        "dislikes": "bitter gourd",
        "calories": 1800
    }
    
    result = generate_diet_with_adapter(test_context, plan_duration=1, plan_style="balanced")
    print("\n📋 Generated Diet Plan:")
    print(json.dumps(result, indent=2))
