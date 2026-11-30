import type { Diagnosis } from "../../services/disease";

const SEVERITY: Record<string, string> = { High: "text-laterite", Moderate: "text-ochre", Low: "text-leaf" };

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-[2rem_1fr] gap-x-3 border-t border-rule py-5">
      <span className="num pt-1 text-sm text-muted">{n}</span>
      <div>
        <h3 className="font-display text-xl font-medium">{title}</h3>
        <div className="mt-2 text-[15px] leading-relaxed">{children}</div>
      </div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5">
          <span className="mt-[0.6em] h-px w-3 shrink-0 bg-ink" aria-hidden />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Entry({ result, photo }: { result: Diagnosis; photo: string }) {
  const { prediction: p, disease_info: info } = result;
  const healthy = /healthy/i.test(p.class_name);
  const others = p.top_predictions.slice(1);
  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  return (
    <article className="pt-7">
      <div className="grid gap-5 sm:grid-cols-[11rem_1fr]">
        <img src={photo} alt="Your photo" className="aspect-square w-full border border-ink object-cover sm:w-44" />
        <div>
          <p className="eyebrow">{p.crop.replace(/_/g, " ")}</p>
          <h2 className="font-display text-4xl leading-none font-medium tracking-tight">
            {healthy ? "Looks healthy" : info?.disease ?? p.disease}
          </h2>
          {info?.scientific_name && !healthy && <p className="mt-1.5 italic text-muted">{info.scientific_name}</p>}

          <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-sm">
            <div>
              <dt className="eyebrow">Confidence</dt>
              <dd className="num text-xl font-medium">{p.confidence.toFixed(0)}%</dd>
            </div>
            {info?.severity && !healthy && (
              <div>
                <dt className="eyebrow">Severity</dt>
                <dd className={`text-xl font-medium ${SEVERITY[info.severity] ?? ""}`}>{info.severity}</dd>
              </div>
            )}
            {info?.spread_speed && !healthy && (
              <div>
                <dt className="eyebrow">Spreads</dt>
                <dd className="text-xl font-medium">{info.spread_speed}</dd>
              </div>
            )}
          </dl>
          {others.length > 0 && (
            <p className="num mt-3 text-xs text-muted">
              Next closest: {others.map((o) => `${o.display_name} ${o.confidence.toFixed(0)}%`).join(" · ")}
            </p>
          )}
        </div>
      </div>

      <div className="mt-7 border-b border-rule">
        {info?.description && <Section n={num()} title={healthy ? "About" : "What it is"}><p>{info.description}</p></Section>}
        {!!info?.symptoms?.length && <Section n={num()} title="What you will see"><Bullets items={info.symptoms} /></Section>}
        {!!info?.organic_treatment?.length && (
          <Section n={num()} title="Treat it: organic"><Bullets items={info.organic_treatment} /></Section>
        )}
        {!!info?.chemical_treatment?.length && (
          <Section n={num()} title="Treat it: chemical">
            <Bullets items={info.chemical_treatment} />
            <p className="mt-3 border-l-[3px] border-laterite bg-paper-2 px-3 py-2 text-sm">
              Check the product, dose and waiting period on the label, or ask your agriculture officer, before spraying.
            </p>
          </Section>
        )}
        {!!info?.prevention?.length && <Section n={num()} title="Prevent it"><Bullets items={info.prevention} /></Section>}
        {info?.follow_up && <Section n={num()} title="Next visit"><p>{info.follow_up}</p></Section>}
        {info?.weather && !healthy && (
          <Section n={num()} title="Weather it likes">
            <p className="num text-sm">
              {[info.weather.preferred_temperature, info.weather.preferred_humidity && `${info.weather.preferred_humidity} humidity`,
                info.weather.rain_risk && `${info.weather.rain_risk} rain risk`].filter(Boolean).join("  ·  ")}
            </p>
          </Section>
        )}
      </div>
    </article>
  );
}
