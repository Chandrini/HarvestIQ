import { useEffect, useState } from "react";

export default function Lightning() {
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.8) {
        setFlash(true);

        setTimeout(() => {
          setFlash(false);
        }, 150);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  if (!flash) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: "rgba(255,255,255,0.35)",
      }}
    />
  );
}