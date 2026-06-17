/**
 * formion-avalanche-data — key-free Avalanche C-Chain DEX flow client.
 *
 * Wraps GeckoTerminal's public API (no API key, ~30 req/min) and returns
 * normalised pool rows: volume, liquidity, price change and buy/sell pressure
 * across LFJ (Trader Joe), Pangolin, Lydia, Thorus and more on Avalanche.
 *
 * Powers the free public "DEX Flow" page (Avalanche view) at
 * https://app.formion.ai/scan/dex-flow?chain=avax
 *
 * Usage:
 *   import { getAvaxFlow } from "formion-avalanche-data";
 *   const rows = await getAvaxFlow();             // trending Avalanche pools
 *   const joe  = await getAvaxFlow("traderjoe");  // top LFJ pools by 24h vol
 */

const GT = "https://api.geckoterminal.com/api/v2";

/** GeckoTerminal's network id for the Avalanche C-Chain. */
export const AVAX_NETWORK = "avax";

/** DEX ids GeckoTerminal exposes for Avalanche that this client supports as filters. */
export const AVAX_DEXES = [
  "uniswap-v3-avalanche",
  "pharaoh-exchange-v3",
  "pharaoh-exchange-v1",
  "blackhole-v3",
  "traderjoe", // LFJ (formerly Trader Joe)
  "pangolin",
] as const;
export type AvaxDex = (typeof AVAX_DEXES)[number] | "all";

export type AvaxPool = {
  pool: string; // "BASE / QUOTE"
  poolAddress: string;
  dex: string;
  base: string;
  quote: string;
  priceUsd: number | null;
  vol24: number | null; // 24h volume (USD)
  vol1h: number | null;
  liq: number | null; // reserve / liquidity (USD)
  chg24: number | null; // 24h price change (%)
  chg1h: number | null;
  buys24: number;
  sells24: number;
  buyers24: number;
  sellers24: number;
  /** buy share of 24h transactions, 0..100 — simple flow/pressure proxy. */
  buyPressure: number;
  fdv: number | null;
  geckoUrl: string;
};

function num(v: unknown): number | null {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

function mapPool(p: any): AvaxPool {
  const a = p?.attributes ?? {};
  const name: string = a.name ?? "";
  const [base, quote] = name.split("/").map((s: string) => s.trim());
  const tx = a.transactions?.h24 ?? {};
  const buys = Number(tx.buys ?? 0);
  const sells = Number(tx.sells ?? 0);
  const flow = buys + sells;
  return {
    pool: name,
    poolAddress: a.address ?? "",
    dex: p?.relationships?.dex?.data?.id ?? "",
    base: base || name,
    quote: quote || "",
    priceUsd: num(a.base_token_price_usd),
    vol24: num(a.volume_usd?.h24),
    vol1h: num(a.volume_usd?.h1),
    liq: num(a.reserve_in_usd),
    chg24: num(a.price_change_percentage?.h24),
    chg1h: num(a.price_change_percentage?.h1),
    buys24: buys,
    sells24: sells,
    buyers24: Number(tx.buyers ?? 0),
    sellers24: Number(tx.sellers ?? 0),
    buyPressure: flow > 0 ? (buys / flow) * 100 : 50,
    fdv: num(a.fdv_usd),
    geckoUrl: a.address ? `https://www.geckoterminal.com/avax/pools/${a.address}` : "",
  };
}

export type GetAvaxFlowOptions = {
  /** ms timeout for the upstream request (default 9000). */
  timeoutMs?: number;
  /** optional custom fetch (e.g. for Node < 18 or testing). */
  fetchImpl?: typeof fetch;
};

/**
 * Fetch live Avalanche C-Chain pool flow.
 * @param dex "all" (trending pools) or a specific DEX id (top pools by 24h volume).
 */
export async function getAvaxFlow(
  dex: AvaxDex = "all",
  opts: GetAvaxFlowOptions = {},
): Promise<AvaxPool[]> {
  const f = opts.fetchImpl ?? fetch;
  const url =
    dex === "all"
      ? `${GT}/networks/${AVAX_NETWORK}/trending_pools?page=1`
      : `${GT}/networks/${AVAX_NETWORK}/dexes/${dex}/pools?page=1&sort=h24_volume_usd_desc`;

  const res = await f(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(opts.timeoutMs ?? 9000),
  });
  if (!res.ok) throw new Error(`GeckoTerminal HTTP ${res.status}`);
  const json = await res.json();
  return (json?.data ?? []).map(mapPool).filter((p: AvaxPool) => p.poolAddress);
}
