import { useRef } from "react";

type Props = { onPick: (file: File) => void };

const TIPS = [
  "One leaf or one cluster, filling most of the frame.",
  "Daylight, no flash. Shade your phone if the sun is harsh.",
  "Tap the screen to focus before you shoot.",
  "Show the spots or damage clearly, front of the leaf.",
];

export default function Capture({ onPick }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onPick(f);
    e.target.value = "";
  };

  return (
    <section className="pt-7">
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={handle} />
      <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={handle} />

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => camera.current?.click()}
          className="min-h-16 bg-ink px-5 text-left text-paper"
        >
          <span className="block text-lg font-medium">Take a photo</span>
          <span className="font-tamil text-xs opacity-80">படம் எடுக்கவும்</span>
        </button>
        <button
          onClick={() => gallery.current?.click()}
          className="min-h-16 border border-ink px-5 text-left"
        >
          <span className="block text-lg font-medium">Choose from gallery</span>
          <span className="font-tamil text-xs text-muted">படத்தைத் தேர்வு செய்க</span>
        </button>
      </div>

      <h2 className="font-display mt-10 text-2xl font-medium">For a reading you can trust</h2>
      <ol className="mt-2">
        {TIPS.map((t, i) => (
          <li key={t} className="flex gap-4 border-b border-rule py-3 text-[15px]">
            <span className="num w-5 text-muted">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
