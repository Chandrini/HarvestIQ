export type Unit = "quintal" | "kg";

const inr0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const rupees = (perQuintal: number, unit: Unit) =>
  unit === "kg" ? `₹${inr2.format(perQuintal / 100)}` : `₹${inr0.format(perQuintal)}`;

export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(1)}%`;

export function shortDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function daysAgo(iso: string) {
  const d = Math.round((Date.now() - new Date(iso + "T00:00:00").getTime()) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}
