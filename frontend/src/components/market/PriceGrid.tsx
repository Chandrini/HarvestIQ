import { useEffect, useState } from "react";
import PriceCard from "./PriceCard";
import { getMarketPrices } from "../../services/market";

export default function PriceGrid() {
  const [prices, setPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await getMarketPrices("Rice", "Tamil Nadu");

        setPrices(res.data || []);
        setSource(res.source || "unknown");
      } catch (err) {
        console.error(err);
        setPrices([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) {
    return (
      <section>
        <h2 className="text-3xl font-bold mb-6">
          Live Market Prices
        </h2>
        <p className="text-white/60">Loading latest prices...</p>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-3xl font-bold">Live Market Prices</h2>

        <span className="text-white/50">
          {source === "live" ? "🟢 Live Data" : "🟡 Cached Data"}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {prices.map((item, i) => (
          <PriceCard
            key={i}
            crop={item.commodity}
            price={`₹${item.price}`}
            change={item.change ?? 0}
          />
        ))}
      </div>
    </section>
  );
}