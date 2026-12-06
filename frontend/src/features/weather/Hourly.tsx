import Sky from "./Sky";
import { describe, hourLabel } from "../../services/forecast";
import type { Hour } from "../../services/forecast";

export default function Hourly({ hours }: { hours: Hour[] }) {
  if (hours.length === 0) return <p className="pt-3 text-[15px] text-muted">The rest of today has no hourly readings.</p>;
  return (
    <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex min-w-max border-y border-rule">
        {hours.map((h) => (
          <li key={h.time} className="w-[4.4rem] shrink-0 border-r border-rule px-2 py-2.5 first:pl-0 last:border-r-0">
            <p className="eyebrow">{hourLabel(h.time)}</p>
            <span title={describe(h.code)} aria-label={describe(h.code)} role="img"><Sky code={h.code} day={h.day}/></span>
            <p className="num mt-1 text-lg font-medium">{Math.round(h.temp)}°</p>
            <p className="num text-xs text-muted">{h.rain}% rain</p>
            <p className="num text-xs text-muted">{Math.round(h.wind)} km/h</p>
            <span className={`mt-2 block h-1 ${h.ok ? "bg-accent" : "bg-rule"}`} title={h.ok ? "Good to spray" : "Not ideal"} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">
        <span className="mr-1 inline-block h-1 w-4 bg-accent align-middle" />
        Calm and dry enough to spray (wind under 15 km/h, rain chance under 30%).
      </p>
    </div>
  );
}
