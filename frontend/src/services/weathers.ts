const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;

const BASE_URL = "https://api.openweathermap.org/data/2.5";

// ----------------------------
// Search weather by city
// ----------------------------
export const getWeather = async (city: string) => {
  const res = await fetch(
    `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric`
  );

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message);
  }

  return data;
};

// ----------------------------
// Weather using GPS coordinates
// ----------------------------
export const getWeatherByCoords = async (
  lat: number,
  lon: number
) => {
  const res = await fetch(
    `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
  );

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message);
  }

  return data;
};

// ----------------------------
// 5-Day Forecast
// ----------------------------
export const getForecast = async (
  lat: number,
  lon: number
) => {
  const res = await fetch(
    `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
  );

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message);
  }

  // Keep one forecast approximately every 24 hours
return data.list;
};