import { motion } from "framer-motion";
import {
  FiCpu,
  FiTrendingUp,
  FiAlertCircle,
} from "react-icons/fi";

export default function AIInsight() {
  return (
    <motion.section
      initial={{
        opacity: 0,
        y: 25,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="rounded-[32px] border border-green-400/20 bg-gradient-to-br from-green-500/15 to-emerald-400/10 backdrop-blur-2xl p-8"
    >
      <div className="flex items-center gap-4">
        <div className="rounded-2xl bg-green-400/20 p-4">
          <FiCpu
            size={30}
            className="text-green-300"
          />
        </div>

        <div>
          <h2 className="text-3xl font-bold">
            AI Market Insight
          </h2>

          <p className="text-white/60">
            Generated from recent trends
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-6">

        <div className="flex items-start gap-4">
          <FiTrendingUp
            className="mt-1 text-green-300"
            size={22}
          />

          <p className="text-white/80 leading-8">
            Rice prices have steadily increased over
            the last week because of lower arrivals
            and higher procurement demand.
          </p>
        </div>

        <div className="flex items-start gap-4">
          <FiAlertCircle
            className="mt-1 text-yellow-300"
            size={22}
          />

          <p className="text-white/80 leading-8">
            Farmers storing rice may benefit from
            waiting another 3–5 days before selling,
            provided storage conditions remain good.
          </p>
        </div>

      </div>

      <div className="mt-10 flex flex-wrap gap-4">

        <div className="rounded-full bg-green-400/20 px-5 py-2 text-green-300">
          Confidence 92%
        </div>

        <div className="rounded-full bg-white/10 px-5 py-2">
          Updated 5 mins ago
        </div>

      </div>
    </motion.section>
  );
}