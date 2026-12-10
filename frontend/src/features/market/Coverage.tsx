import { useEffect, useState } from "react";
import { getCoverage } from "../../services/market";
import type { PriceCoverage } from "../../services/market";

export default function Coverage() {
  const [coverage, setCoverage] = useState<PriceCoverage>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getCoverage()
      .then((result) => { if (active) setCoverage(result); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  return (
    <section className="mt-9">
      <h2 className="font-display text-2xl font-medium">Market coverage</h2>
      {failed && <p className="mt-2 text-sm text-muted">Coverage is temporarily unavailable.</p>}
      {!coverage && !failed && <p className="mt-2 text-sm text-muted">Loading coverage…</p>}
      {coverage && (
        <>
          <p className="mt-2 text-sm text-muted">
            Stored Agmarknet reports for {coverage.state}. Dates show the latest report for each crop.
          </p>
          <p className="mt-2 text-sm text-muted">
            Last successful feed sync: {coverage.last_successful_sync
              ? new Date(coverage.last_successful_sync).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"
              : "Not recorded yet"}
          </p>
          {coverage.commodities.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No reports stored yet.</p>
          ) : (
            <table className="mt-3 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-rule">
                  <th scope="col" className="py-2">Crop</th>
                  <th scope="col" className="py-2">Markets</th>
                  <th scope="col" className="py-2">Latest report</th>
                </tr>
              </thead>
              <tbody>
                {coverage.commodities.map(({ commodity, market_count, latest_date }) => (
                  <tr key={commodity} className="border-b border-rule">
                    <th scope="row" className="py-2 font-medium">{commodity}</th>
                    <td className="py-2">{market_count}</td>
                    <td className="py-2">{latest_date ?? "No reports"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
