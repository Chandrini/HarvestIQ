import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { motion } from "framer-motion";

const data = [
  { day: "Mon", price: 2280 },
  { day: "Tue", price: 2310 },
  { day: "Wed", price: 2355 },
  { day: "Thu", price: 2330 },
  { day: "Fri", price: 2385 },
  { day: "Sat", price: 2420 },
  { day: "Sun", price: 2450 },
];

export default function PriceChart() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[30px] border border-white/10 bg-white/10 backdrop-blur-2xl p-8"
    >
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">
            Price Trend
          </h2>

          <p className="mt-2 text-white/60">
            Rice Market • Last 7 Days
          </p>
        </div>

        <div className="rounded-full bg-green-400/20 px-5 py-2 text-green-300">
          +7.5%
        </div>
      </div>

      <div className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid
              strokeDasharray="4 4"
              stroke="rgba(255,255,255,.08)"
            />

            <XAxis
              dataKey="day"
              stroke="rgba(255,255,255,.5)"
            />

            <YAxis
              stroke="rgba(255,255,255,.5)"
            />

            <Tooltip
              contentStyle={{
                background: "#112118",
                borderRadius: 16,
                border: "1px solid rgba(255,255,255,.1)",
              }}
            />

            <Line
              dataKey="price"
              stroke="#4ade80"
              strokeWidth={4}
              dot={{
                r: 5,
                fill: "#4ade80",
              }}
              activeDot={{
                r: 8,
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
}