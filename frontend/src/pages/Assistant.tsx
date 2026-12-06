import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Camera, Send, Sprout } from "lucide-react";
import "./Assistant.css";
import type { FormEvent } from "react";
import VoiceInput from "../components/VoiceInput";
import { Link } from "react-router-dom";
import { API_URL, readError } from "../shared/api";

type Fact = { id: string; kind: string; value: string; source: string };
type Turn = { time: string; message: string; reply: string; ai_observations: string[] };
type Dashboard = {
  revision: number; facts: Fact[]; history: Turn[];
  prices: { commodity: string; demo: boolean; markets: { market: string; date: string; modal_per_kg: number }[] }[];
  weather: { place?: string; status?: string; data?: { current: { temperature_2m: number; relative_humidity_2m: number; time: string } } };
};

export default function Assistant() {
  const [token, setToken] = useState(() => sessionStorage.getItem("farmToken") || "");
  const [dashboard, setDashboard] = useState<Dashboard>();
  const [lastReply, setLastReply] = useState<(Turn & { revision: number })>();
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [draft, setDraft] = useState("");
  const [voiceActive, setVoiceActive] = useState(false);
  const [refresh, setRefresh] = useState(0);
  function signOut() {
    sessionStorage.removeItem("farmToken");
    setToken("");
    setDraft("");
    setVoiceActive(false);
    setDashboard(undefined);
    setLastReply(undefined);
  }
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetch(API_URL + "/api/farm/dashboard", {
      headers: { Authorization: "Bearer " + token }, signal: controller.signal,
    }).then(async res => {
      if (res.status === 401) signOut();
      if (!res.ok) throw await readError(res);
      const data = await res.json();
      if (!controller.signal.aborted) setDashboard(data);
    }).catch(err => { if (!controller.signal.aborted) setError(String(err)); });
    return () => controller.abort();
  }, [token, refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (voiceActive || busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") || "login";
    setBusy(true);
    setError("");
    try {
      if (!token) {
        const res = await fetch(API_URL + "/api/auth/" + action, { method: "POST",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(data)) });
        if (!res.ok) throw await readError(res);
        const key = (await res.json()).access_token;
        sessionStorage.setItem("farmToken", key);
        setToken(key);
      } else {
        setSending(true);
        const photo = data.get("photo");
        if (photo instanceof File && !photo.size) data.delete("photo");
        const res = await fetch(API_URL + "/api/farm/chat", { method: "POST",
          headers: { Authorization: "Bearer " + token }, body: data });
        if (res.status === 401) signOut();
        if (!res.ok) throw await readError(res);
        setLastReply(await res.json());
        form.reset();
        setPhotoName("");
        setDraft("");
        setRefresh(n => n + 1);
      }
    } catch (err) { setError(String(err)); }
    finally { setBusy(false); setSending(false); }
  }
  async function updateFact(f: Fact, remove = false) {
    if (remove && !window.confirm("Remove “" + f.value + "” from your saved farm details?")) return;
    const value = remove ? f.value : window.prompt("Correct this farm detail", f.value)?.trim();
    if (!value || !dashboard) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(API_URL + "/api/farm/memory/" + f.id + (remove ? "?revision=" + dashboard.revision : ""), { method: remove ? "DELETE" : "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: remove ? undefined : JSON.stringify({ revision: dashboard.revision, value }) });
      if (!res.ok) throw await readError(res);
      const saved = await res.json();
      setDashboard(old => old && ({
        ...old, revision: saved.revision,
        facts: old.facts.filter(item => item.id !== f.id).concat(remove ? [] : [saved.fact]),
      }));
    } catch (err) { setError(String(err)); }
    finally { setBusy(false); setRefresh(n => n + 1); }
  }
  const history = dashboard?.history ?? [];
  const turns = lastReply && lastReply.revision > (dashboard?.revision ?? -1) ? [...history, lastReply] : history;
  const weather = dashboard?.weather;
  return <section className="farm-workspace">
    <header className="farm-cover"><div><span lang="ta">பண்ணை உதவியாளர்</span><h1>Farm assistant</h1></div></header>
    {error && <p role="alert">{error}</p>}
    {!token ? <form onSubmit={submit} className="farm-login grid gap-3">
      <label>Email <input name="email" type="email" required /></label>
      <label>Password <input name="password" type="password" required minLength={8} /></label>
      <button disabled={busy} value="login">Sign in</button>
      <button disabled={busy} value="register">Register first farm owner</button>
    </form> : <div className="farm-columns"><div className="farm-chat">
      {turns.slice(-5).map((t, i) => <article key={i} className="farm-turn">
        <p className="farm-question">{t.message || "Crop photo"}</p><p className="farm-byline"><Sprout size={16}/> HarvestIQ</p><div className="farm-answer"><Markdown remarkPlugins={[remarkGfm]}>{t.reply}</Markdown></div>
        {t.ai_observations.map((s, j) => <small key={j}>Photo observation · {s} </small>)}
      </article>)}
      <form onSubmit={submit} className="farm-composer">
        {sending && <p role="status">Waiting for the local assistant. Keep this page open.</p>}
        <VoiceInput disabled={busy} onActive={setVoiceActive} append={text => setDraft(old => [old.trim(), text].filter(Boolean).join(" ").slice(0, 4000))} />
        <textarea value={draft} onChange={e => setDraft(e.target.value)} name="message" aria-label="Message" placeholder="Ask in Tamil, Tanglish or English" maxLength={4000} />
        <div className="farm-actions"><label className="farm-photo"><Camera size={18}/>{photoName || "Add crop photo"}<input name="photo" type="file" accept="image/*" onChange={e => setPhotoName(e.target.files?.[0]?.name || "")} /></label>
        <button className="farm-send" disabled={busy || voiceActive || (!draft.trim() && !photoName)}><Send size={16}/>{busy ? "Working…" : "Send"}</button></div>
      </form>
      </div><aside className="farm-summary"><h2>My farm</h2>{dashboard && !dashboard.facts.length && <p>Tell the assistant what you grow to start your farm profile.</p>}
      {dashboard?.facts.map(f => <p key={f.id}><small>{f.kind} · {f.source === "farmer_edited" ? "Edited by you" : f.source === "farmer_reported" ? "Reported by you" : "Saved detail"}</small> <b>{f.value}</b> <button disabled={busy} onClick={() => updateFact(f)}>Edit</button> <button disabled={busy} onClick={() => updateFact(f, true)}>Remove</button></p>)}
      {weather?.data && <p>{weather.place} · {weather.data.current.temperature_2m} °C · {weather.data.current.relative_humidity_2m}% humidity · Open-Meteo · {weather.data.current.time}</p>}
      {weather?.status && <p>Weather · {weather.status.replaceAll("_", " ")}</p>}
      {dashboard?.prices.map(p => <div key={p.commodity}><strong>{p.commodity} · {p.demo ? "Demo" : "Agmarknet"}</strong>
        {p.markets.length ? p.markets.map(m => <p key={m.market + m.date}>{m.market} · ₹{m.modal_per_kg}/kg · {m.date}</p>) : <p>No recent quotes available.</p>}</div>)}
      <button disabled={busy} onClick={signOut}>Sign out</button>
    </aside></div>}
    <p><Link to="/today">Open today’s overview</Link></p>
  </section>;
}
