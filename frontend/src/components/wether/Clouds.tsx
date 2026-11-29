export default function Clouds() {
  const clouds = Array.from({ length: 8 });

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {clouds.map((_, i) => {
        const size = 220 + Math.random() * 250;
        const top = Math.random() * 45;

        return (
          <div
            key={i}
            className="absolute rounded-full blur-3xl opacity-25"
            style={{
              width: size,
              height: size * 0.45,

              top: `${top}%`,
              left: "-30%",

              background:
                "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.15) 70%, transparent 100%)",

              animation: `cloudMove ${60 + Math.random() * 40}s linear infinite`,
              animationDelay: `${Math.random() * 20}s`,
            }}
          />
        );
      })}

      <style>{`
        @keyframes cloudMove{
          from{
            transform:translateX(-30vw);
          }

          to{
            transform:translateX(160vw);
          }
        }
      `}</style>
    </div>
  );
}