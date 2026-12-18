// Registers a GL object as a hit-proxy target and projects its bounds to screen px each frame (syncProxies).
import { useEffect, type RefObject } from "react";
import { Box3, Vector3, type Object3D, type PerspectiveCamera } from "three";
import { debugEnabled, pn } from "../core/debug";
import { proxyEls, proxyRects, proxyTargets, type ProxyRect } from "../core/proxies";

export const useHitProxy = (id: string, ref: RefObject<Object3D | null>): void => {
  useEffect(() => {
    proxyTargets.set(id, ref);
    return () => {
      proxyTargets.delete(id);
      proxyRects[id] = undefined;
    };
  }, [id, ref]);
};

const box = new Box3();
const v = new Vector3();
const lastStyle = new WeakMap<HTMLElement, string>();

export const project = (obj: Object3D, camera: PerspectiveCamera, w: number, h: number): ProxyRect | undefined => {
  const local = obj.userData.localBox as Box3 | undefined;
  if (local) box.copy(local);
  else box.setFromObject(obj);
  if (box.isEmpty() && !local) return undefined;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let behind = false;
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    if (local) v.applyMatrix4(obj.matrixWorld);
    if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -camera.near) behind = true;
    v.project(camera);
    const px = ((v.x + 1) / 2) * w;
    const py = ((1 - v.y) / 2) * h;
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }
  const visible = !behind && maxX > 0 && minX < w && maxY > 0 && minY < h;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, visible };
};

/** Call once per frame after all GL transforms are final; writes rects and DOM proxy styles directly. */
export const syncProxies = (camera: PerspectiveCamera, w: number, h: number): void => {
  camera.updateMatrixWorld();
  proxyTargets.forEach((ref, id) => {
    const obj = ref.current;
    if (!obj) return;
    obj.updateWorldMatrix(true, true);
    const rect = project(obj, camera, w, h);
    proxyRects[id] = rect;
    const el = proxyEls.get(id);
    if (!el || !rect) return;
    el.classList.add("live");
    // off-screen proxies stay focusable (keyboard users reach them; focus scrolls their scene in) but sit outside the viewport
    const css = rect.visible ? `${rect.x.toFixed(1)}|${rect.y.toFixed(1)}|${rect.w.toFixed(1)}|${rect.h.toFixed(1)}` : "off";
    if (lastStyle.get(el) === css) return;
    lastStyle.set(el, css);
    el.style.width = rect.visible ? `${rect.w}px` : "8px";
    el.style.height = rect.visible ? `${rect.h}px` : "8px";
    el.style.transform = rect.visible ? `translate(${rect.x}px, ${rect.y}px)` : "translate(-10000px, 0)";
  });
  if (debugEnabled) {
    pn.textRects = [...pn.textObjs].flatMap((o) => {
      o.updateWorldMatrix(true, true);
      const r = project(o, camera, w, h);
      return r ? [r] : [];
    });
    const g = pn.glassObj;
    if (g) {
      g.updateWorldMatrix(true, false);
      v.setFromMatrixPosition(g.matrixWorld).project(camera);
      pn.glass = { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    }
  }
};
