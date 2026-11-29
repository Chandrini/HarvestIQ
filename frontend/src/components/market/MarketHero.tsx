import { motion } from "framer-motion";
import {
  FiMapPin,
  FiTrendingUp,
  FiClock,
} from "react-icons/fi";

export default function MarketHero() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className="relative overflow-hidden rounded-[32px]
      border border-white/10
      bg-white/8
      backdrop-blur-2xl
      shadow-2xl"
    >
      {/* Background Glow */}
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-green-400/15 blur-[110px]" />
      <div className="absolute left-0 bottom-0 h-48 w-48 rounded-full bg-emerald-300/10 blur-[90px]" />

      <div className="relative z-10 flex flex-col gap-8 p-8 md:flex-row md:items-center md:justify-between">

        {/* Left */}
        <div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: .2 }}
            className="mb-3 text-sm uppercase tracking-[0.35em] text-green-300"
          >
            AGRIMIND
          </motion.p>

          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: .3 }}
            className="text-5xl font-black leading-tight"
          >
            Market Intelligence
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: .45 }}
            className="mt-4 max-w-xl text-lg text-white/70"
          >
            Stay ahead with live mandi prices, market trends,
            AI-powered insights and smart selling recommendations.
          </motion.p>

          <div className="mt-8 flex flex-wrap gap-4">

            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 backdrop-blur-xl">

              <FiMapPin className="text-green-300" />

              <span className="text-sm text-white/90">
                Chennai, Tamil Nadu
              </span>

            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 backdrop-blur-xl">

              <FiClock className="text-green-300" />

              <span className="text-sm text-white/90">
                Updated just now
              </span>

            </div>

          </div>

        </div>

        {/* Right Card */}

        <motion.div
          whileHover={{
            scale: 1.04,
          }}
          transition={{
            type: "spring",
            stiffness: 200,
          }}
          className="w-full max-w-sm rounded-3xl border border-green-300/20 bg-gradient-to-br from-green-400/15 to-emerald-500/10 p-6 backdrop-blur-xl"
        >

          <div className="mb-6 flex items-center justify-between">

            <div>

              <p className="text-sm text-white/60">
                Market Status
              </p>

              <h2 className="mt-1 text-2xl font-bold">
                Stable
              </h2>

            </div>

            <div className="rounded-2xl bg-green-400/20 p-4">

              <FiTrendingUp
                size={28}
                className="text-green-300"
              />

            </div>

          </div>

          <div className="space-y-4">

            <div>

              <div className="mb-2 flex justify-between text-sm">

                <span className="text-white/60">
                  Trading Activity
                </span>

                <span>86%</span>

              </div>

              <div className="h-2 rounded-full bg-white/10">

                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: "86%" }}
                  transition={{ duration: 1.3 }}
                  className="h-full rounded-full bg-gradient-to-r from-green-400 to-emerald-300"
                />

              </div>

            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">

              <div className="rounded-2xl bg-white/5 p-4">

                <p className="text-xs text-white/50">
                  Trending
                </p>

                <p className="mt-1 text-xl font-bold">
                  Rice
                </p>

              </div>

              <div className="rounded-2xl bg-white/5 p-4">

                <p className="text-xs text-white/50">
                  Growth
                </p>

                <p className="mt-1 text-xl font-bold text-green-300">
                  +4.2%
                </p>

              </div>

            </div>

          </div>

        </motion.div>

      </div>

    </motion.section>
  );
}