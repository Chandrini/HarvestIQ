import { motion } from "framer-motion";

import FloatingLeaves from "../components/market/FloatingLeaves";
import MarketHero from "../components/market/MarketHero";
import SearchBar from "../components/market/Search";
import FeaturedCrop from "../components/market/FeaturedCrop";
import TrendingCrops from "../components/market/TrendingCrops";
import PriceGrid from "../components/market/PriceGrid";
import PriceChart from "../components/market/PriceChart";
import NearbyMarkets from "../components/market/NearMarkets";
import AIInsight from "../components/market/AIInsight";

export default function Market() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#07110B] via-[#0B1F13] to-[#10351F] text-white">

      {/* Animated Background */}
      <FloatingLeaves />

      {/* Soft Gradient Glow */}
      <div className="absolute left-1/2 top-0 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-green-500/10 blur-[140px]" />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-8 px-6 py-8">

        <motion.div
          initial={{ opacity: 0, y: -25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <MarketHero />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: .2 }}
        >
          <SearchBar />
        </motion.div>

        <FeaturedCrop />

        <TrendingCrops />

        <PriceGrid />

        <PriceChart />

        <NearbyMarkets />

        <AIInsight />

      </div>
    </div>
  );
}