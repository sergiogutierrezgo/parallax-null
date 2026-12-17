// Shared registry between GL objects and their DOM hit proxies (rects in screen px, elements, targets).
import type { Object3D } from "three";
import type { RefObject } from "react";

export interface ProxyRect {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

export const proxyRects: Record<string, ProxyRect | undefined> = {};
export const proxyEls = new Map<string, HTMLElement>();
export const proxyTargets = new Map<string, RefObject<Object3D | null>>();
