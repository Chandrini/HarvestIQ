// "use client";

// import { useMemo } from "react";

// type Drop = {
//   id: number;
//   left: number;
//   delay: number;
//   duration: number;
//   height: number;
//   opacity: number;
// };

// export default function Rain() {
//   const drops: Drop[] = useMemo(
//     () =>
//       Array.from({ length: 140 }, (_, i) => ({
//         id: i,
//         left: Math.random() * 100,
//         delay: Math.random() * 2,
//         duration: 0.6 + Math.random() * 0.9,
//         height: 10 + Math.random() * 18,
//         opacity: 0.6 + Math.random() * 0.4,
//       })),
//     []
//   );

//   return (
//     <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
//       {drops.map((drop) => (
//         <div
//           key={drop.id}
//           className="absolute top-[-20px] w-[1.5px] rounded-full"
//           style={{
//             left: `${drop.left}%`,
//             height: `${drop.height}px`,

//             // 🌟 FIXED COLOR (visible on dark + light backgrounds)
//             backgroundColor: "rgba(180, 225, 255, 0.95)",

//             // ✨ soft glow so it NEVER disappears
//             boxShadow: "0 0 7px rgba(150, 205, 255, 0.8)",

//             // 🧠 prevents “black ink” look on dark gradients
//             mixBlendMode: "screen",

//             opacity: drop.opacity,

//             // 🌧️ motion
//             animation: `rain-fall ${drop.duration}s linear infinite`,
//             animationDelay: `${drop.delay}s`,

//             // slight blur = realism + reduces harsh contrast
//             filter: "blur(0.2px)",
//           }}
//         />
//       ))}

//       <style>{`
//         @keyframes rain-fall {
//           0% {
//             transform: translateY(-10px);
//           }
//           100% {
//             transform: translateY(110vh);
//           }
//         }
//       `}</style>
//     </div>
//   );
// }

"use client";

import { useMemo } from "react";

type Drop = {
  id: number;
  left: number;
  delay: number;
  duration: number;
  height: number;
  opacity: number;
};

export default function Rain() {
  const drops: Drop[] = useMemo(
    () =>
      Array.from({ length: 140 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 0.6 + Math.random() * 0.9,
        height: 10 + Math.random() * 18,
        opacity: 0.55 + Math.random() * 0.35,
      })),
    []
  );

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
      {drops.map((drop) => (
        <div
          key={drop.id}
          className="absolute top-[-20px] w-[1.5px] rounded-full"
          style={{
            left: `${drop.left}%`,
            height: `${drop.height}px`,

            // 🌧️ FIXED BLUE (balanced for dark + light backgrounds)
            backgroundColor: "rgba(160, 210, 255, 0.95)",

            // ✨ glow for visibility (key fix)
            boxShadow: "0 0 6px rgba(140, 200, 255, 0.85)",

            // ⚡ IMPORTANT: avoid black ink effect on dark gradients
            mixBlendMode: "screen",

            opacity: drop.opacity,

            animation: `rain-fall ${drop.duration}s linear infinite`,
            animationDelay: `${drop.delay}s`,

            // slight softness for realism
            filter: "blur(0.25px)",
          }}
        />
      ))}

      <style>{`
        @keyframes rain-fall {
          0% {
            transform: translateY(-10px);
          }
          100% {
            transform: translateY(110vh);
          }
        }
      `}</style>
    </div>
  );
}

