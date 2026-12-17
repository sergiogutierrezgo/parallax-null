// Mode switch: the DOM layer always renders; the GL stage joins it in gl mode.
import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { useCapabilities } from "./core/capabilities";
import { initPointer } from "./core/pointer";
import { initScroll } from "./core/scroll";
import { A11yLayer } from "./dom/A11yLayer";

const Stage = lazy(() => import("./gl/Stage").then((m) => ({ default: m.Stage })));

export function App() {
  const { caps, mode } = useCapabilities();

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("mode-gl", mode === "gl");
    document.documentElement.classList.toggle("mode-fallback", mode === "fallback");
  }, [mode]);

  useEffect(() => {
    if (mode !== "gl") return;
    const stopScroll = initScroll();
    const stopPointer = caps.finePointer ? initPointer() : undefined;
    return () => {
      stopScroll();
      stopPointer?.();
    };
  }, [mode, caps.finePointer]);

  return (
    <>
      {mode === "gl" && (
        <Suspense fallback={null}>
          <Stage caps={caps} />
        </Suspense>
      )}
      <A11yLayer mode={mode} />
    </>
  );
}
