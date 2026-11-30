import type { Diagnosis } from "../../services/disease";

export default function Unsure({ result, photo }: { result: Diagnosis; photo: string }) {
  return (
    <section className="pt-7">
      <div className="grid gap-5 sm:grid-cols-[11rem_1fr]">
        <img src={photo} alt="Your photo" className="aspect-square w-full border border-ink object-cover sm:w-44" />
        <div>
          <p className="eyebrow text-laterite">No reliable reading</p>
          <h2 className="font-display text-4xl leading-none font-medium tracking-tight">Not sure about this one</h2>
          <p className="mt-3 text-[15px] leading-relaxed">
            {result.message ?? "Retake the photo in daylight, one leaf filling the frame, in focus."}
          </p>
        </div>
      </div>
      <h3 className="eyebrow mt-8 border-b border-ink pb-1.5">Closest matches, not reliable</h3>
      {result.prediction.top_predictions.map((g) => (
        <div key={g.class_name} className="flex items-baseline justify-between border-b border-rule py-3">
          <span className="text-[15px]">{g.display_name}</span>
          <span className="num text-sm text-muted">{g.confidence.toFixed(0)}%</span>
        </div>
      ))}
    </section>
  );
}
