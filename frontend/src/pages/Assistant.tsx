import { useEffect, useState } from "react";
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
        setDraft("");
        setRefresh(n => n + 1);
      }
    } catch (err) { setError(String(err)); }
    finally { setBusy(false); setSending(false); }
  }
  async function edit(f: Fact) {
    const value = window.prompt("Correct this farm detail", f.value)?.trim();
    if (!value || !dashboard) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(API_URL + "/api/farm/memory/" + f.id, { method: "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ revision: dashboard.revision, value }) });
      if (!res.ok) throw await readError(res);
    } catch (err) { setError(String(err)); }
    finally { setBusy(false); setRefresh(n => n + 1); }
  }
  const history = dashboard?.history ?? [];
  const turns = lastReply && lastReply.revision > (dashboard?.revision ?? -1) ? [...history, lastReply] : history;
  const weather = dashboard?.weather;
  return <section className="my-6 space-y-4">
    <h1 className="text-2xl font-semibold">Farm assistant</h1>
    {error && <p role="alert">{error}</p>}
    {!token ? <form onSubmit={submit} className="grid gap-3">
      <label>Email <input name="email" type="email" required /></label>
      <label>Password <input name="password" type="password" required minLength={8} /></label>
      <button disabled={busy} value="login">Sign in</button>
      <button disabled={busy} value="register">Register first farm owner</button>
    </form> : <>
      {turns.slice(-5).map((t, i) => <article key={i} className="border-b py-2">
        <strong>{t.message || "Crop photo"}</strong><p className="whitespace-pre-wrap">{t.reply}</p>
        {t.ai_observations.map((s, j) => <small key={j}>Photo observation · {s} </small>)}
      </article>)}
      <form onSubmit={submit} className="grid gap-3">
        {sending && <p role="status">Waiting for the local assistant. Keep this page open.</p>}
        <VoiceInput disabled={busy} onActive={setVoiceActive} append={text => setDraft(old => [old.trim(), text].filter(Boolean).join(" ").slice(0, 4000))} />
        <textarea value={draft} onChange={e => setDraft(e.target.value)} name="message" aria-label="Message" placeholder="Ask in Tamil, Tanglish or English" maxLength={4000} />
        <input name="photo" type="file" accept="image/*" aria-label="Crop photo" />
        <button disabled={busy || voiceActive}>{busy ? "Working…" : "Send"}</button>
      </form>
      <h2 className="text-xl font-semibold">My farm</h2>
      {dashboard?.facts.map(f => <p key={f.id}>{f.kind} · {f.value} <button disabled={busy} onClick={() => edit(f)}>Edit</button></p>)}
      {weather?.data && <p>{weather.place} · {weather.data.current.temperature_2m} °C · {weather.data.current.relative_humidity_2m}% humidity · Open-Meteo · {weather.data.current.time}</p>}
      {weather?.status && <p>Weather · {weather.status.replaceAll("_", " ")}</p>}
      {dashboard?.prices.map(p => <div key={p.commodity}><strong>{p.commodity} · {p.demo ? "Demo" : "Agmarknet"}</strong>
        {p.markets.length ? p.markets.map(m => <p key={m.market + m.date}>{m.market} · ₹{m.modal_per_kg}/kg · {m.date}</p>) : <p>No recent quotes available.</p>}</div>)}
      <button disabled={busy} onClick={signOut}>Sign out</button>
    </>}
    <p><Link to="/today">Open today’s overview</Link></p>
  </section>;
}
