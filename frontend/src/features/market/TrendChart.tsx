import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TrendPoint } from "../../services/market";
import { rupees, shortDate } from "./format";
import type { Unit } from "./format";

type Props = { series: TrendPoint[]; unit: Unit };

export default function TrendChart({ series, unit }: Props) {
  const scale = unit === "kg" ? 0.01 : 1;
  const data = series.map((p) => ({ date: p.date, daily: p.modal_per_quintal * scale, avg: p.ma7 * scale }));
  const fmt = (v: number) => (unit === "kg" ? v.toFixed(0) : new Intl.NumberFormat("en-IN").format(Math.round(v)));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-rule)" strokeDasharray="2 4" />
          <XAxis
            dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={{ stroke: "var(--color-ink)" }}
            minTickGap={36} tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--color-muted)" }}
          />
          <YAxis
            width={44} tickFormatter={fmt} tickLine={false} axisLine={false} domain={["auto", "auto"]}
            tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--color-muted)" }}
          />
          <Tooltip
            cursor={{ stroke: "var(--color-ink)", strokeWidth: 1 }}
            contentStyle={{ background: "var(--color-paper)", border: "1px solid var(--color-ink)", borderRadius: 0, fontSize: 12, fontFamily: "var(--font-mono)" }}
            labelFormatter={(l) => shortDate(String(l))}
            formatter={(v, name) => [rupees(Number(v) / scale, unit), name === "avg" ? "7-reading avg" : "daily"]}
          />
          <Line dataKey="daily" stroke="var(--color-ink)" strokeWidth={1.25} dot={false} isAnimationActive={false} />
          <Line dataKey="avg" stroke="var(--color-laterite)" strokeWidth={2.25} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
