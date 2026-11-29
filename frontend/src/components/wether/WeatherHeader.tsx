import { motion } from "framer-motion";
import { FiRefreshCw, FiMapPin } from "react-icons/fi";

interface Props {
  city: string;
  country: string;
  refreshing: boolean;
  onRefresh: () => void;
}

export default function WeatherHeader({
  city,
  country,
  refreshing,
  onRefresh,
}: Props) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-4">

      {/* Left */}

      <div>
        <motion.h1
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-4xl md:text-5xl font-bold text-white"
        >
          Weather
        </motion.h1>

        <div className="flex items-center gap-2 mt-2 text-white/80">
          <FiMapPin size={16} />

          <span className="text-lg">
            {city}, {country}
          </span>
        </div>
      </div>

      {/* Right */}

      <motion.button
        whileHover={{
          scale: 1.05,
        }}
        whileTap={{
          scale: 0.95,
        }}
        onClick={onRefresh}
        className="
          w-14
          h-14
          rounded-full
          bg-white/15
          border
          border-white/20
          backdrop-blur-xl
          flex
          items-center
          justify-center
          text-white
        "
      >
        <motion.div
          animate={
            refreshing
              ? { rotate: 360 }
              : { rotate: 0 }
          }
          transition={{
            repeat: refreshing ? Infinity : 0,
            duration: 1,
            ease: "linear",
          }}
        >
          <FiRefreshCw size={22} />
        </motion.div>
      </motion.button>

    </div>
  );
}