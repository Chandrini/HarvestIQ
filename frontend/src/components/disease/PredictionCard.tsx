import { motion } from "framer-motion";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";

type Props = {
  prediction: {
    crop: string;
    disease: string;
    confidence: number;
    severity: "Low" | "Moderate" | "High";
  };
};

export default function PredictionCard({ prediction }: Props) {
  const getSeverityStyle = () => {
    switch (prediction.severity) {
      case "Low":
        return {
          bg: "bg-green-100",
          text: "text-green-700",
          icon: <FiCheckCircle />,
        };

      case "Moderate":
        return {
          bg: "bg-orange-100",
          text: "text-orange-700",
          icon: <FiAlertCircle />,
        };

      case "High":
      default:
        return {
          bg: "bg-red-100",
          text: "text-red-700",
          icon: <FiAlertTriangle />,
        };
    }
  };

  const severity = getSeverityStyle();

  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="
        mt-8
        rounded-3xl
        overflow-hidden
        shadow-2xl
        bg-white/70
        backdrop-blur-xl
        border border-white/30
      "
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 p-8 text-white">
        <p className="uppercase tracking-widest text-sm opacity-90">
          AI Diagnosis
        </p>

        <h2 className="mt-2 text-4xl font-bold">
          {prediction.disease}
        </h2>

        <p className="mt-2 text-lg opacity-90">
          Crop: {prediction.crop}
        </p>
      </div>

      {/* Body */}
      <div className="p-8">

        {/* Confidence */}
        <div>
          <div className="mb-2 flex justify-between">
            <span className="font-semibold text-gray-700">
              Confidence
            </span>

            <span className="font-bold text-gray-800">
              {prediction.confidence}%
            </span>
          </div>

          <div className="h-4 overflow-hidden rounded-full bg-gray-200">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${prediction.confidence}%` }}
              transition={{ duration: 1 }}
              className="h-full bg-gradient-to-r from-orange-400 via-yellow-400 to-green-500"
            />
          </div>
        </div>

        {/* Severity */}
        <div className="mt-8 flex items-center justify-between">
          <h3 className="font-semibold text-gray-700">
            Severity
          </h3>

          <span
            className={`
              flex items-center gap-2
              rounded-full
              px-4
              py-2
              font-semibold
              ${severity.bg}
              ${severity.text}
            `}
          >
            {severity.icon}
            {prediction.severity}
          </span>
        </div>
      </div>
    </motion.div>
  );
}