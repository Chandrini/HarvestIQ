import { motion } from "framer-motion";
import {
  FiMapPin,
  FiArrowRight,
} from "react-icons/fi";

const markets = [
  {
    name: "Koyambedu Mandi",
    distance: "12 km",
    crop: "Rice",
  },
  {
    name: "Tambaram Market",
    distance: "18 km",
    crop: "Tomato",
  },
  {
    name: "Kancheepuram Mandi",
    distance: "31 km",
    crop: "Groundnut",
  },
];

export default function NearMarkets() {
  return (
    <section>
      <h2 className="mb-6 text-3xl font-bold">
        Nearby Markets
      </h2>

      <div className="grid gap-5 lg:grid-cols-3">
        {markets.map((market, i) => (
          <motion.div
            key={market.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: i * 0.1,
            }}
            whileHover={{
              y: -6,
            }}
            className="rounded-[28px] border border-white/10 bg-white/10 backdrop-blur-xl p-6"
          >
            <div className="flex justify-between">
              <div className="rounded-2xl bg-green-400/20 p-4">
                <FiMapPin
                  className="text-green-300"
                  size={22}
                />
              </div>

              <FiArrowRight className="text-white/40" />
            </div>

            <h3 className="mt-6 text-2xl font-semibold">
              {market.name}
            </h3>

            <p className="mt-2 text-white/60">
              {market.distance} away
            </p>

            <div className="mt-8 flex justify-between text-sm">
              <span className="text-white/50">
                Popular Crop
              </span>

              <span className="text-green-300">
                {market.crop}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}