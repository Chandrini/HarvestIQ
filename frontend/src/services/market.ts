const API_BASE = "http://127.0.0.1:8000";

export async function getMarketPrices(commodity?: string, state?: string) {
  const url = new URL(`${API_BASE}/market/prices/raw`);

  if (commodity) url.searchParams.append("commodity", commodity);
  if (state) url.searchParams.append("state", state);

  const res = await fetch(url.toString());

  if (!res.ok) {
    throw new Error("Failed to fetch market prices");
  }

  return res.json();
}