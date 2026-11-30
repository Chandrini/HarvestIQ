import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Notice from "../components/ui/Notice";
import PageTitle from "../components/ui/PageTitle";
import Coverage from "../features/market/Coverage";
import CropPicker from "../features/market/CropPicker";
import Ledger from "../features/market/Ledger";
import TrendChart from "../features/market/TrendChart";
import { rupees, shortDate, signed } from "../features/market/format";
import type { Unit } from "../features/market/format";
import { getCommodities, getCompare, getTrend } from "../services/market";
import type { Compare, Trend } from "../services/market";

const message = (error: unknown) => error instanceof Error ? error.message : "Something went wrong";

export default function Market() {
  const [params, setParams] = useSearchParams();
  const [commodities, setCommodities] = useState<string[]>();
  const [unit, setUnit] = useState<Unit>("quintal");
  const [error, setError] = useState("");
  const requested = params.get("c");
  const active = requested && commodities?.includes(requested) ? requested : commodities?.[0];

  useEffect(() => {
    let stale = false;
    getCommodities()
      .then((crops) => { if (!stale) setCommodities(crops); })
      .catch((error) => { if (!stale) setError(message(error)); });
    return () => { stale = true; };
  }, []);

  return (
    <div className="pb-8">
      <PageTitle en="Mandi prices" ta="சந்தை விலை" note="Compare reported crop prices from Tamil Nadu mandis." />
      {error && <Notice tone="warn">{error}</Notice>}
      {!commodities && !error && <p role="status" className="mt-6 text-muted">Loading crops…</p>}
      {commodities?.length === 0 && <Notice>No mandi prices have been collected yet.</Notice>}
      {commodities && active && (
        <>
          <CropPicker crops={commodities} selected={active} onSelect={(crop) => setParams({ c: crop })} />
          <MarketPrices key={active} commodity={active} unit={unit} setUnit={setUnit} />
        </>
      )}
      <Coverage />
      <p className="mt-8 border-t border-rule pt-3 text-sm text-muted">
        Source: Agmarknet via data.gov.in. Market prices average the modal prices reported on each market’s latest date.
      </p>
    </div>
  );
}

type MarketPricesProps = { commodity: string; unit: Unit; setUnit: (unit: Unit) => void };

function MarketPrices({ commodity, unit, setUnit }: MarketPricesProps) {
  const [compare, setCompare] = useState<Compare>();
  const [trend, setTrend] = useState<Trend | null>();
  const [market, setMarket] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [trendError, setTrendError] = useState("");

  useEffect(() => {
    let stale = false;
    getCompare(commodity)
      .then((result) => { if (!stale) setCompare(result); })
      .catch((error) => { if (!stale) setError(message(error)); });
    return () => { stale = true; };
  }, [commodity]);

  useEffect(() => {
    let stale = false;
    getTrend(commodity, market)
      .then((result) => { if (!stale) setTrend(result); })
      .catch((error) => { if (!stale) setTrendError(message(error)); });
    return () => { stale = true; };
  }, [commodity, market]);

  const best = compare?.markets[0];
  const home = compare?.markets.find((row) => row.is_home_district);
  const firstDate = trend?.series[0]?.date;
  const lastDate = trend?.series.at(-1)?.date;
  const hasWeek = firstDate && lastDate && Date.parse(lastDate) - Date.parse(firstDate) >= 7 * 86_400_000;

  function selectMarket(next: string | null) {
    setTrend(undefined);
    setTrendError("");
    setMarket(next);
  }

  return (
    <>
      {error && <Notice tone="warn">{error}</Notice>}
      {!compare && !error && <p role="status" className="mt-6 text-muted">Loading prices…</p>}
      {compare?.demo && <Notice tone="warn">These prices are sample data.</Notice>}
      {compare && !best && <Notice>No market has reported this crop in the last 3 days.</Notice>}
      {compare && best && (
        <>
          <section className="mt-5 grid gap-5 rounded-xl border border-rule bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-end sm:p-7">
            <div>
              <h2 className="text-sm font-semibold text-forest">Highest reported price</h2>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <p className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{rupees(best.modal_per_quintal, unit)}</p>
                <p className="text-sm text-muted">per {unit}</p>
              </div>
              <p className="mt-2 text-sm text-muted">
                <span className="font-semibold text-ink">{best.market}</span>
                {" · Reported "}<time dateTime={best.date}>{shortDate(best.date)}</time>
              </p>
            </div>
            <div className="border-t border-rule pt-3 text-sm text-muted sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
              <p>Median across {compare.markets.length} {compare.markets.length === 1 ? "market" : "markets"}</p>
              {compare.median_per_quintal !== null && (
                <p className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{rupees(compare.median_per_quintal, unit)}</p>
              )}
              {home && home.rank !== 1 && <p className="mt-1">{home.market} · Your district · Rank {home.rank}</p>}
            </div>
          </section>

          <section className="mt-5 overflow-hidden rounded-xl border border-rule bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 sm:px-5">
              <h2 className="font-display text-2xl font-medium">Market comparison</h2>
              <div className="flex rounded-md border border-rule" role="group" aria-label="Price unit">
                {(["quintal", "kg"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setUnit(option)}
                    aria-pressed={unit === option}
                    className={`min-h-11 rounded-[5px] px-3 text-sm font-semibold ${unit === option ? "bg-forest text-white" : "text-forest hover:bg-paper-2"}`}
                  >
                    Per {option}
                  </button>
                ))}
              </div>
            </div>
            <Ledger rows={compare.markets} unit={unit} selected={market} onSelect={selectMarket} />
            <p className="border-t border-rule px-3 py-3 text-sm text-muted sm:px-5">
              Select a market to see its trend. Prices can come from different report dates in the last three days.
            </p>
          </section>
        </>
      )}

      {(best || trend) && (
        <section className="mt-5 rounded-xl border border-rule bg-white p-4 sm:p-6">
          <h2 className="font-display text-2xl font-medium">Price trend</h2>
          <p className="mt-1 text-sm text-muted">{market ?? "All markets"} · Last 30 days</p>
          {trendError && <Notice tone="warn">{trendError}</Notice>}
          {trend === undefined && !trendError && <p role="status" className="mt-3 text-muted">Loading trend…</p>}
          {trend === null && <p className="mt-3 text-muted">Price history is unavailable for this selection.</p>}
          {trend && (
            <>
              {hasWeek && trend.change_7d_pct !== null ? (
                <p className="mt-3 text-sm font-medium text-forest">{signed(trend.change_7d_pct)} over 7 days</p>
              ) : (
                <p className="mt-3 text-sm text-muted">A 7-day change needs at least a week of reports.</p>
              )}
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                <span><span className="mr-1 inline-block h-0.5 w-4 bg-ink align-middle" />Daily</span>
                <span><span className="mr-1 inline-block h-0.5 w-4 bg-laterite align-middle" />7-reading average</span>
              </div>
              <TrendChart series={trend.series} unit={unit} />
            </>
          )}
        </section>
      )}
    </>
  );
}
