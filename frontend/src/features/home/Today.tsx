import { useEffect, useState } from "react";
import { describe, FARM_NAME, fieldNote, getForecast } from "../../services/forecast";
import type { Forecast } from "../../services/forecast";

export default function Today() {
  const [f, setF] = useState<Forecast | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getForecast().then(setF).catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="pt-4 text-[15px] text-muted">Weather is unavailable right now. Check your connection.</p>;
  if (!f) return <p className="pt-4 text-[15px] text-muted">Loading the sky…</p>;

  const rain = f.daily.precipitation_probability_max[0] ?? 0;
  const day = (iso: string, i: number) =>
    i === 0 ? "Today" : new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" });

  return (
    <div>
      <div className="flex items-end gap-5 pt-4">
        <p className="num text-7xl leading-none font-medium tracking-tight">
          {Math.round(f.current.temperature_2m)}<span className="text-3xl text-muted">°C</span>
        </p>
        <div className="pb-1.5">
          <p className="text-lg font-medium">{describe(f.current.weather_code)}</p>
          <p className="eyebrow">{FARM_NAME}</p>
        </div>
      </div>

      <dl className="num mt-4 grid grid-cols-3 border-y border-rule text-sm">
        {[
          ["Humidity", `${f.current.relative_humidity_2m}%`],
          ["Wind", `${Math.round(f.current.wind_speed_10m)} km/h`],
          ["Rain today", `${rain}%`],
        ].map(([k, v]) => (
          <div key={k} className="border-r border-rule py-2.5 pl-3 first:pl-0 last:border-r-0">
            <dt className="eyebrow normal-case">{k}</dt>
            <dd className="text-lg font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 border-l-[3px] border-accent bg-paper-2 px-3 py-2.5 text-[15px] leading-snug">
        <span className="eyebrow mr-2 text-accent">Field note</span>
        {fieldNote(f)}
      </p>

      <ul className="mt-4 grid grid-cols-4 text-sm">
        {f.daily.time.map((t, i) => (
          <li key={t} className="border-r border-rule px-2 first:pl-0 last:border-r-0">
            <p className="eyebrow">{day(t, i)}</p>
            <p className="num mt-0.5">
              {Math.round(f.daily.temperature_2m_max[i])}° <span className="text-muted">{Math.round(f.daily.temperature_2m_min[i])}°</span>
            </p>
            <p className="text-xs text-muted">{describe(f.daily.weather_code[i])}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
