// Read-only debug handle on window.__pn, enabled in dev or with ?debug in the URL (used by Playwright).
import { state } from "./store";
import { proxyRects } from "./proxies";

export interface PnDebug {
  wordmarkWidth: number;
  vw: number;
  camera: number[];
  state: typeof state;
  proxyRects: typeof proxyRects;
}

declare global {
  interface Window {
    __pn?: PnDebug;
  }
}

const enabled = import.meta.env.DEV || new URLSearchParams(location.search).has("debug");

export const pn: PnDebug = { wordmarkWidth: 0, vw: 0, camera: [0, 0, 0], state, proxyRects };
if (enabled) window.__pn = pn;
export const debugEnabled = enabled;
