"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";

type Leaf = {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  rotate: number;
  opacity: number;
};

export default function FloatingLeaves() {
  const leaves = useMemo<Leaf[]>(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 10 + Math.random() * 20,
        duration: 16 + Math.random() * 12,
        delay: Math.random() * 10,
        rotate: Math.random() * 360,
        opacity: 0.08 + Math.random() * 0.08,
      })),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {leaves.map((leaf) => (
        <motion.div
          key={leaf.id}
          className="absolute"
          style={{
            left: `${leaf.left}%`,
            top: "-10%",
            opacity: leaf.opacity,
          }}
          animate={{
            y: ["0vh", "120vh"],
            x: [0, -20, 15, -10, 0],
            rotate: [
              leaf.rotate,
              leaf.rotate + 180,
              leaf.rotate + 360,
            ],
          }}
          transition={{
            duration: leaf.duration,
            delay: leaf.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <svg
            width={leaf.size}
            height={leaf.size}
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M12 2C7 4 4 9 4 14a8 8 0 0016 0c0-5-3-10-8-12z"
              fill="#86EFAC"
            />
            <path
              d="M12 3v18"
              stroke="#DCFCE7"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}