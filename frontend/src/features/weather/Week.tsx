import Sky from "./Sky";
import { describe } from "../../services/forecast";
import type { Week as WeekData } from "../../services/forecast";

export default function Week({ week }: { week: WeekData }) {
  const d = week.daily;
  return (
    <div role="table" aria-label="Seven day forecast">
      <div role="row" className="eyebrow grid grid-cols-[3.2rem_1fr_3.6rem_3.2rem_3.4rem] items-end gap-x-2 border-b border-ink pb-1.5">
        <span role="columnheader">Day</span>
        <span role="columnheader">Sky</span>
        <span role="columnheader" className="text-right">Hi / Lo</span>
        <span role="columnheader" className="text-right">Rain</span>
        <span role="columnheader" className="text-right">Water loss</span>
      </div>
      {d.time.map((t, i) => (
        <div key={t} role="row" className="grid min-h-12 grid-cols-[3.2rem_1fr_3.6rem_3.2rem_3.4rem] items-center gap-x-2 border-b border-rule py-2">
          <span role="cell" className="text-sm font-medium">
            {i === 0 ? "Today" : new Date(t + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" })}
          </span>
          <span role="cell" className="flex flex-wrap items-center gap-1 text-sm"><Sky code={d.weather_code[i]}/>{describe(d.weather_code[i])}</span>
          <span role="cell" className="num text-right text-sm">
            {Math.round(d.temperature_2m_max[i])}° <span className="text-muted">{Math.round(d.temperature_2m_min[i])}°</span>
          </span>
          <span role="cell" className="num text-right text-sm">
            {d.precipitation_probability_max[i] ?? 0}%
            <span className="block text-[11px] text-muted">{d.precipitation_sum[i].toFixed(0)} mm</span>
          </span>
          <span role="cell" className="num text-right text-sm">{d.et0_fao_evapotranspiration[i].toFixed(1)}<span className="text-[11px] text-muted"> mm</span></span>
        </div>
      ))}
      <p className="mt-2 text-xs text-muted">
        Water loss is the reference evapotranspiration: roughly how much water a well-watered crop loses that day. Compare
        it with rain (mm) to judge whether to irrigate.
      </p>
    </div>
  );
}
