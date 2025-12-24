import requests
import logging

logger = logging.getLogger(__name__)

class NewsSpeaker:
    def __init__(self, api_key):
        if not api_key or not api_key.strip():
            raise ValueError("News API key cannot be empty")
        self.api_key = api_key

    def fetch_news(self):
        """Fetch news articles using the newsdata.io API."""
        if not self.api_key or not self.api_key.strip():
            logger.error("News API key is missing or empty")
            return []
            
        url = (
            f"https://newsdata.io/api/1/news?apikey={self.api_key}"
            f"&q=daily%20news&country=in&language=en&category=top"
        )
        try:
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            data = response.json()
            articles = data.get("results", [])
            return articles[:5]  # Limit to 5 articles for better experience
        except requests.exceptions.RequestException as e:
            logger.error(f"Network error fetching news: {e}")
            return []
        except ValueError as e:
            logger.error(f"JSON parsing error: {e}")
            return []
        except Exception as e:
            logger.error(f"Unexpected error fetching news: {e}")
            return []