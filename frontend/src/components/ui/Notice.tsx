type Props = { tone?: "info" | "warn"; children: React.ReactNode };

export default function Notice({ tone = "info", children }: Props) {
  const color = tone === "warn" ? "border-laterite" : "border-ink";
  return (
    <p className={`mt-5 border-l-[3px] ${color} bg-paper-2 px-3 py-2.5 text-[14px] leading-snug`}>{children}</p>
  );
}
