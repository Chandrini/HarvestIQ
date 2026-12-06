import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Notice from "../components/ui/Notice";
import PageTitle from "../components/ui/PageTitle";
import { rupees, signed } from "../features/market/format";
import type { Unit } from "../features/market/format";
import Coverage from "../features/market/Coverage";
import Ledger from "../features/market/Ledger";
import TrendChart from "../features/market/TrendChart";
import { getCommodities, getCompare, getTrend } from "../services/market";
import type { Compare, Trend } from "../services/market";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export default function Market() {
  const [params, setParams] = useSearchParams();
  const [commodities, setCommodities] = useState<string[] | null>(null);
  const [compare, setCompare] = useState<Compare | null>(null);
  const [trend, setTrend] = useState<Trend | null | undefined>(undefined); // undefined = loading, null = no history
  const [market, setMarket] = useState<string | null>(null);
  const [unit, setUnit] = useState<Unit>("quintal");
  const [error, setError] = useState("");

  const active = params.get("c") ?? commodities?.[0] ?? "";

  useEffect(() => {
    getCommodities().then(setCommodities).catch((e) => setError(message(e)));
  }, []);

  useEffect(() => {
    if (!active) return;
    let stale = false;
    setCompare(null);
    setMarket(null);
    getCompare(active)
      .then((c) => !stale && setCompare(c))
      .catch((e) => !stale && setError(message(e)));
    return () => { stale = true; };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let stale = false;
    setTrend(undefined);
    getTrend(active, market)
      .then((t) => !stale && setTrend(t))
      .catch(() => !stale && setTrend(null));
    return () => { stale = true; };
  }, [active, market]);

  const best = compare?.markets[0];
  const home = compare?.markets.find((m) => m.is_home_district);

  return (
    <div className="field-page field-market">
      <PageTitle
        en="Mandi prices"
        ta="சந்தை விலை"
        note="Where your crop is paying the most today, from Agmarknet daily mandi reports."
      />

      {error && <Notice tone="warn">{error}</Notice>}

      {commodities && commodities.length === 0 && !error && (
        <Notice>
          No prices stored yet. Run the ingest job (<span className="num">python -m app.jobs.ingest</span>) or load
          preview data with <span className="num">python scripts/seed_demo.py</span>.
        </Notice>
      )}

      {commodities && commodities.length > 0 && (
        <>
          <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0" role="tablist" aria-label="Commodity">
            <div className="flex min-w-max gap-5 border-b border-rule">
              {commodities.map((c) => (
                <button
                  key={c}
                  role="tab"
                  aria-selected={c === active}
                  onClick={() => setParams({ c })}
                  className={`min-h-12 border-b-2 text-[15px] ${c === active ? "-mb-px border-laterite font-medium" : "border-transparent text-muted"}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {compare?.demo && <Notice tone="warn">Preview data, not real prices. Real prices replace it after the first ingest.</Notice>}

          {!compare && !error && <p className="mt-8 text-muted">Loading prices…</p>}

          {compare && compare.markets.length === 0 && (
            <Notice>No market has reported {active} in the last 3 days, so there is nothing fair to compare.</Notice>
          )}

          {compare && best && (
            <>
              <section className="pt-7">
                <p className="eyebrow">Best market today</p>
                <p className="font-display mt-1 text-3xl leading-tight font-medium md:text-4xl">
                  {best.market} pays the most for {active.toLowerCase()}.
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">
                  <span className="num text-ink">{rupees(best.modal_per_quintal, "quintal")}</span> per quintal
                  ({rupees(best.modal_per_quintal, "kg")} per kg), <span className="num">{signed(best.vs_median_pct)}</span> against the
                  median of <span className="num">{rupees(compare.median_per_quintal ?? 0, "quintal")}</span> across{" "}
                  {compare.markets.length} markets.
                  {home && home.rank !== 1 && ` ${home.market} (your district) ranks ${home.rank} of ${compare.markets.length}.`}
                </p>
              </section>

              <section className="pt-8">
                <div className="mb-2 flex items-end justify-between">
                  <h2 className="font-display text-2xl font-medium">Ranked markets</h2>
                  <div className="flex border border-ink text-xs" role="group" aria-label="Price unit">
                    {(["quintal", "kg"] as const).map((u) => (
                      <button
                        key={u}
                        onClick={() => setUnit(u)}
                        aria-pressed={unit === u}
                        className={`min-h-9 px-3 ${unit === u ? "bg-ink text-paper" : ""}`}
                      >
                        per {u}
                      </button>
                    ))}
                  </div>
                </div>
                <Ledger rows={compare.markets} unit={unit} selected={market} onSelect={setMarket} />
                <p className="mt-2 text-xs text-muted">
                  Tap a market to see its own trend. Markets with no price in the last 3 days are left out.
                </p>
              </section>

              <section className="pt-9">
                <h2 className="font-display text-2xl font-medium">
                  {market ? `${market}, last 30 days` : "All markets, last 30 days"}
                </h2>
                {trend === undefined && <p className="mt-3 text-muted">Loading trend…</p>}
                {trend === null && (
                  <p className="mt-3 text-[15px] text-muted">
                    Not enough history yet. Trends fill in as daily prices are collected.
                  </p>
                )}
                {trend && (
                  <>
                    <p className="mt-1 text-[15px]">
                      {trend.change_7d_pct === null ? (
                        <span className="text-muted">Needs more days of data for a 7-day change.</span>
                      ) : (
                        <>
                          <span className={`font-medium capitalize ${trend.signal === "rising" ? "text-leaf" : trend.signal === "falling" ? "text-laterite" : ""}`}>
                            {trend.signal}
                          </span>
                          <span className="num text-muted"> · {signed(trend.change_7d_pct)} over 7 days</span>
                        </>
                      )}
                    </p>
                    <div className="mt-2 flex gap-4 text-xs text-muted">
                      <span><span className="mr-1 inline-block h-0.5 w-4 bg-ink align-middle" />daily</span>
                      <span><span className="mr-1 inline-block h-0.5 w-4 bg-laterite align-middle" />7-reading average</span>
                    </div>
                    <TrendChart series={trend.series} unit={unit} />
                  </>
                )}
              </section>
            </>
          )}
        </>
      )}

      <Coverage />

      <p className="mt-10 border-t border-rule pt-3 text-xs text-muted">
        Source: Agmarknet via data.gov.in. Prices are modal prices per quintal as reported by each market.
      </p>
    </div>
  );
}
