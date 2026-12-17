// Normalized pointer (-1..1, fine pointers only) and its frame-rate independent lerped copy.
import { state } from "./store";

export const initPointer = (): (() => void) => {
  const onMove = (e: PointerEvent): void => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    state.pointer.x = (e.clientX / innerWidth) * 2 - 1;
    state.pointer.y = -((e.clientY / innerHeight) * 2 - 1);
  };
  addEventListener("pointermove", onMove);
  return () => removeEventListener("pointermove", onMove);
};

export const tickPointer = (dt: number): void => {
  const a = 1 - Math.pow(1 - 0.05, dt * 60);
  state.pointerLerp.x += (state.pointer.x - state.pointerLerp.x) * a;
  state.pointerLerp.y += (state.pointer.y - state.pointerLerp.y) * a;
};
