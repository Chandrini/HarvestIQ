import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FiArrowUpRight, FiMic } from "react-icons/fi";

const placeholders = [
  "Ask anything about your farm...",
  "Should I irrigate today?",
  "Will wheat prices rise this week?",
  "Is my crop healthy?",
  "When should I fertilize?",
];

export default function SearchBar() {
  const [placeholder, setPlaceholder] = useState(placeholders[0]);

  useEffect(() => {
    let index = 0;

    const interval = setInterval(() => {
      index = (index + 1) % placeholders.length;
      setPlaceholder(placeholders[index]);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 35 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.6 }}
      className="flex justify-center mt-6 px-6"
    >
      <div className="flex w-full max-w-3xl items-center rounded-3xl border border-green-100 bg-white p-2 shadow-xl shadow-green-100/40 transition-all duration-300 hover:shadow-2xl">

        <input
          type="text"
          placeholder={placeholder}
          className="flex-1 bg-transparent px-5 py-4 text-lg text-gray-700 placeholder:text-gray-400 outline-none"
        />

        <button
          className="mr-2 flex h-12 w-12 items-center justify-center rounded-2xl hover:bg-green-50 transition-all duration-300"
        >
          <FiMic size={20} />
        </button>

        <button
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-600 text-white transition-all duration-300 hover:scale-110 hover:bg-green-700 active:scale-95"
        >
          <FiArrowUpRight size={22} />
        </button>

      </div>
    </motion.div>
  );
}