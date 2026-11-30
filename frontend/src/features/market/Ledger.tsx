import type { MarketRow } from "../../services/market";
import { daysAgo, rupees, signed } from "./format";
import type { Unit } from "./format";

type Props = {
  rows: MarketRow[];
  unit: Unit;
  selected: string | null;
  onSelect: (market: string | null) => void;
};

function Gap({ pct }: { pct: number }) {
  const width = (Math.min(Math.abs(pct), 25) / 25) * 50;
  const positive = pct >= 0;
  return (
    <span className="relative inline-block h-2 w-16 align-middle" aria-hidden>
      <span className="absolute inset-y-0 left-1/2 w-px bg-rule" />
      <span
        className={`absolute inset-y-0.5 ${positive ? "left-1/2 bg-leaf" : "right-1/2 bg-laterite"}`}
        style={{ width: `${width}%` }}
      />
    </span>
  );
}

export default function Ledger({ rows, unit, selected, onSelect }: Props) {
  return (
    <div role="table" aria-label="Markets ranked by price">
      <div
        role="row"
        className="eyebrow grid grid-cols-[1.6rem_1fr_auto_5.6rem] items-end gap-x-3 border-b border-ink pb-1.5"
      >
        <span role="columnheader">№</span>
        <span role="columnheader">Market</span>
        <span role="columnheader" className="text-right">{unit === "kg" ? "₹ / kg" : "₹ / quintal"}</span>
        <span role="columnheader" className="text-right">vs median</span>
      </div>

      {rows.map((r) => {
        const active = selected === r.market;
        return (
          <button
            key={`${r.district}-${r.market}`}
            role="row"
            type="button"
            onClick={() => onSelect(active ? null : r.market)}
            aria-pressed={active}
            className={`grid min-h-14 w-full grid-cols-[1.6rem_1fr_auto_5.6rem] items-center gap-x-3 border-b border-rule py-2 text-left
              ${active ? "bg-paper-2" : "hover:bg-paper-2/60"} ${r.rank === 1 ? "shadow-[inset_3px_0_0_var(--color-laterite)] pl-2.5" : ""}`}
          >
            <span role="cell" className="num text-sm text-muted">{r.rank}</span>
            <span role="cell" className="min-w-0">
              <span className="block truncate text-[15px] font-medium leading-tight">
                {r.market}
                {r.rank === 1 && <span className="eyebrow ml-2 text-laterite">best</span>}
              </span>
              <span className="block truncate text-xs text-muted">
                {r.district}
                {r.is_home_district && <span className="ml-1.5 text-ink">· your district</span>}
                <span className="ml-1.5">· {daysAgo(r.date)}</span>
              </span>
            </span>
            <span role="cell" className="num text-right text-[17px] font-medium">{rupees(r.modal_per_quintal, unit)}</span>
            <span role="cell" className="num flex items-center justify-end gap-1.5 text-xs">
              <Gap pct={r.vs_median_pct} />
              <span className={`w-12 text-right ${r.vs_median_pct >= 0 ? "text-leaf" : "text-laterite"}`}>
                {signed(r.vs_median_pct)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
