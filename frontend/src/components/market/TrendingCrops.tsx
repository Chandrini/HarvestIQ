import { motion } from "framer-motion";

const crops = [
  "🌾 Rice",
  "🍅 Tomato",
  "🌽 Maize",
  "🥔 Potato",
  "🧅 Onion",
  "🥜 Groundnut",
  "🫘 Pulses",
  "🥥 Coconut",
];

export default function TrendingCrops() {
  return (
    <section>
      <h2 className="mb-5 text-2xl font-bold">
        Trending Crops
      </h2>

      <div className="flex flex-wrap gap-4">
        {crops.map((crop, i) => (
          <motion.button
            key={crop}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: i * 0.05,
            }}
            whileHover={{
              y: -4,
              scale: 1.05,
            }}
            className="rounded-full border border-white/10 bg-white/10 backdrop-blur-xl px-6 py-3 text-white hover:border-green-400/40 hover:bg-green-400/10 transition"
          >
            {crop}
          </motion.button>
        ))}
      </div>
    </section>
  );
}