import { motion } from "framer-motion";
import {
  WiDaySunny,
} from "react-icons/wi";

import {
  FiTrendingUp,
  FiCamera,
  FiMessageCircle,
} from "react-icons/fi";

const actions = [
  {
    title: "Weather",
    icon: <WiDaySunny size={24} />,
  },
  {
    title: "Market",
    icon: <FiTrendingUp size={22} />,
  },
  {
    title: "Scan Crop",
    icon: <FiCamera size={22} />,
  },
  {
    title: "AI Chat",
    icon: <FiMessageCircle size={22} />,
  },
];

export default function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.6 }}
  className="mt-5 flex flex-wrap justify-center gap-4 px-6"    >
      {actions.map((action, index) => (
        <motion.button
          key={action.title}
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.15 * index,
          }}
          whileHover={{
            y: -4,
            scale: 1.03,
          }}
          whileTap={{
            scale: 0.97,
          }}
          className="flex items-center gap-2 rounded-full border border-green-200 bg-white px-6 py-3 shadow-md transition"
        >
          {action.icon}
          <span className="font-medium">
            {action.title}
          </span>
        </motion.button>
      ))}
    </motion.div>
  );
}   