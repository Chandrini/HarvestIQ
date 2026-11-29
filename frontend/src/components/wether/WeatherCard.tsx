import { motion } from "framer-motion";
import { FiDroplet, FiWind, FiSunrise, FiSunset } from "react-icons/fi";
import type { SkyTheme } from "./WeatherTheme";

interface Props {
  weather: any;
  theme: SkyTheme;
}

export default function WeatherCard({
  weather,
  theme,
}: Props) {
  const icon = `https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`;

  const sunrise = new Date(
    weather.sys.sunrise * 1000
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const sunset = new Date(
    weather.sys.sunset * 1000
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 40,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.6,
      }}
      className="rounded-[40px] overflow-hidden p-8 shadow-2xl"
      style={{
        background: theme.glass,
        border: `1px solid ${theme.glassBorder}`,
        backdropFilter: "blur(30px)",
      }}
    >
      {/* Top */}

      <div className="flex flex-col lg:flex-row justify-between items-center gap-8">

        {/* Left */}

        <div>

          <p
            className="text-lg"
            style={{
              color: theme.textSecondary,
            }}
          >
            {weather.name}, {weather.sys.country}
          </p>

          <motion.h1
            animate={{
              scale: [1, 1.02, 1],
            }}
            transition={{
              repeat: Infinity,
              duration: 5,
            }}
            className="text-7xl md:text-8xl font-light mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {Math.round(weather.main.temp)}°
          </motion.h1>

          <p
            className="text-2xl capitalize mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {weather.weather[0].description}
          </p>

          <p
            className="mt-3"
            style={{
              color: theme.textSecondary,
            }}
          >
            Feels like {Math.round(weather.main.feels_like)}°
          </p>

        </div>

        {/* Right */}

        <motion.img
          animate={{
            y: [0, -8, 0],
          }}
          transition={{
            repeat: Infinity,
            duration: 4,
          }}
          src={icon}
          alt={weather.weather[0].main}
          className="w-44 h-44"
        />

      </div>

      {/* Divider */}

      <div
        className="my-8 h-px"
        style={{
          background: theme.glassBorder,
        }}
      />

      {/* Bottom Grid */}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">

        <div>

          <div className="flex items-center gap-2">

            <FiDroplet
              color={theme.accent}
            />

            <span
              style={{
                color: theme.textSecondary,
              }}
            >
              Humidity
            </span>

          </div>

          <h2
            className="text-2xl font-semibold mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {weather.main.humidity}%
          </h2>

        </div>

        <div>

          <div className="flex items-center gap-2">

            <FiWind
              color={theme.accent}
            />

            <span
              style={{
                color: theme.textSecondary,
              }}
            >
              Wind
            </span>

          </div>

          <h2
            className="text-2xl font-semibold mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {weather.wind.speed} m/s
          </h2>

        </div>

        <div>

          <div className="flex items-center gap-2">

            <FiSunrise
              color={theme.accent}
            />

            <span
              style={{
                color: theme.textSecondary,
              }}
            >
              Sunrise
            </span>

          </div>

          <h2
            className="text-xl font-semibold mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {sunrise}
          </h2>

        </div>

        <div>

          <div className="flex items-center gap-2">

            <FiSunset
              color={theme.accent}
            />

            <span
              style={{
                color: theme.textSecondary,
              }}
            >
              Sunset
            </span>

          </div>

          <h2
            className="text-xl font-semibold mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {sunset}
          </h2>

        </div>

      </div>

      {/* Extra Stats */}

      <div className="grid md:grid-cols-2 gap-5 mt-8">

        <div
          className="rounded-2xl p-5"
          style={{
            background: "rgba(255,255,255,.08)",
          }}
        >
          <p
            style={{
              color: theme.textSecondary,
            }}
          >
            Pressure
          </p>

          <h3
            className="text-2xl font-bold mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {weather.main.pressure} hPa
          </h3>

        </div>

        <div
          className="rounded-2xl p-5"
          style={{
            background: "rgba(255,255,255,.08)",
          }}
        >
          <p
            style={{
              color: theme.textSecondary,
            }}
          >
            Visibility
          </p>

          <h3
            className="text-2xl font-bold mt-2"
            style={{
              color: theme.textPrimary,
            }}
          >
            {(weather.visibility / 1000).toFixed(1)} km
          </h3>

        </div>

      </div>
    </motion.div>
  );
}