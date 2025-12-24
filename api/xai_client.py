import os
import logging
import requests
import json
import time
from functools import wraps

logger = logging.getLogger(__name__)

def rate_limit(max_calls=10, period=60):
    """Rate limiting decorator"""
    calls = []
    
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            now = time.time()
            calls[:] = [call for call in calls if call > now - period]
            
            if len(calls) >= max_calls:
                return "Error: Rate limit exceeded. Please wait before making another request."
            
            calls.append(now)
            return func(*args, **kwargs)
        return wrapper
    return decorator

class XAIClient:
    def __init__(self):
        self.api_key = os.getenv('XAI_API_KEY')
        self.base_url = "https://api.x.ai/v1/chat/completions"
        self.timeout = 30
        self.max_retries = 3
    
    @rate_limit(max_calls=5, period=60)
    def generate_response(self, command):
        if not command or not command.strip():
            return "Please provide a valid command."
            
        if not self.api_key:
            return "Error: XAI_API_KEY environment variable not set"
            
        for attempt in range(self.max_retries):
            try:
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {self.api_key}"
                }
                
                data = {
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are Grok, a chatbot inspired by the Hitchhiker's Guide to the Galaxy."
                        },
                        {
                            "role": "user",
                            "content": command[:1000]  # Limit input length
                        }
                    ],
                    "model": "grok-4-latest",
                    "stream": False,
                    "temperature": 0.7,
                    "max_tokens": 500
                }
                
                response = requests.post(
                    self.base_url, 
                    headers=headers, 
                    json=data, 
                    timeout=self.timeout
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result['choices'][0]['message']['content']
                elif response.status_code == 429:
                    wait_time = 2 ** attempt
                    logger.warning(f"Rate limited, waiting {wait_time}s before retry {attempt + 1}")
                    time.sleep(wait_time)
                    continue
                elif response.status_code == 401:
                    return "Error: Invalid API key"
                elif response.status_code == 403:
                    return "Error: Access forbidden. Please check your API key permissions or account status."
                elif response.status_code == 400:
                    return "Error: Invalid request format"
                else:
                    logger.error(f"API request failed: {response.status_code}")
                    return f"Error: API request failed (status {response.status_code})"
                    
            except requests.exceptions.Timeout:
                logger.error(f"Request timeout on attempt {attempt + 1}")
                if attempt == self.max_retries - 1:
                    return "Error: Request timeout. Please try again."
            except requests.exceptions.ConnectionError:
                logger.error(f"Connection error on attempt {attempt + 1}")
                if attempt == self.max_retries - 1:
                    return "Error: Connection failed. Please check your internet connection."
            except Exception as e:
                logger.error(f"Unexpected error: {e}")
                return "Error: An unexpected error occurred. Please try again."
        
        return "Error: Maximum retries exceeded. Please try again later."