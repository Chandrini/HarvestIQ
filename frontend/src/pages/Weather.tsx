import { useEffect, useState } from "react";
import Sky from "../features/weather/Sky";
import Notice from "../components/ui/Notice";
import PageTitle from "../components/ui/PageTitle";
import Hourly from "../features/weather/Hourly";
import Week from "../features/weather/Week";
import { describe, FARM_NAME, getWeek, sprayWindow, todaysHours } from "../services/forecast";
import type { Week as WeekData } from "../services/forecast";

export default function Weather() {
  const [w, setW] = useState<WeekData | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  const [position, setPosition] = useState<Pick<GeolocationCoordinates, "latitude" | "longitude">>();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [place, setPlace] = useState("");
  useEffect(() => {
    if (!position) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const query = new URLSearchParams({ latitude: String(position.latitude), longitude: String(position.longitude), localityLanguage: "en" });
    fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?" + query, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        const parts = [data.locality, data.city, data.principalSubdivision].filter(Boolean);
        const label = [...new Set(parts)].join(", ");
        if (!label) throw new Error();
        if (active) setPlace(label);
      }).catch(() => {
        if (active) setLocationError("Place name unavailable. The forecast uses your device coordinates.");
      }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [position]);
  function locate() {
    setLocationError("");
    if (!navigator.geolocation) { setLocationError("Location is unavailable in this browser."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setPlace("");
      setPosition({ latitude: coords.latitude, longitude: coords.longitude });
      setLocating(false);
    }, () => {
      setLocating(false);
      setLocationError("Could not get your location. Allow location access in browser settings and retry.");
    }, { timeout: 15000, maximumAge: 60000 });
  }

  useEffect(() => {
    let active = true;
    setW(null);
    setFailed(false);
    getWeek(position?.latitude.toString(), position?.longitude.toString())
      .then(result => { if (active) setW(result); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [tries, position]);

  const hours = w ? todaysHours(w) : [];
  const rainToday = w?.daily.precipitation_probability_max[0] ?? 0;

  return (
    <div className="field-page field-weather">
      <PageTitle en="Weather" ta="வானிலை" note={`Forecast for ${position ? (place || `${position.latitude.toFixed(3)}°, ${position.longitude.toFixed(3)}°`) : FARM_NAME + " (configured default)"}, from Open-Meteo.`} />

      <button className="min-h-12 border border-ink px-5" onClick={locate} disabled={locating}>
        {locating ? "Finding location…" : "Use my current location"}
      </button>
      {locationError && <p role="alert">{locationError}</p>}

      {failed && (
        <>
          <Notice tone="warn">Weather is unavailable right now. Check your connection and try again.</Notice>
          <button onClick={() => setTries((t) => t + 1)} className="mt-4 min-h-12 border border-ink px-5">Try again</button>
        </>
      )}
      {!w && !failed && <p className="pt-6 text-muted">Loading the sky…</p>}

      {w && (
        <>
          <section className="pt-7">
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-br from-sky-100 via-slate-50 to-white p-5 sm:p-8">
              <Sky code={w.current.weather_code} day={Boolean(w.current.is_day)} size={68}/>
              <p className="num text-7xl leading-none font-medium tracking-tight">
                {Math.round(w.current.temperature_2m)}<span className="text-3xl text-muted">°C</span>
              </p>
              <div className="pb-1.5">
                <p className="text-lg font-medium">{describe(w.current.weather_code)}</p>
                <p className="eyebrow">Updated {w.current.time.slice(11,16)} local time</p>
              </div>
            </div>
            <dl className="num mt-4 grid grid-cols-3 border-y border-rule text-sm">
              {[
                ["Humidity", `${w.current.relative_humidity_2m}%`],
                ["Wind", `${Math.round(w.current.wind_speed_10m)} km/h`],
                ["Rain today", `${rainToday}%`],
              ].map(([k, v]) => (
                <div key={k} className="border-r border-rule py-2.5 pl-3 first:pl-0 last:border-r-0">
                  <dt className="eyebrow normal-case">{k}</dt>
                  <dd className="text-lg font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="pt-9">
            <h2 className="font-display text-2xl font-medium">Today, hour by hour</h2>
            <p className="mt-1 mb-3 border-l-[3px] border-accent bg-paper-2 px-3 py-2.5 text-[15px] leading-snug">
              <span className="eyebrow mr-2 text-accent">Field note</span>
              {sprayWindow(hours)}
            </p>
            <Hourly hours={hours} />
          </section>

          <section className="pt-9">
            <h2 className="font-display text-2xl font-medium">The week ahead</h2>
            <div className="mt-3"><Week week={w} /></div>
          </section>
        </>
      )}
    </div>
  );
}
