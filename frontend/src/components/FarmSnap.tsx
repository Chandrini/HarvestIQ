import { motion } from "framer-motion";
import { FiMapPin, FiWind } from "react-icons/fi";
import { WiDaySunny, WiHumidity } from "react-icons/wi";
import { FaRupeeSign } from "react-icons/fa";

export default function FarmSnapshot() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 80 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="mx-auto mt-28 max-w-4xl px-6"
    >
      <div className="rounded-3xl bg-white p-8 shadow-xl shadow-green-100">

        <h2 className="mb-8 text-3xl font-bold">
          Today's Farm Snapshot
        </h2>

        <div className="grid gap-8 md:grid-cols-2">

          <div className="space-y-5">

            <div className="flex items-center gap-3">
              <FiMapPin />
              Chennai
            </div>

            <div className="flex items-center gap-3">
              <WiDaySunny size={30} />
              31°C Sunny
            </div>

            <div className="flex items-center gap-3">
              <WiHumidity size={30} />
              Humidity 72%
            </div>

            <div className="flex items-center gap-3">
              <FiWind />
              Wind 12 km/h
            </div>

          </div>

          <div className="space-y-5">

            <div className="flex items-center gap-3">
              🌾 Wheat
              <FaRupeeSign />
              2450
              <span className="text-green-600 font-semibold">
                +4%
              </span>
            </div>

            <div className="rounded-2xl bg-green-50 p-5">

              <h3 className="font-semibold text-green-700">
                🤖 AI Summary
              </h3>

              <p className="mt-2 text-gray-600">
                Ideal weather for irrigation before noon.
                Wheat prices remain favorable today.
              </p>

            </div>

          </div>

        </div>

      </div>
    </motion.section>
  );
}