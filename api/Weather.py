import python_weather
import asyncio
import os

class WeatherFetcher:
    _policy_set = False
    
    def __init__(self, unit=python_weather.METRIC):
        """Initialize the weather fetcher with the specified unit (default: Celsius)."""
        self.unit = unit
        # Set event loop policy once for Windows compatibility
        if not WeatherFetcher._policy_set and os.name == 'nt':
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
            WeatherFetcher._policy_set = True

    async def get_weather(self, city: str) -> str:
        """Fetch weather for the specified city and return a formatted message."""
        if not city or not city.strip():
            return "Please provide a valid city name."
            
        try:
            async with python_weather.Client(unit=self.unit) as client:
                weather = await client.get(city)

                if weather and hasattr(weather, 'temperature'):
                    return f"{city}'s weather is {weather.temperature}°C"
                else:
                    return f"Sorry, no weather data available for {city}"
        except ValueError as e:
            return f"Invalid city name: {city}"
        except ConnectionError as e:
            return "Unable to connect to weather service. Please check your internet connection."
        except Exception as e:
            return f"Error fetching weather: {e}"


