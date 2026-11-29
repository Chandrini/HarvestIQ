export type SkyTheme = {
  key: string;

  gradient: string;

  glass: string;
  glassBorder: string;

  textPrimary: string;
  textSecondary: string;

  accent: string;

  orb: "sun" | "moon" | "hidden";

  particles: "none" | "rain" | "storm" | "snow" | "fog";

  isDark: boolean;
};

function isNight(
  dt?: number,
  sunrise?: number,
  sunset?: number
) {
  if (!dt || !sunrise || !sunset) {
    const h = new Date().getHours();
    return h < 6 || h >= 19;
  }

  return dt < sunrise || dt > sunset;
}

export function getSkyTheme(
  condition?: string,
  opts?: {
    dt?: number;
    sunrise?: number;
    sunset?: number;
  }
): SkyTheme {
  const night = isNight(
    opts?.dt,
    opts?.sunrise,
    opts?.sunset
  );

  const c = (condition || "Clear").toLowerCase();

  // ---------------- STORM ----------------

  if (c.includes("thunder")) {
    return {
      key: "storm",

      gradient:
        "linear-gradient(180deg,#1d2433 0%,#30384a 45%,#4a5568 100%)",

      glass: "rgba(255,255,255,0.08)",

      glassBorder: "rgba(255,255,255,0.15)",

      accent: "#FFD54A",

      textPrimary: "#FFFFFF",

      textSecondary: "rgba(255,255,255,.75)",

      orb: "hidden",

      particles: "storm",

      isDark: true,
    };
  }

  // ---------------- RAIN ----------------

  if (c.includes("rain") || c.includes("drizzle")) {
    return {
      key: "rain",

      gradient:
        "linear-gradient(180deg,#39495f 0%,#55697f 45%,#70889f 100%)",

      glass: "rgba(255,255,255,.10)",

      glassBorder: "rgba(255,255,255,.15)",

      accent: "#D6F0FF",

      textPrimary: "#FFFFFF",

      textSecondary: "rgba(255,255,255,.75)",

      orb: "hidden",

      particles: "rain",

      isDark: true,
    };
  }

  // ---------------- CLOUDS ----------------

  if (c.includes("cloud")) {
    return {
      key: "clouds",

      gradient: night
        ? "linear-gradient(180deg,#232b3d 0%,#49576d 100%)"
        : "linear-gradient(180deg,#7b95a9 0%,#a8c0d2 100%)",

      glass: night
        ? "rgba(255,255,255,.09)"
        : "rgba(255,255,255,.25)",

      glassBorder: night
        ? "rgba(255,255,255,.15)"
        : "rgba(255,255,255,.45)",

      accent: "#FFFFFF",

      textPrimary: night ? "#FFFFFF" : "#203040",

      textSecondary: night
        ? "rgba(255,255,255,.7)"
        : "rgba(0,0,0,.55)",

      orb: night ? "moon" : "sun",

      particles: "fog",

      isDark: night,
    };
  }

  // ---------------- SNOW ----------------

  if (c.includes("snow")) {
    return {
      key: "snow",

      gradient:
        "linear-gradient(180deg,#7d94ab 0%,#c5d4df 100%)",

      glass: "rgba(255,255,255,.30)",

      glassBorder: "rgba(255,255,255,.55)",

      accent: "#ffffff",

      textPrimary: "#213040",

      textSecondary: "#526170",

      orb: "sun",

      particles: "snow",

      isDark: false,
    };
  }

  // ---------------- CLEAR ----------------

  return {
    key: "clear",

    gradient: night
      ? "linear-gradient(180deg,#0D1733 0%,#223C6B 100%)"
      : "linear-gradient(180deg,#2E88D9 0%,#6CC6FF 100%)",

    glass: night
      ? "rgba(255,255,255,.08)"
      : "rgba(255,255,255,.20)",

    glassBorder: night
      ? "rgba(255,255,255,.12)"
      : "rgba(255,255,255,.40)",

    accent: "#FFFFFF",

    textPrimary: "#FFFFFF",

    textSecondary: "rgba(255,255,255,.75)",

    orb: night ? "moon" : "sun",

    particles: "none",

    isDark: night,
  };
}