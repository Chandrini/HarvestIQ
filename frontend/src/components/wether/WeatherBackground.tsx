"use client";

import { useEffect, useState } from "react";
import type { SkyTheme } from "./WeatherTheme";
import WeatherEffects from "./WeatherEffects";

type Props = {
  theme: SkyTheme;
  children: React.ReactNode;
};

export default function WeatherBackground({
  theme,
  children,
}: Props) {
  const [layers, setLayers] = useState([
    {
      id: Date.now(),
      theme,
    },
  ]);

  // Smooth transition whenever weather changes
  useEffect(() => {
    setLayers((prev) => {
      if (prev[prev.length - 1].theme.key === theme.key) {
        return prev;
      }

      return [
        ...prev,
        {
          id: Date.now(),
          theme,
        },
      ];
    });
  }, [theme]);

  // Remove previous background after fade
  useEffect(() => {
    if (layers.length <= 1) return;

    const timer = setTimeout(() => {
      setLayers((prev) => prev.slice(-1));
    }, 1500);

    return () => clearTimeout(timer);
  }, [layers]);

  return (
    <div className="relative min-h-screen overflow-hidden">

      {/* Animated Sky */}
      {layers.map((layer, index) => (
        <div
          key={layer.id}
          className="absolute inset-0 transition-opacity duration-[1500ms]"
          style={{
            background: layer.theme.gradient,
            opacity:
              index === layers.length - 1
                ? 1
                : 0,
          }}
        />
      ))}

      {/* Sun / Moon */}
      {theme.orb !== "hidden" && (
        <div
          className="pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 rounded-full animate-float"

          style={{
            width:
              theme.orb === "sun"
                ? 170
                : 120,

            height:
              theme.orb === "sun"
                ? 170
                : 120,

            background:
              theme.orb === "sun"
                ? `
                  radial-gradient(
                  circle,
                  rgba(255,255,230,.95) 0%,
                  rgba(255,234,140,.85) 40%,
                  rgba(255,210,80,.25) 70%,
                  transparent 100%)
                `
                : `
                  radial-gradient(
                  circle,
                  rgba(255,255,255,.9) 0%,
                  rgba(210,220,255,.45) 55%,
                  transparent 100%)
                `,

            filter: "blur(2px)",

            boxShadow:
              theme.orb === "sun"
                ? "0 0 140px rgba(255,230,150,.55)"
                : "0 0 80px rgba(200,220,255,.45)",
          }}
        />
      )}

      {/* Weather Particles */}
      <WeatherEffects theme={theme} />

      {/* Bottom Shadow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom,transparent 55%,rgba(0,0,0,.20) 100%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>

      <style>{`
      @keyframes float{

      0%{
      transform:translate(-50%,0px);
      }

      50%{
      transform:translate(-50%,8px);
      }

      100%{
      transform:translate(-50%,0px);
      }

      }

      .animate-float{
      animation:float 8s ease-in-out infinite;
      }
      `}</style>

    </div>
  );
}