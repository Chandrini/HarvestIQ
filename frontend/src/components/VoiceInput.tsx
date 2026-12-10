import { Mic, Square, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = { disabled: boolean; append: (text: string) => void; onActive: (active: boolean) => void };

export default function VoiceInput({ disabled, append, onActive }: Props) {
  const [language, setLanguage] = useState("mixed");
  const [phase, setPhase] = useState("idle");
  const [notice, setNotice] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const worker = useRef<Worker | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach(track => track.stop());
      worker.current?.terminate();
    };
  }, []);

  function finish(message: string) {
    if (!mounted.current) return;
    setPhase("idle");
    setNotice(message);
    onActive(false);
  }
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setNotice("Microphone access requires HTTPS or localhost and a browser with recording support.");
      return;
    }
    setPhase("starting");
    onActive(true);
    setNotice("");
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { mic.getTracks().forEach(track => track.stop()); return; }
      stream.current = mic;
      const rec = new MediaRecorder(mic);
      recorder.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        clearTimeout(timer.current);
        mic.getTracks().forEach(track => track.stop());
        if (!mounted.current) return;
        setPhase("transcribing");
        try {
          const audio = new OfflineAudioContext(1, 1, 16000);
          const decoded = await audio.decodeAudioData(await new Blob(chunks).arrayBuffer());
          const samples = decoded.getChannelData(0).slice();
          if (!mounted.current) return;
          if (!samples.some(v => Math.abs(v) > 0.003)) { finish("No speech detected. Try again."); return; }
          worker.current ??= new Worker(new URL("../features/voice.worker.ts", import.meta.url), { type: "module" });
          worker.current.onmessage = ({ data }) => {
            if (!mounted.current) return;
            if (data.text) append(data.text);
            finish(data.error || (data.text ? "Review the transcript, then send." : "No speech detected. Try again."));
          };
          worker.current.onerror = () => {
            worker.current?.terminate();
            worker.current = null;
            finish("Voice model unavailable. Try again or type your message.");
          };
          worker.current.postMessage({ samples, language }, [samples.buffer]);
        } catch { finish("Could not read the recording. Try again."); }
      };
      rec.start();
      setPhase("recording");
      timer.current = setTimeout(() => { if (rec.state === "recording") rec.stop(); }, 60000);
    } catch {
      stream.current?.getTracks().forEach(track => track.stop());
      finish("Microphone unavailable. Check your browser’s microphone permission.");
    }
  }
  const action = phase === "recording" ? "Stop recording" : phase === "starting" ? "Opening microphone" :
    phase === "transcribing" ? "Transcribing on this device" : "Start voice recording";
  return <div className="conversation-voice">
    <button className="voice-mic" type="button" aria-label={action} title={action}
      aria-pressed={phase === "recording"} disabled={disabled || (phase !== "idle" && phase !== "recording")}
      onClick={() => phase === "recording" ? recorder.current?.stop() : void start()}>
      {phase === "recording" ? <Square size={18}/> : phase === "idle" ? <Mic size={20}/> : <LoaderCircle size={20} className="animate-spin"/>}
    </button>
    <select aria-label="Voice language" title="Voice language" value={language} disabled={phase !== "idle" || disabled} onChange={e => setLanguage(e.target.value)}>
      <option value="mixed">Tanglish</option><option value="ta">தமிழ்</option><option value="en">English</option>
    </select>
    {(notice || phase !== "idle") && <small role="status">{notice || (phase === "recording" ? "Recording · tap to stop (up to 1 minute)" : phase === "transcribing" ? "Transcribing… first use may download the speech model." : action)}</small>}
  </div>;
}
