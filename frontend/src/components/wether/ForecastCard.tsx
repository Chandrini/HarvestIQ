import { motion } from "framer-motion";
import type { SkyTheme } from "./WeatherTheme";

interface Props {
  forecast: any;
  theme: SkyTheme;
  hourly?: boolean;
}

export default function ForecastCard({
  forecast,
  theme,
  hourly = false,
}: Props) {
  const date = new Date(forecast.dt * 1000);

  const day = date.toLocaleDateString([], {
    weekday: "short",
  });

  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    hour12: true,
  });

  const icon = `https://openweathermap.org/img/wn/${forecast.weather[0].icon}@2x.png`;

  if (hourly) {
    return (
      <motion.div
        whileHover={{
          scale: 1.05,
        }}
        className="rounded-3xl p-5 text-center min-w-[120px]"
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
          {time}
        </p>

        <img
          src={icon}
          alt={forecast.weather[0].main}
          className="mx-auto w-16 h-16"
        />

        <h3
          className="text-2xl font-semibold"
          style={{
            color: theme.textPrimary,
          }}
        >
          {Math.round(forecast.main.temp)}°
        </h3>
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{
        scale: 1.02,
      }}
      className="flex items-center justify-between rounded-3xl px-6 py-5"
      style={{
        background: theme.glass,
        border: `1px solid ${theme.glassBorder}`,
        backdropFilter: "blur(20px)",
      }}
    >
      {/* Day */}
      <div className="w-20">
        <h3
          className="text-lg font-semibold"
          style={{
            color: theme.textPrimary,
          }}
        >
          {day}
        </h3>
      </div>

      {/* Icon */}
      <div className="flex items-center gap-3">
        <img
          src={icon}
          alt={forecast.weather[0].main}
          className="w-14 h-14"
        />

        <span
          className="capitalize"
          style={{
            color: theme.textSecondary,
          }}
        >
          {forecast.weather[0].description}
        </span>
      </div>

      {/* Temp */}
      <div>
        <h2
          className="text-2xl font-bold"
          style={{
            color: theme.textPrimary,
          }}
        >
          {Math.round(forecast.main.temp)}°
        </h2>
      </div>
    </motion.div>
  );
}