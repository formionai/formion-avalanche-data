# formion-avalanche-data

**Lightweight, key-free TypeScript client for live Avalanche (C-Chain) DEX flow.**

Wraps GeckoTerminal's public API (no API key) and returns normalised pool rows — volume, liquidity, price change, and buy/sell pressure — across **Uniswap V3, Pharaoh, Blackhole, LFJ (Trader Joe), Pangolin** and more on Avalanche.

Open-source data layer behind Formion's free, no-login **DEX Flow** page (Avalanche view): https://app.formion.ai/scan/dex-flow?chain=avax

By [Formion](https://formion.ai). MIT. Sibling of [`formion-base-data`](https://github.com/formionai/formion-base-data) and [`formion-solana-data`](https://github.com/formionai/formion-solana-data).

## Install

```bash
npm i formion-avalanche-data
# or just copy src/index.ts — zero dependencies, native fetch (Node >= 18)
```

## Usage

```ts
import { getAvaxFlow } from "formion-avalanche-data";

// Trending Avalanche pools (what's active right now)
const trending = await getAvaxFlow();

// Top pools for a specific DEX, sorted by 24h volume
const joe = await getAvaxFlow("traderjoe");

for (const p of joe) {
  console.log(p.pool, p.vol24, p.liq, `${p.buyPressure.toFixed(0)}% buys`);
}
```

Try it:

```bash
npm run example
```

## API

### `getAvaxFlow(dex?, opts?) => Promise<AvaxPool[]>`
- `dex`: `"all"` (default, trending pools) or one of `AVAX_DEXES`.
- `opts.timeoutMs` (default 9000), `opts.fetchImpl` (custom fetch).

### `AVAX_DEXES`
`uniswap-v3-avalanche`, `pharaoh-exchange-v3`, `pharaoh-exchange-v1`, `blackhole-v3`, `traderjoe` (LFJ), `pangolin`.

### `AvaxPool`
`pool`, `poolAddress`, `dex`, `base`, `quote`, `priceUsd`, `vol24`, `vol1h`, `liq`, `chg24`, `chg1h`, `buys24`, `sells24`, `buyers24`, `sellers24`, `buyPressure` (0–100), `fdv`, `geckoUrl`.

## Notes
- Read-only public data via GeckoTerminal (~30 req/min). Cache on your side for production.
- No API key, no wallet, no tracking — a public good for the Avalanche ecosystem.

## License
MIT © Formion
