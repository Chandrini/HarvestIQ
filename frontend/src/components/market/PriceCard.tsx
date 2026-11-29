import { motion } from "framer-motion";
import { FiTrendingUp, FiTrendingDown } from "react-icons/fi";

type Props = {
  crop: string;
  price: string;
  change: number;
};

export default function PriceCard({
  crop,
  price,
  change,
}: Props) {
  const positive = change >= 0;

  return (
    <motion.div
      whileHover={{
        y: -8,
        scale: 1.02,
      }}
      className="rounded-[28px] border border-white/10 bg-white/10 backdrop-blur-2xl p-6"
    >
      <h3 className="text-2xl font-bold">
        {crop}
      </h3>

      <p className="mt-5 text-4xl font-black">
        {price}
      </p>

      <div
        className={`mt-6 inline-flex items-center gap-2 rounded-full px-4 py-2 ${
          positive
            ? "bg-green-400/20 text-green-300"
            : "bg-red-400/20 text-red-300"
        }`}
      >
        {positive ? (
          <FiTrendingUp />
        ) : (
          <FiTrendingDown />
        )}

        {positive ? "+" : ""}
        {change}%
      </div>
    </motion.div>
  );
}