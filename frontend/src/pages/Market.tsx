import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { API_URL } from "../shared/api";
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
  const [unit, setUnit] = useState<Unit>("kg");
  const [error, setError] = useState("");

  const [savedCrops, setSavedCrops] = useState<string[]>([]);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const update = () => { if (!document.hidden) setRefresh(n => n + 1); };
    const timer = window.setInterval(update, 15 * 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  useEffect(() => {
    const token = sessionStorage.getItem("farmToken");
    if (!token) return;
    const controller = new AbortController();
    fetch(API_URL + "/api/farm/memory", { signal: controller.signal, headers: { Authorization: "Bearer " + token } })
      .then(r => r.ok ? r.json() : null)
      .then(data => setSavedCrops((data?.facts ?? []).filter((f: { kind: string; source: string }) =>
        f.kind === "crop" && ["farmer_reported", "farmer_edited"].includes(f.source)
      ).map((f: { value: string }) => f.value.toLowerCase())))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  function isFarmCrop(name: string) {
    const aliases: Record<string, string[]> = {
      "cucumbar(kheera)": ["cucumber", "cucumbers"], "amla(nelli kai)": ["amla", "gooseberry", "indian gooseberry"],
    };
    return [name.toLowerCase(), ...(aliases[name.toLowerCase()] ?? [])].some(c => savedCrops.includes(c));
  }
  const active = params.get("c") ?? commodities?.find(isFarmCrop) ?? commodities?.[0] ?? "";

  useEffect(() => {
    let current = true;
    setError("");
    getCommodities().then(c => current && setCommodities(c)).catch(e => current && setError(message(e)));
    return () => { current = false; };
  }, [refresh]);

  useEffect(() => {
    if (!active) return;
    let stale = false;
    setCompare(null);

    getCompare(active)
      .then((c) => !stale && setCompare(c))
      .catch((e) => !stale && setError(message(e)));
    return () => { stale = true; };
  }, [active, refresh]);

  useEffect(() => {
    if (!active) return;
    let stale = false;
    setTrend(undefined);
    getTrend(active, market)
      .then((t) => !stale && setTrend(t))
      .catch(e => { if (!stale) { setTrend(null); setError(message(e)); } });
    return () => { stale = true; };
  }, [active, market, refresh]);

  useEffect(() => { setMarket(null); }, [active]);

  const best = compare?.markets[0];
  const home = compare?.markets.find((m) => m.is_home_district);

  return (
    <div className="field-page field-market">
      <PageTitle
        en="Mandi prices"
        ta="சந்தை விலை"
        note="Compare reported wholesale prices across Tamil Nadu and check how they have moved."
      />

      <div className="flex items-center justify-between border-b border-rule py-3 text-sm">
        <span>Agmarknet · Tamil Nadu</span><button className="underline" onClick={() => setRefresh(n => n + 1)}>Refresh reports</button>
      </div>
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
                  {c}{isFarmCrop(c) && <small className="ml-1 text-leaf">Your crop</small>}
                </button>
              ))}
            </div>
          </div>

          {compare?.demo && <Notice tone="warn">Preview data, not real prices. Real prices replace it after the first ingest.</Notice>}

          {!compare && !error && <p className="mt-8 text-muted">Loading prices…</p>}

          {compare && compare.markets.length === 0 && (
            <Notice>No {active} prices reported today. Older quotes are for reference only. {trend?.series.length ? "Latest stored report: " + trend.series[trend.series.length - 1].date + "." : "See market coverage for the last report date."}</Notice>
          )}

          {compare && best && (
            <>
              <section className="pt-7">
                <p className="eyebrow">Highest reported modal price today · {best.date}</p>
                <p className="font-display mt-1 text-3xl leading-tight font-medium md:text-4xl">
                  {best.market} · {rupees(best.modal_per_quintal, "kg")}/kg
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">
                  <span className="num text-ink">{rupees(best.modal_per_quintal, "quintal")}</span> per quintal
                  ({rupees(best.modal_per_quintal, "kg")} per kg), <span className="num">{signed(best.vs_median_pct)}</span> against the
                  median of <span className="num">{rupees(compare.median_per_quintal ?? 0, "quintal")}</span> across{" "}
                  {compare.markets.length} markets.
                  {home && home.rank !== 1 && ` ${home.market} (your district) ranks ${home.rank} of ${compare.markets.length}.`}
                </p>
              </section>

              <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-rule bg-paper-2 px-4 py-4">
                <div><dt className="text-xs text-muted">Markets reporting today</dt><dd className="num text-xl">{compare.markets.length}</dd></div>
                <div><dt className="text-xs text-muted">Median / kg</dt><dd className="num text-xl">{rupees(compare.median_per_quintal ?? 0, "kg")}</dd></div>
                <div><dt className="text-xs text-muted">High–low gap / kg</dt><dd className="num text-xl">{rupees(best.modal_per_quintal - compare.markets[compare.markets.length - 1].modal_per_quintal, "kg")}</dd></div>
              </dl>
              <section className="pt-8">
                <div className="mb-2 flex items-end justify-between">
                  <h2 className="font-display text-2xl font-medium">Today’s ranked markets</h2>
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
                  Only today’s reports contribute to the ranking and median. Tap a market to see its trend.
                </p>
              </section>

            </>
          )}
          {!!compare?.older_markets?.length && (
            <section className="pt-8">
              <h2 className="font-display text-2xl font-medium">Last available prices</h2>
              <p className="mt-2 text-sm text-muted">Earlier reports (up to 3 days old). Excluded from today’s ranking and median.</p>
              {compare.older_markets.map(r => (
                <button type="button" key={r.district + r.market} onClick={() => setMarket(r.market)}
                  className="flex w-full items-center justify-between gap-4 border-b border-rule py-3 text-left">
                  <span><strong className="block">{r.market}</strong>
                    <small className="text-muted">{r.district} · {r.date} · Awaiting today’s report</small></span>
                  <span className="num">{rupees(r.modal_per_quintal, unit)}/{unit}</span>
                </button>
              ))}
              <button type="button" className="mt-3 underline text-sm" onClick={() => setUnit(u => u === "kg" ? "quintal" : "kg")}>Switch price unit</button>
            </section>
          )}
          {compare && (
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
                        <span className="text-muted">A seven-day comparison requires reports on both dates.</span>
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
          )}
        </>
      )}

      <Coverage key={refresh} />

      <p className="mt-10 border-t border-rule pt-3 text-xs text-muted">
        Source: Agmarknet via data.gov.in. Prices are modal prices per quintal as reported by each market.
      </p>
    </div>
  );
}
