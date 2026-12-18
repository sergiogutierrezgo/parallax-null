// Read-only debug handle on window.__pn, enabled in dev or with ?debug in the URL (used by Playwright).
import { state } from "./store";
import type { Object3D } from "three";
import { proxyRects, type ProxyRect } from "./proxies";

export interface PnDebug {
  wordmarkWidth: number;
  vw: number;
  camera: number[];
  state: typeof state;
  proxyRects: typeof proxyRects;
  /** R3F frames rendered so far */
  frames: number;
  dpr: number;
  /** GL objects whose screen rects are projected each frame (debug only) */
  textObjs: Set<Object3D>;
  glassObj: Object3D | null;
  /** screen rects of every GLText block, in registration order */
  textRects: ProxyRect[];
  /** screen px of the glass center */
  glass: { x: number; y: number };
}

declare global {
  interface Window {
    __pn?: PnDebug;
  }
}

const enabled = import.meta.env.DEV || new URLSearchParams(location.search).has("debug");

export const pn: PnDebug = { wordmarkWidth: 0, vw: 0, camera: [0, 0, 0], state, proxyRects, frames: 0, dpr: 0, textObjs: new Set(), glassObj: null, textRects: [], glass: { x: 0, y: 0 } };
if (enabled) window.__pn = pn;
export const debugEnabled = enabled;
