import type { MarketRow } from "../../services/market";
import { rupees, shortDate, signed } from "./format";
import type { Unit } from "./format";

type Props = {
  rows: MarketRow[];
  unit: Unit;
  selected: string | null;
  onSelect: (market: string | null) => void;
};

export default function Ledger({ rows, unit, selected, onSelect }: Props) {
  return (
    <table className="w-full table-fixed text-left text-sm" aria-label="Markets ranked by reported price">
      <thead className="bg-paper-2 text-muted">
        <tr>
          <th scope="col" className="w-[45%] px-3 py-3 font-medium sm:w-[42%] sm:px-5">Market</th>
          <th scope="col" className="px-1 py-3 font-medium sm:px-3">Report date</th>
          <th scope="col" className="px-3 py-3 text-right font-medium sm:px-5">{unit === "kg" ? "₹ / kg" : "₹ / quintal"}</th>
          <th scope="col" className="hidden px-5 py-3 text-right font-medium sm:table-cell">vs median</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const active = selected === row.market;
          return (
            <tr key={`${row.district}-${row.market}`} className={`border-b border-rule last:border-b-0 ${active ? "bg-paper-2" : ""}`}>
              <th scope="row" className="px-3 sm:px-5">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(active ? null : row.market)}
                  className="min-h-14 w-full py-2.5 text-left font-semibold text-forest hover:underline"
                >
                  <span className="block break-words">{row.market}</span>
                  <span className="block text-xs font-normal text-muted">
                    {row.district}{row.is_home_district ? " · Your district" : ""}
                  </span>
                </button>
              </th>
              <td className="px-1 py-2 sm:px-3"><time dateTime={row.date}>{shortDate(row.date)}</time></td>
              <td className="px-3 py-2 text-right tabular-nums sm:px-5">
                <span className="block text-base font-semibold">{rupees(row.modal_per_quintal, unit)}</span>
                <span className="block text-xs text-muted sm:hidden">{signed(row.vs_median_pct)} vs median</span>
              </td>
              <td className="hidden px-5 py-2 text-right tabular-nums text-muted sm:table-cell">{signed(row.vs_median_pct)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
