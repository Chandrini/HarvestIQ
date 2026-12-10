import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { rupees, signed } from "../market/format";
import { getCommodities, getCompare } from "../../services/market";
import type { Compare } from "../../services/market";

export default function PricesToday() {
  const [rows, setRows] = useState<Compare[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getCommodities()
      .then((c) => Promise.all(c.slice(0, 4).map(getCompare)))
      .then((r) => setRows(r.filter((x) => x.markets.length > 0)))
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="pt-4 text-[15px] text-muted">Prices are unavailable. Is the backend running?</p>;
  if (!rows) return <p className="pt-4 text-[15px] text-muted">Loading prices…</p>;
  if (rows.length === 0) return <p className="pt-4 text-[15px] text-muted">No prices reported today. See Mandi prices for earlier reports.</p>;

  return (
    <div className="pt-3">
      {rows.some((r) => r.demo) && <p className="eyebrow mb-1 text-accent">Preview data</p>}
      {rows.map((r) => {
        const best = r.markets[0];
        return (
          <Link
            key={r.commodity}
            to={`/market?c=${encodeURIComponent(r.commodity)}`}
            className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-3 border-b border-rule py-2 hover:bg-paper-2/60"
          >
            <span>
              <span className="block text-[15px] font-medium leading-tight">{r.commodity}</span>
              <span className="block text-xs text-muted">Best at {best.market}</span>
            </span>
            <span className="num text-right">
              <span className="block text-[17px] font-medium">{rupees(best.modal_per_quintal, "quintal")}</span>
              <span className="block text-xs text-leaf">{signed(best.vs_median_pct)} vs median</span>
            </span>
          </Link>
        );
      })}
      <Link to="/market" className="mt-3 inline-block min-h-10 border-b-2 border-accent pt-2 text-sm font-medium">
        All markets and trends
      </Link>
    </div>
  );
}
