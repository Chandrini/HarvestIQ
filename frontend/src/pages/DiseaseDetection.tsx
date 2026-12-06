import { useEffect, useState } from "react";
import Notice from "../components/ui/Notice";
import PageTitle from "../components/ui/PageTitle";
import Capture from "../features/disease/Capture";
import Entry from "../features/disease/Entry";
import Unsure from "../features/disease/Unsure";
import { predictDisease } from "../services/disease";
import type { Diagnosis } from "../services/disease";

export default function DiseaseDetection() {
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Diagnosis | null>(null);
  const [error, setError] = useState("");

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);

  const reset = () => { setFile(null); setPhoto(""); setResult(null); setError(""); setBusy(false); };

  const pick = (f: File) => {
    setFile(f); setPhoto(URL.createObjectURL(f)); setResult(null); setError("");
  };

  const analyse = async () => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      setResult(await predictDisease(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field-page field-doctor">
      <PageTitle
        en="Crop doctor"
        ta="நோய் கண்டறிதல்"
        note="Photograph a leaf. You get the likely problem, how to treat it, and how to stop it coming back."
      />

      {!file && <Capture onPick={pick} />}

      {file && !result && (
        <section className="pt-7">
          <img src={photo} alt="Selected leaf" className="max-h-96 w-full border border-ink object-contain bg-paper-2" />
          {busy ? (
            <div className="mt-5">
              <p className="text-[15px]">Reading the leaf…</p>
              <div className="mt-2 h-0.5 w-full overflow-hidden bg-rule"><div className="sweep h-full w-1/4 bg-laterite" /></div>
            </div>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button onClick={analyse} className="min-h-14 bg-ink px-5 text-lg font-medium text-paper">Analyse</button>
              <button onClick={reset} className="min-h-14 border border-ink px-5 text-lg">Choose another</button>
            </div>
          )}
          {error && <Notice tone="warn">{error}</Notice>}
        </section>
      )}

      {result && (
        <>
          {result.status === "confident" ? <Entry result={result} photo={photo} /> : <Unsure result={result} photo={photo} />}
          <button onClick={reset} className="mt-8 min-h-14 w-full border border-ink px-5 text-lg sm:w-auto">
            Check another leaf
          </button>
        </>
      )}
    </div>
  );
}
