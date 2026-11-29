import { motion } from "framer-motion";
import { FiSearch, FiMic, FiSliders } from "react-icons/fi";
import { useState } from "react";

export default function Search() {
  const [query, setQuery] = useState("");

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="relative"
    >
      {/* Background Glow */}
      <div className="absolute inset-0 rounded-3xl bg-green-400/10 blur-2xl" />

      <div
        className="
          relative
          flex
          items-center
          gap-4
          rounded-[28px]
          border
          border-white/10
          bg-white/10
          px-6
          py-4
          backdrop-blur-2xl
          transition-all
          duration-300
          focus-within:border-green-400/40
          focus-within:bg-white/15
          focus-within:shadow-[0_0_40px_rgba(74,222,128,0.15)]
        "
      >
        <FiSearch
          size={22}
          className="text-green-300 shrink-0"
        />

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search crops, markets, commodities..."
          className="
            flex-1
            bg-transparent
            text-white
            placeholder:text-white/45
            outline-none
            text-lg
          "
        />

        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.08 }}
          className="
            flex
            h-11
            w-11
            items-center
            justify-center
            rounded-2xl
            bg-white/10
            transition
            hover:bg-white/15
          "
        >
          <FiMic
            size={18}
            className="text-white/80"
          />
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.08 }}
          className="
            flex
            h-11
            w-11
            items-center
            justify-center
            rounded-2xl
            bg-green-400/20
            transition
            hover:bg-green-400/30
          "
        >
          <FiSliders
            size={18}
            className="text-green-300"
          />
        </motion.button>
      </div>

      {/* Suggested Searches */}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45 }}
        className="mt-5 flex flex-wrap gap-3"
      >
        {[
          "🌾 Rice",
          "🍅 Tomato",
          "🌽 Maize",
          "🥔 Potato",
          "🧅 Onion",
          "🥜 Groundnut",
        ].map((item) => (
          <motion.button
            key={item}
            whileHover={{
              scale: 1.05,
              y: -2,
            }}
            whileTap={{ scale: 0.96 }}
            className="
              rounded-full
              border
              border-white/10
              bg-white/8
              px-4
              py-2
              text-sm
              text-white/80
              backdrop-blur-xl
              transition
              hover:border-green-400/40
              hover:bg-green-400/10
            "
          >
            {item}
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
}