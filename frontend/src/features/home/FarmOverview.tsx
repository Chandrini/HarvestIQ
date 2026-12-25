import { cropKey } from "../../shared/crops";
import { CloudSun, Leaf, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../shared/api";

import "./FieldDesk.css";

type CropEvent = { crop: string; stage: string; day: string; planned: boolean; evidence: string };
type Farm = {
  as_of: string;
  revision: number;
  location_changes?: {day: string; from: string; to: string}[];
  location_conflict?: boolean;
  crop_events?: CropEvent[];
  scans?: { time: string; crop?: string; source: string; observations: string[] }[];
  scan_unavailable?: boolean;
  facts: { id: string; kind: string; value: string; time?: string; previous_values?: {value: string; time?: string}[] }[];
  weather: { place?: string; data?: { current?: { temperature_2m: number; relative_humidity_2m: number; time: string } } };
  prices: { commodity: string; unavailable?: boolean; latest_report?: string | null; demo: boolean; markets: { market: string; date: string; modal_per_kg: number }[] }[];
  history: { time: string; photo_crop?: string; ai_observations?: string[] }[];
};

export default function FarmOverview({ token }: { token: string }) {
  const [farm, setFarm] = useState<Farm>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetch(API_URL + "/api/farm/dashboard", {
      headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error(response.status === 401 ? "Sign in again to see your farm." : "Your farm overview could not load.");
      const data: Farm = await response.json();
      if (!controller.signal.aborted) setFarm(data);
    }).catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [token, attempt]);

  const [saving, setSaving] = useState(false);
  async function confirmLocation(id: string) {
    if (!farm || saving) return;
    setSaving(true);
    try {
      const result = await fetch(API_URL + "/api/farm/memory/" + encodeURIComponent(id) +
        "/confirm-location?revision=" + farm.revision, {method: "POST", headers: {Authorization: "Bearer " + token}});
      if (!result.ok) throw new Error(result.status === 409 ? "Farm details changed. Retry to see current choices." : "Could not save your location.");
      setFarm(undefined);
      setAttempt(n => n + 1);
    } catch (reason) {setError(reason instanceof Error ? reason.message : "Could not save your location.");}
    finally {setSaving(false);}
  }
  if (error) return <p role="alert">{error} <button onClick={() => setAttempt(attempt + 1)}>Retry</button> · <Link to="/">Farm assistant</Link></p>;
  if (!farm) return <p role="status">Loading your farm…</p>;
  const location = farm.facts.filter(f => f.kind === "location").slice(-1)[0]?.value;
  const current = farm.weather.data?.current;
  const today = farm.as_of.slice(0, 10);
  const events = farm.crop_events || [];
  const scan = farm.scans?.[farm.scans.length - 1];
  const actions: {title: string; detail: string; path: string; link: string}[] = [];
  const harvest = events.filter(e => e.stage === "harvest" && e.planned && e.day === today && !events.some(done => !done.planned && done.stage === e.stage && done.day === today && cropKey(done.crop) === cropKey(e.crop)));
  for (const event of harvest) {
    const quote = farm.prices.find(p => !p.demo && cropKey(p.commodity) === cropKey(event.crop));
    const row = quote?.markets.find(m => m.date === today);
    actions.push({title: event.crop + " harvest planned today",
      detail: row ? row.market + " reported ₹" + row.modal_per_kg + "/kg today. Confirm the buyer’s offer before dispatch."
        : "Your harvest is scheduled for today. Confirm a buyer’s quote before dispatch.",
      path: "/market", link: "Check mandi quotes"});
  }
  if (scan?.observations.length) actions.push({title: "Follow up on the last leaf check",
    detail: (scan.crop || "Crop unconfirmed") + " · " + scan.time.slice(0,10) + " · " + scan.observations[0].split(/(?<=[.!?])\s+/)[0],
    path: "/disease", link: "Record a follow-up"});
  if (!actions.length && !farm.location_conflict) actions.push({title: "Record your next field operation",
    detail: "Tell the assistant which crop you worked on, what you did and when.",
    path: "/", link: "Add a field note"});
  const timeline = [
    ...(farm.location_changes || []).map(c => ({day: c.day, title: "Farm location confirmed", source: "Farmer edit", detail: c.from + " → " + c.to})),
    ...events.map(e => ({day: e.day, title: e.crop + " · " + e.stage, source: e.planned ? "Farmer plan" : "Farmer report", detail: e.evidence})),
    ...(farm.scans || []).map(s => ({day: s.time.slice(0,10), title: s.crop || "Leaf scan", source: "AI observation", detail: s.observations[0]})),
    ...farm.facts.flatMap(f => (f.previous_values || []).map((old, i, edits) => ({
      day: (edits[i+1]?.time || f.time || "").slice(0,10), title: f.kind + " corrected",
      source: "Farmer edit", detail: old.value + " → " + (edits[i+1]?.value || f.value)})))
  ].sort((a,b) => b.day.localeCompare(a.day));
  return <div className="farm-overview">
    <header className="overview-heading">
      <div><p className="font-tamil">என் பண்ணை · My farm</p>
        <h2>{farm.location_conflict ? "Farm overview" : location || "Farm overview"}</h2></div>
      <Link to="/">Edit farm details</Link>
    </header>
    <section className="field-actions" aria-label="Daily farm priorities">
      <header><h3>Today’s field priorities</h3><time>{today}</time></header>
      {farm.location_conflict && <div><section><h4>Which location should we use for this farm?</h4>
        <p>Weather will use the place you confirm. The other entries will move into the timeline.</p>
        {farm.facts.filter(f => f.kind === "location").map(f =>
          <button type="button" disabled={saving} className="location-choice" key={f.id}
            onClick={() => confirmLocation(f.id)}>{f.value}</button>)}</section></div>}
      {actions.map((action,i) => <div key={i}><section><h4>{action.title}</h4>
        <p>{action.detail}</p></section><Link to={action.path}>{action.link} →</Link></div>)}
    </section>
    <div className="overview-cards">
      <article><h3><CloudSun aria-hidden="true" /> Farm weather</h3>
        {current ? <><strong className="overview-metric">{current.temperature_2m}°C</strong>
          <p>{farm.weather.place} · {current.relative_humidity_2m}% humidity</p>
          <small>Outdoor weather · Open-Meteo · {current.time.replace("T", " ")}</small></> :
          <p>{farm.location_conflict ? "Confirm the farm location to load its forecast." : location ? "Weather unavailable for this location." : "Add your farm location to see the forecast."}</p>}
        <Link to="/weather">View forecast →</Link>
      </article>
      <article><h3><Store aria-hidden="true" /> Mandi prices</h3>
        {!farm.prices.length && <p>Add a crop in the assistant to see its market prices.</p>}
        {farm.prices.map(p => <div key={p.commodity}>
          <strong>{p.commodity.split(/\s+[-–—]\s+/).pop()}</strong>
          {p.markets.length ? <><b className="overview-metric">₹{p.markets[0].modal_per_kg}/kg</b>
          <p>{p.markets[0].market} · Highest listed modal price</p>
          <small>{p.demo ? "Demo data" : "Agmarknet"} · {p.markets[0].date}</small></> : <p>{p.unavailable ? "Market service unavailable. Try again shortly." : p.latest_report ? "Last stored report: " + p.latest_report + ". No quote reported today." : "No stored quote for this crop in the tracked markets."}</p>}
        </div>)}<Link to="/market">Compare markets →</Link>
      </article>
    </div>
    <section className="field-ledger">
      <h3><Leaf aria-hidden="true"/> Crop timeline</h3>
      {farm.scan_unavailable && <p>Scan history is temporarily unavailable.</p>}
      {!timeline.length && <p>Your dated field notes and leaf checks will appear here.</p>}
      {timeline.map((item,i) => <details key={i}><summary><time>{item.day}</time>
        <strong>{item.title}</strong><small>{item.source}</small></summary><p>{item.detail}</p></details>)}
    </section>
  </div>;
}
