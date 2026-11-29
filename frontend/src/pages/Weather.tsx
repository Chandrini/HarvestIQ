import WeatherBackground from "../components/wether/WeatherBackground";
import WeatherCard from "../components/wether/WeatherCard";
import ForecastCard from "../components/wether/ForecastCard";
import WeatherSearch from "../components/wether/WeatherSearch";
import WeatherHeader from "../components/wether/WeatherHeader";
import FarmingTip from "../components/wether/FarmingTip";

import { getSkyTheme } from "../components/wether/WeatherTheme";

import {
  getWeather,
  getWeatherByCoords,
  getForecast,
} from "../services/weathers";

import { getCurrentLocation } from "../services/location";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";



interface WeatherData {
  name: string;
  sys: {
    country: string;
    sunrise: number;
    sunset: number;
  };
  weather: {
    main: string;
    description: string;
    icon: string;
  }[];
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
    pressure: number;
  };
  wind: {
    speed: number;
  };
  visibility: number;
  coord: {
    lat: number;
    lon: number;
  };
}

interface ForecastData {
  dt: number;
  main: {
    temp: number;
  };
  weather: {
    main: string;
    icon: string;
  }[];
}

export default function Weather() {
  const [weather, setWeather] = useState<WeatherData | null>(null);

  const [forecast, setForecast] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [refreshing, setRefreshing] = useState(false);

  const [city, setCity] = useState("");

  // -----------------------------
  // Load GPS weather on startup
  // -----------------------------

  useEffect(() => {
    loadCurrentLocation();
  }, []);

  // -----------------------------
  // GPS Loader
  // -----------------------------

  const loadCurrentLocation = async () => {
    try {
      setLoading(true);
      setError("");

      const position = await getCurrentLocation();

      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      const currentWeather = await getWeatherByCoords(lat, lon);

      const forecastData = await getForecast(lat, lon);

      setWeather(currentWeather);

      setForecast(forecastData);

      setCity(currentWeather.name);
    } catch (err: any) {
      setError(err.message || "Unable to fetch location.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------
  // Search City
  // -----------------------------

  const handleSearch = async (searchCity: string) => {
    try {
      setLoading(true);
      setError("");

      const currentWeather = await getWeather(searchCity);

      const forecastData = await getForecast(
        currentWeather.coord.lat,
        currentWeather.coord.lon
      );

      setWeather(currentWeather);

      setForecast(forecastData);

      setCity(currentWeather.name);
    } catch (err: any) {
      setError(err.message || "City not found.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------
  // Refresh
  // -----------------------------

  const handleRefresh = async () => {
    if (!weather) return;

    try {
      setRefreshing(true);

      const currentWeather = await getWeatherByCoords(
        weather.coord.lat,
        weather.coord.lon
      );

      const forecastData = await getForecast(
        weather.coord.lat,
        weather.coord.lon
      );

      setWeather(currentWeather);

      setForecast(forecastData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  };

  // -----------------------------
  // Loading Screen
  // -----------------------------

  if (loading) {
    return (
  <WeatherBackground theme={getSkyTheme("Clear")}>
    <div className="min-h-screen flex items-center justify-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          repeat: Infinity,
          duration: 1,
          ease: "linear",
        }}
        className="w-16 h-16 rounded-full border-4 border-white/20 border-t-white"
      />
    </div>
  </WeatherBackground>
);
  }

  // -----------------------------
  // Error Screen
  // -----------------------------

  if (error || !weather) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-slate-900 text-white p-6">

        <h2 className="text-3xl font-bold mb-3">
          Weather unavailable
        </h2>

        <p className="text-white/70 mb-8">
          {error}
        </p>

        <button
          onClick={loadCurrentLocation}
          className="px-6 py-3 rounded-full bg-green-500 hover:bg-green-600 transition"
        >
          Try Again
        </button>

      </div>
    );
  }

    // ----------------------------------------
  // Theme
  // ----------------------------------------

  const theme = getSkyTheme(weather.weather[0].main, {
    dt: Math.floor(Date.now() / 1000),
    sunrise: weather.sys.sunrise,
    sunset: weather.sys.sunset,
  });

  const hourlyForecast = forecast.slice(0, 8);
  const dailyForecast = forecast.filter((_, i) => i % 8 === 0);

  return (
  <WeatherBackground theme={theme}>
    <div className="max-w-7xl mx-auto px-6 py-8">

      {/* Header */}

      <WeatherHeader
        city={weather.name}
        country={weather.sys.country}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />

      {/* Search */}

      <div className="mt-6">
        <WeatherSearch onSearch={handleSearch} />
      </div>
        {/* Hero Card */}

        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.6,
          }}
          className="mt-8"
        >
          <WeatherCard
            weather={weather}
            theme={theme}
          />
        </motion.div>

        {/* Hourly Forecast */}

        <motion.div
          initial={{
            opacity: 0,
            y: 25,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: .15,
          }}
          className="mt-10"
        >
          <h2
            className="text-xl font-semibold mb-4"
            style={{
              color: theme.textPrimary,
            }}
          >
            Next 24 Hours
          </h2>

          <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide">

            {hourlyForecast.map((item) => (

              <motion.div
                whileHover={{
                  scale: 1.05,
                }}
                key={item.dt}
                className="min-w-[120px]"
              >
                <ForecastCard
                  forecast={item}
                  theme={theme}
                  hourly
                />
              </motion.div>

            ))}

          </div>

        </motion.div>

        {/* Weather Details */}

        <motion.div
          initial={{
            opacity: 0,
            y: 25,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: .25,
          }}
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mt-10"
        >

          <div
            className="rounded-3xl p-6"
            style={{
              background: theme.glass,
              border: `1px solid ${theme.glassBorder}`,
              backdropFilter: "blur(20px)",
            }}
          >
            <p
              className="text-sm"
              style={{
                color: theme.textSecondary,
              }}
            >
              Feels Like
            </p>

            <h3
              className="text-3xl font-bold mt-2"
              style={{
                color: theme.textPrimary,
              }}
            >
              {Math.round(weather.main.feels_like)}°
            </h3>
          </div>

          <div
            className="rounded-3xl p-6"
            style={{
              background: theme.glass,
              border: `1px solid ${theme.glassBorder}`,
              backdropFilter: "blur(20px)",
            }}
          >
            <p
              className="text-sm"
              style={{
                color: theme.textSecondary,
              }}
            >
              Humidity
            </p>

            <h3
              className="text-3xl font-bold mt-2"
              style={{
                color: theme.textPrimary,
              }}
            >
              {weather.main.humidity}%
            </h3>
          </div>

          <div
            className="rounded-3xl p-6"
            style={{
              background: theme.glass,
              border: `1px solid ${theme.glassBorder}`,
              backdropFilter: "blur(20px)",
            }}
          >
            <p
              className="text-sm"
              style={{
                color: theme.textSecondary,
              }}
            >
              Wind
            </p>

            <h3
              className="text-3xl font-bold mt-2"
              style={{
                color: theme.textPrimary,
              }}
            >
              {weather.wind.speed} m/s
            </h3>
          </div>

          <div
            className="rounded-3xl p-6"
            style={{
              background: theme.glass,
              border: `1px solid ${theme.glassBorder}`,
              backdropFilter: "blur(20px)",
            }}
          >
            <p
              className="text-sm"
              style={{
                color: theme.textSecondary,
              }}
            >
              Visibility
            </p>

            <h3
              className="text-3xl font-bold mt-2"
              style={{
                color: theme.textPrimary,
              }}
            >
              {(weather.visibility / 1000).toFixed(1)} km
            </h3>
          </div>

        </motion.div>

        {/* 5-Day Forecast */}

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-10"
        >
          <h2
            className="text-xl font-semibold mb-5"
            style={{
              color: theme.textPrimary,
            }}
          >
            5-Day Forecast
          </h2>

          <div className="space-y-4">
            {dailyForecast.map((item) => (
              <ForecastCard
                key={item.dt}
                forecast={item}
                theme={theme}
              />
            ))}
          </div>
        </motion.div>

        {/* Farming Tip */}

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mt-10"
        >
          <FarmingTip weather={weather} />
        </motion.div>
      </div>

      {/* Refresh Spinner */}

            {/* Refresh Spinner */}

      <AnimatePresence>
        {refreshing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: 1,
                ease: "linear",
              }}
              className="w-16 h-16 rounded-full border-4 border-white/20 border-t-white"
            />
          </motion.div>
        )}
      </AnimatePresence>
    
  </WeatherBackground>
);
}