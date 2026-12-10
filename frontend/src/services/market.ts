import { ApiError, getJSON } from "../shared/api";

export type MarketRow = {
  rank: number;
  market: string;
  district: string;
  date: string;
  modal_per_quintal: number;
  modal_per_kg: number;
  vs_median_pct: number;
  is_home_district: boolean;
};

export type OlderMarket = Omit<MarketRow, "rank" | "vs_median_pct">;

export type Compare = {
  commodity: string;
  median_per_quintal: number | null;
  demo: boolean;
  markets: MarketRow[];
  older_markets: OlderMarket[];
  report_date: string;
};

export type TrendPoint = { date: string; modal_per_quintal: number; ma7: number };

export type Trend = {
  commodity: string;
  market: string | null;
  series: TrendPoint[];
  change_7d_pct: number | null;
  signal: string;
  demo: boolean;
};

export const getCommodities = () =>
  getJSON<{ commodities: string[] }>("/api/prices/commodities").then((r) => r.commodities);

export const getCompare = (commodity: string) =>
  getJSON<Compare>(`/api/prices/compare?commodity=${encodeURIComponent(commodity)}`);

/** Resolves to null when there is no history yet (HTTP 404). */
export async function getTrend(commodity: string, market?: string | null): Promise<Trend | null> {
  const q = new URLSearchParams({ commodity });
  if (market) q.set("market", market);
  try {
    return await getJSON<Trend>(`/api/prices/trend?${q}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export type PriceCoverage = {
  state: string;
  last_successful_sync?: string | null;
  commodities: { commodity: string; market_count: number; latest_date: string | null }[];
};

export const getCoverage = () => getJSON<PriceCoverage>("/api/prices/coverage");
