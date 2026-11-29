import { motion } from "framer-motion";
import {
  FiCheckCircle,
  FiAlertCircle,
  FiAlertTriangle,
} from "react-icons/fi";

type Props = {
  severity: "Low" | "Moderate" | "High" | "Unknown";
};

export default function SeverityCard({ severity }: Props) {
  let color = "bg-gray-500";
  let width = "20%";
  let icon = <FiAlertCircle />;

  switch (severity) {
    case "Low":
      color = "bg-green-500";
      width = "35%";
      icon = <FiCheckCircle />;
      break;

    case "Moderate":
      color = "bg-yellow-500";
      width = "65%";
      icon = <FiAlertCircle />;
      break;

    case "High":
      color = "bg-red-500";
      width = "100%";
      icon = <FiAlertTriangle />;
      break;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      className="
        rounded-3xl
        bg-white/70
        backdrop-blur-xl
        border border-white/30
        shadow-2xl
        p-8
      "
    >
      <h2 className="text-2xl font-bold text-gray-800">
        Disease Severity
      </h2>

      <div className="mt-6 h-5 w-full overflow-hidden rounded-full bg-gray-200">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width }}
          transition={{ duration: 1 }}
          className={`${color} h-full rounded-full`}
        />
      </div>

      <div className="mt-6 flex items-center gap-3 text-xl font-semibold">
        {icon}
        <span>{severity}</span>
      </div>
    </motion.div>
  );
}