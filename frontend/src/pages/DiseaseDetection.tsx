import { useEffect, useRef, useState } from "react";
import { Camera, ScanLine, X } from "lucide-react";
import PageTitle from "../components/ui/PageTitle";
import Notice from "../components/ui/Notice";
import { API_URL, readError } from "../shared/api";

type Report = {
  crop: string; status: "possible_issue" | "no_visible_issue" | "unclear";
  observations: string[];
  possibilities: { name: string; reason: string; reference_ids: string[] }[];
  next_checks: string[];
  references: { id: string; name: string; guidance: string; url: string }[];
};

export default function DiseaseDetection() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const [opening, setOpening] = useState(false);
  const [camera, setCamera] = useState(false);
  const [file, setFile] = useState<File>();
  const [photo, setPhoto] = useState("");
  const [crop, setCrop] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function stop() {
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    setCamera(false);
  }
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stream.current?.getTracks().forEach(t => t.stop()); };
  }, []);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    if (camera && video.current) video.current.srcObject = stream.current;
  }, [camera]);
  async function openCamera() {
    setError(""); setOpening(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (!mounted.current) { media.getTracks().forEach(t => t.stop()); return; }
      stream.current = media;
      setCamera(true);
    } catch { setError("Camera unavailable. Choose a photo instead, or allow camera access over HTTPS."); }
    finally { setOpening(false); }
  }
  function pick(image: File) {
    stop();
    setFile(image);
    setPhoto(URL.createObjectURL(image));
    setReport(undefined);
    setError("");
  }
  function capture() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    canvas.toBlob(blob => { if (blob && mounted.current) pick(new File([blob], "leaf.jpg", { type: "image/jpeg" })); }, "image/jpeg", 0.9);
  }
  async function scan() {
    if (!file || busy) return;
    setBusy(true); setError("");
    const form = new FormData();
    form.append("file", file); form.append("crop", crop); form.append("symptoms", symptoms);
    const token = sessionStorage.getItem("farmToken");
    try {
      const res = await fetch(API_URL + "/api/disease/scan", {
        method: "POST", body: form, headers: token ? { Authorization: "Bearer " + token } : {},
      });
      if (!res.ok) throw await readError(res);
      setReport(await res.json());
    } catch (err) { setError(String(err)); }
    finally { setBusy(false); }
  }
  return <div className="field-page field-doctor">
    <PageTitle en="Crop doctor" ta="நோய் கண்டறிதல்" note="Scan a damaged leaf to explore possible causes and practical next steps." />
    <section className="grid gap-5 pt-6 md:grid-cols-2">
      <div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-ink/90 text-paper">
          {camera ? <video ref={video} autoPlay playsInline muted className="h-full w-full object-contain" /> :
            photo ? <img src={photo} alt="Leaf selected for analysis" className="h-full w-full object-contain" /> :
            <div className="grid h-full place-content-center text-center"><ScanLine size={64} className="mx-auto mb-4" /><p>Position one affected leaf in the frame</p></div>}
          {camera && <button aria-label="Close camera" onClick={stop} className="absolute right-3 top-3 rounded-full bg-ink p-3"><X /></button>}
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          {camera ? <button onClick={capture} className="bg-ink px-5 py-3 text-paper">Capture leaf</button> :
            <button disabled={busy || opening} onClick={openCamera} className="flex items-center gap-2 bg-ink px-5 py-3 text-paper"><Camera size={18}/> Scan leaf</button>}
          <label className="cursor-pointer border border-ink px-5 py-3">Choose photo<input disabled={busy || opening} type="file" accept="image/*" className="sr-only" onChange={e => { if (e.target.files?.[0]) pick(e.target.files[0]); e.target.value = ""; }}/></label>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <label>Crop (optional)<input value={crop} onChange={e => setCrop(e.target.value)} placeholder="Cucumber, coconut, amla…" maxLength={100} className="mt-2 block w-full border border-rule bg-paper p-3"/></label>
        <label>Symptoms (optional)<textarea value={symptoms} onChange={e => setSymptoms(e.target.value)} placeholder="Yellow spots, when they appeared…" maxLength={1000} className="mt-2 block w-full border border-rule bg-paper p-3"/></label>
        <button disabled={!file || busy || camera || opening} onClick={scan} className="min-h-14 bg-ink px-5 text-paper disabled:opacity-50">{busy ? "Examining leaf…" : "Identify possible causes"}</button>
        <p className="text-sm text-muted">Use daylight and a sharp photo. Leaf appearance alone may be insufficient to confirm a disease.</p>
      </div>
    </section>
    {error && <Notice tone="warn">{error}</Notice>}
    {report && <section className="mt-8 space-y-5 border-t border-rule pt-6" aria-live="polite">
      <p className="text-muted">{report.crop} · Preliminary visual assessment</p>
      <h2 className="font-display text-3xl">{report.status === "unclear" ? "More detail needed" : report.status === "no_visible_issue" ? "No clear visible damage" : "Possible causes"}</h2>
      <ul className="list-disc pl-5">{report.observations.map((item,i) => <li key={i}>{item}</li>)}</ul>
      {report.possibilities.map((finding,i) => <article key={i} className="border border-rule bg-paper p-4">
        <h3 className="text-xl font-medium">{finding.name}</h3><p>{finding.reason}</p>
        {!finding.reference_ids.length && <p className="text-sm text-muted">Reference confirmation needed.</p>}
      </article>)}
      <h3 className="text-xl font-medium">What to check next</h3>
      <ul className="list-disc pl-5">{report.next_checks.map((item,i) => <li key={i}>{item}</li>)}</ul>
      <h3 className="text-xl font-medium">Management and prevention</h3>
      {report.references.length ? report.references.map(ref => <article key={ref.id} className="border-b border-rule pb-4"><strong>{ref.name}</strong><p>{ref.guidance}</p><a className="underline" href={ref.url} target="_blank" rel="noreferrer">Agricultural reference</a></article>) : <p>Confirm the cause with an agricultural extension specialist before changing treatment.</p>}
      <p className="text-sm text-muted">Confirm the cause before applying pesticides or adjusting fertilizer.</p>
    </section>}
  </div>;
}
