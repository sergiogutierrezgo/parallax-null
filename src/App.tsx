// Mode switch: the DOM layer always renders; the GL stage will join it in gl mode (T5).
import { useEffect, useLayoutEffect } from "react";
import { useCapabilities } from "./core/capabilities";
import { initPointer } from "./core/pointer";
import { initScroll } from "./core/scroll";
import { A11yLayer } from "./dom/A11yLayer";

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

  return <A11yLayer mode={mode} />;
}
