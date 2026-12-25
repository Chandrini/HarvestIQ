import { useEffect, useRef, useState } from "react";
import { preparePhoto } from "../shared/photo";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Camera, Send, Sprout, Plus, MessageCircle, PanelLeft, X } from "lucide-react";
import "./Assistant.css";
import type { FormEvent } from "react";
import VoiceInput from "../components/VoiceInput";
import { Link, useNavigate } from "react-router-dom";
import { API_URL, readError } from "../shared/api";

type Fact = { id: string; kind: string; value: string; source: string };
type Turn = { conversation_id?: string; time: string; message: string; reply: string; ai_observations: string[] };
type Dashboard = {
  revision: number; facts: Fact[]; history: Turn[];
  prices: { commodity: string; demo: boolean; markets: { market: string; date: string; modal_per_kg: number }[] }[];
  weather: { place?: string; status?: string; data?: { current: { temperature_2m: number; relative_humidity_2m: number; time: string } } };
};

function newConversationId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join("-");
}

export default function Assistant() {
  const navigate = useNavigate();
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
  const [conversationId, setConversationId] = useState(() => newConversationId());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  function openConversation(id: string) {
    setConversationId(id);
    setDraft("");
    setPhotoName("");
    setSidebarOpen(false);
    setError("");
  }
  function signOut() {
    sessionStorage.removeItem("farmToken");
    setToken("");
    openConversation(newConversationId());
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
        if (action === "login") data.delete("invite_code");
        const res = await fetch(API_URL + "/api/auth/" + action, { method: "POST",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(data)) });
        if (!res.ok) throw await readError(res);
        const key = (await res.json()).access_token;
        sessionStorage.setItem("farmToken", key);
        setToken(key);
        navigate("/today", { replace: true });
      } else {
        setSending(true);
        data.set("conversation_id", conversationId);
        const photo = data.get("photo");
        if (photo instanceof File && !photo.size) data.delete("photo");
        else if (photo instanceof File) data.set("photo", await preparePhoto(photo));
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
  const allTurns = lastReply && !history.some(t => t.time === lastReply.time && t.conversation_id === lastReply.conversation_id)
    ? [...history, lastReply] : history;
  const threads = new Map<string, {title: string; time: string}>();
  for (const turn of allTurns) {
    const id = turn.conversation_id || "legacy";
    threads.set(id, {title: threads.get(id)?.title || (id === "legacy" ? "Earlier conversations" : turn.message.trim().slice(0, 75) || "Crop photo"), time: turn.time});
  }
  const turns = allTurns.filter(t => (t.conversation_id || "legacy") === conversationId);
  useEffect(() => {
    const panel = messagesRef.current;
    if (panel) panel.scrollTop = turns.length ? panel.scrollHeight : 0;
  }, [conversationId, turns.length, sending]);
  const weather = dashboard?.weather;
  return <section className="farm-workspace">
    {!token && <header className="farm-cover"><div><span lang="ta">பண்ணை உதவியாளர்</span><h1>Farm assistant</h1></div></header>}
    {error && <p role="alert">{error}</p>}
    {!token ? <form onSubmit={submit} className="farm-login grid gap-3">
      <label>Email <input name="email" type="email" required /></label>
      <label>Password <input name="password" type="password" required minLength={8} /></label>
      <button disabled={busy} value="login">Sign in</button>
      <label>Invite code (registration only) <input name="invite_code" type="password" autoComplete="off" /></label>
      <button disabled={busy} value="register">Register first farm owner</button>
    </form> : <div className="conversation-layout">
      <aside className={"conversation-sidebar" + (sidebarOpen ? " is-open" : "")}>
        <div className="conversation-side-head"><h2>Conversations</h2><button className="conversation-close" aria-label="Close history" onClick={() => setSidebarOpen(false)}><X size={20}/></button></div>
        <button className="new-conversation" disabled={busy || voiceActive} onClick={() => openConversation(newConversationId())}><Plus size={18}/> New chat</button>
        <nav aria-label="Chat history">
          {[...threads.entries()].sort((a,b) => b[1].time.localeCompare(a[1].time)).map(([id, thread]) =>
            <button key={id} title={thread.title} aria-current={id === conversationId ? "page" : undefined} disabled={busy || voiceActive} onClick={() => openConversation(id)}><MessageCircle size={16}/><span>{thread.title}</span></button>)}
        </nav>
        <Link to="/today">Today’s overview →</Link>
      </aside>
      <div className="farm-chat conversation-main">
      <header className="conversation-toolbar"><button className="conversation-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-expanded={sidebarOpen}><PanelLeft size={19}/> History</button><strong>Farm assistant</strong><button className="conversation-mobile-new" disabled={busy || voiceActive} onClick={() => openConversation(newConversationId())}><Plus size={18}/> New chat</button></header>
      <div className="conversation-messages" ref={messagesRef}>
      {!turns.length && <div className="conversation-welcome"><Sprout size={30}/><h1>How can I help your farm today?</h1><p>Ask a question, log field work or share a crop photo.</p><div className="conversation-prompts">{["What are today’s crop prices?", "What is the weather at my farm?", "Help me check a crop leaf"].map(prompt => <button key={prompt} onClick={() => setDraft(prompt)}>{prompt}</button>)}</div></div>}
      {turns.map((t, i) => <article key={i} className="farm-turn">
        <p className="farm-question">{t.message || "Crop photo"}</p><p className="farm-byline"><Sprout size={16}/> HarvestIQ</p><div className="farm-answer"><Markdown remarkPlugins={[remarkGfm]}>{t.reply}</Markdown></div>
        {!t.reply.includes("**Recorded visual observations**") && t.ai_observations.map((s, j) => <small key={j}>Photo observation · {s} </small>)}
      </article>)}
      </div><form key={conversationId} onSubmit={submit} className="farm-composer">
        {sending && <p role="status">HarvestIQ is working…</p>}
        <textarea value={draft} onChange={e => setDraft(e.target.value)} name="message" aria-label="Message" placeholder="Ask in Tamil, Tanglish or English" maxLength={4000} />
        <div className="farm-actions"><div className="composer-tools"><label className="farm-photo"><Camera size={18}/>{photoName || "Add crop photo"}<input name="photo" type="file" accept="image/*" onChange={e => setPhotoName(e.target.files?.[0]?.name || "")} /></label>
        <VoiceInput disabled={busy} onActive={setVoiceActive} append={text => setDraft(old => [old.trim(), text].filter(Boolean).join(" ").slice(0, 4000))} /></div>
        <button className="farm-send" disabled={busy || voiceActive || (!draft.trim() && !photoName)}><Send size={16}/>{busy ? "Working…" : "Send"}</button></div>
      </form>
      </div><details className="farm-summary conversation-memory"><summary>My farm · saved details</summary><h2>My farm</h2>{dashboard && !dashboard.facts.length && <p>Tell the assistant what you grow to start your farm profile.</p>}
      {dashboard?.facts.map(f => <p key={f.id}><small>{f.kind} · {f.source === "farmer_edited" ? "Edited by you" : f.source === "farmer_reported" ? "Reported by you" : "Saved detail"}</small> <b>{f.value}</b> <button disabled={busy} onClick={() => updateFact(f)}>Edit</button> <button disabled={busy} onClick={() => updateFact(f, true)}>Remove</button></p>)}
      {weather?.data && <p>{weather.place} · {weather.data.current.temperature_2m} °C · {weather.data.current.relative_humidity_2m}% humidity · Open-Meteo · {weather.data.current.time}</p>}
      {weather?.status && <p>Weather · {weather.status.replaceAll("_", " ")}</p>}
      {dashboard?.prices.map(p => <div key={p.commodity}><strong>{p.commodity} · {p.demo ? "Demo" : "Agmarknet"}</strong>
        {p.markets.length ? p.markets.map(m => <p key={m.market + m.date}>{m.market} · ₹{m.modal_per_kg}/kg · {m.date}</p>) : <p>No recent quotes available.</p>}</div>)}
      <button disabled={busy} onClick={signOut}>Sign out</button>
    </details></div>}
  </section>;
}
