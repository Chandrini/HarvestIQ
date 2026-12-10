// Open-Meteo: free, no API key.
export const FARM_NAME: string = import.meta.env.VITE_FARM_NAME ?? "Chennai";
const LAT: string = import.meta.env.VITE_FARM_LAT ?? "13.0827";
const LON: string = import.meta.env.VITE_FARM_LON ?? "80.2707";

export type Forecast = {
  current: { temperature_2m: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
};

export async function getForecast(): Promise<Forecast> {
  const q = new URLSearchParams({
    latitude: LAT,
    longitude: LON,
    current: "is_day,temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto",
    forecast_days: "4",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!res.ok) throw new Error("Weather service unavailable");
  return res.json() as Promise<Forecast>;
}

export function describe(code: number) {
  if (code === 0) return "Clear";
  if (code === 1 || code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95) return "Thunderstorm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snow";
  return "Unknown";
}

/** Plain rules of thumb for field work. Not agronomist advice. */
export function fieldNote(f: Forecast): string {
  const rain = f.daily.precipitation_probability_max[0] ?? 0;
  const wind = f.current.wind_speed_10m;
  const temp = f.daily.temperature_2m_max[0] ?? f.current.temperature_2m;
  if (rain >= 60) return `Rain is likely today (${rain}%). Hold off spraying and fertiliser.`;
  if (wind >= 20) return `Windy at ${Math.round(wind)} km/h. Spray drift is a risk, so wait for calmer hours.`;
  if (temp >= 35) return "A hot day. Irrigate early morning or after sunset to cut evaporation.";
  if (rain >= 30) return `Showers are possible (${rain}%). Plan spraying for the dry hours.`;
  return "Dry and calm enough for field work and spraying.";
}

// ---- Full week, used by the Weather page ----
export type Week = {
  current: Forecast["current"] & { time: string; is_day: number };
  hourly: {
    time: string[];
    weather_code: number[];
    is_day: number[];
    temperature_2m: number[];
    precipitation_probability: number[];
    wind_speed_10m: number[];
  };
  daily: Forecast["daily"] & { precipitation_sum: number[]; et0_fao_evapotranspiration: number[] };
};

export async function getWeek(latitude = LAT, longitude = LON): Promise<Week> {
  const q = new URLSearchParams({
    latitude,
    longitude,
    current: "is_day,temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
    hourly: "weather_code,is_day,temperature_2m,precipitation_probability,wind_speed_10m",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,et0_fao_evapotranspiration",
    timezone: "auto",
    forecast_days: "7",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!res.ok) throw new Error("Weather service unavailable");
  return res.json() as Promise<Week>;
}

export type Hour = { code: number; day: boolean; time: string; temp: number; rain: number; wind: number; ok: boolean };

/** Hours from now until 7 pm today. "ok" = calm and dry enough to spray (wind < 15 km/h, rain chance < 30%). */
export function todaysHours(w: Week): Hour[] {
  const now = w.current.time.slice(0, 13);
  const day = w.current.time.slice(0, 10);
  return w.hourly.time
    .map((time, i) => ({
      time,
      code: w.hourly.weather_code[i],
      day: Boolean(w.hourly.is_day[i]),
      temp: w.hourly.temperature_2m[i],
      rain: w.hourly.precipitation_probability[i] ?? 0,
      wind: w.hourly.wind_speed_10m[i],
      ok: (w.hourly.precipitation_probability[i] ?? 0) < 30 && w.hourly.wind_speed_10m[i] < 15,
    }))
    .filter((h) => h.time.slice(0, 10) === day && h.time.slice(0, 13) >= now && Number(h.time.slice(11, 13)) <= 19);
}

const clock = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;
export const hourLabel = (time: string) => clock(Number(time.slice(11, 13)));

/** Longest run of consecutive "ok" hours, as text. */
export function sprayWindow(hours: Hour[]): string {
  let best: Hour[] = [];
  let run: Hour[] = [];
  for (const h of hours) {
    run = h.ok ? [...run, h] : [];
    if (run.length > best.length) best = run;
  }
  if (best.length === 0) return "No good spraying window left today.";
  const start = Number(best[0].time.slice(11, 13));
  const end = Number(best[best.length - 1].time.slice(11, 13)) + 1;
  return `Best spraying window today: ${clock(start)} to ${clock(end)}.`;
}
