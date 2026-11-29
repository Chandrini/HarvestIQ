export default function Fog() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div
        className="absolute bottom-0 w-full"
        style={{
          height: "40%",
          background:
            "linear-gradient(to top, rgba(255,255,255,0.25), transparent)",
          filter: "blur(45px)",
          animation: "fogMove 12s ease-in-out infinite",
        }}
      />

      <style>{`
        @keyframes fogMove{

          0%{
            transform:translateX(-20px);
          }

          50%{
            transform:translateX(20px);
          }

          100%{
            transform:translateX(-20px);
          }

        }
      `}</style>
    </div>
  );
}