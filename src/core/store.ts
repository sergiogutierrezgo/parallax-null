// Tiny mutable store: frame code reads `state` directly, React reads through useStoreValue.
import { useSyncExternalStore } from "react";

export const state = {
  progress: 0,
  smoothProgress: 0,
  velocity: 0,
  /** |velocity| normalized to 0..1 */
  velocityN: 0,
  pointer: { x: 0, y: 0 },
  pointerLerp: { x: 0, y: 0 },
  activeCard: 0,
  sceneIndex: 0,
  hover: {} as Record<string, boolean>,
  introStarted: false,
  introStartedAt: 0,
  textPending: 0,
  sceneReady: false,
  loaderMs: 0,
  sceneReadyMs: 0,
  loaderExitFrameMs: 0,
  sectionProgress: { hero: 0, work: 0, manifesto: 0, contact: 0 },
  /** same windows, but from the smoothed progress the camera reads */
  smoothSection: { hero: 0, work: 0, manifesto: 0, contact: 0 },
};

export type State = typeof state;

const listeners = new Set<() => void>();
const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Call after mutating a value React components read through useStoreValue. */
export const notify = (): void => listeners.forEach((fn) => fn());

export const setActiveCard = (i: number): void => {
  if (state.activeCard === i) return;
  state.activeCard = i;
  notify();
};

/** Selector must return a primitive (snapshot equality). */
export const useStoreValue = <T extends string | number | boolean>(selector: (s: State) => T): T =>
  useSyncExternalStore(subscribe, () => selector(state));

export const setSceneIndex = (i: number): void => {
  if (state.sceneIndex === i) return;
  state.sceneIndex = i;
  notify();
};
