import { motion } from "framer-motion";
import { FiCpu } from "react-icons/fi";

const steps = [
  "Uploading image...",
  "Detecting crop...",
  "Scanning leaf patterns...",
  "Identifying disease...",
  "Calculating confidence...",
  "Preparing recommendations...",
];

export default function LoadingCard() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="
        mt-8
        rounded-3xl
        bg-white/70
        backdrop-blur-xl
        border border-white/30
        shadow-xl
        p-8
      "
    >
      <div className="flex items-center gap-4">

        <div className="h-14 w-14 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center animate-pulse">
          <FiCpu className="text-white text-2xl" />
        </div>

        <div>

          <h2 className="text-2xl font-bold text-gray-800">
            AI Analysis in Progress
          </h2>

          <p className="text-gray-500">
            Please wait while we analyze your crop.
          </p>

        </div>

      </div>

      <div className="mt-8 space-y-4">

        {steps.map((step, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              repeat: Infinity,
              duration: 1.5,
              delay: index * 0.2,
            }}
            className="
              rounded-xl
              bg-orange-50
              p-4
              border-l-4
              border-orange-500
            "
          >
            {step}
          </motion.div>
        ))}

      </div>

      <div className="mt-8 h-3 rounded-full bg-gray-200 overflow-hidden">

        <motion.div
          className="h-full bg-gradient-to-r from-orange-500 to-red-500"
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{
            duration: 2.5,
          }}
        />

      </div>

    </motion.div>
  );
}