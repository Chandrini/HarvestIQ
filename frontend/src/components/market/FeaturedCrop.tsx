import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FiTrendingUp } from "react-icons/fi";
import { getMarketPrices } from "../../services/market";

export default function FeaturedCrop() {
  const [crop, setCrop] = useState<any>(null);

  useEffect(() => {
    async function load() {
      const res = await getMarketPrices("Rice", "Tamil Nadu");

      if (res.data?.length > 0) {
        setCrop(res.data[0]);
      }
    }

    load();
  }, []);

  if (!crop) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-[32px] border border-white/10 bg-white/10 backdrop-blur-2xl p-8"
    >
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-green-400/15 blur-[100px]" />

      <div className="relative flex flex-col lg:flex-row justify-between gap-10">

        <div>
          <p className="text-green-300 uppercase tracking-[0.3em] text-sm">
            Featured Crop
          </p>

          <h2 className="mt-3 text-5xl font-black">
            🌾 {crop.commodity}
          </h2>

          <p className="mt-5 text-white/70 max-w-lg">
            Live mandi data based on current market arrivals and demand.
          </p>

          <div className="mt-8 flex gap-6">

            <div>
              <p className="text-white/50 text-sm">Current Price</p>

              <h3 className="text-4xl font-bold mt-1">
                ₹{crop.price}
              </h3>

              <span className="text-white/60 text-sm">
                per quintal
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-2xl bg-green-400/20 px-5 py-3 h-fit">
              <FiTrendingUp />
              <span className="font-semibold">
                +{crop.change ?? 0}%
              </span>
            </div>

          </div>
        </div>

      </div>
    </motion.div>
  );
}