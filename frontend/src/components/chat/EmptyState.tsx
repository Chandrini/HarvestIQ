import { motion } from "framer-motion";

export default function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className="flex flex-1 items-center justify-center"
    >
      <div className="max-w-2xl text-center">

        <h1
          className="mb-4 text-6xl font-semibold text-gray-900"
          style={{ fontFamily: "Instrument Serif" }}
        >
          Ask HarvestIQ
        </h1>

        <p className="mb-10 text-lg text-gray-500">
          Get instant farming advice, weather updates,
          crop recommendations and market insights.
        </p>

        <div className="grid grid-cols-2 gap-4">

          <div className="rounded-2xl bg-white p-5 shadow">
            🌦️
            <h3 className="mt-3 font-semibold">
              Weather
            </h3>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            🌾
            <h3 className="mt-3 font-semibold">
              Crop Health
            </h3>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            📈
            <h3 className="mt-3 font-semibold">
              Market Prices
            </h3>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            🤖
            <h3 className="mt-3 font-semibold">
              AI Advice
            </h3>
          </div>

        </div>
      </div>
    </motion.div>
  );
}