// Post stack (design-system §5): bloom, film noise, vignette and scroll-velocity chromatic aberration; low tier keeps noise + vignette.
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction, type ChromaticAberrationEffect } from "postprocessing";
import { useRef } from "react";
import { state } from "../core/store";

const CA_BASE = 0.0006;
const CA_MAX = 0.004;

export function Effects({ low, bloom }: { low: boolean; bloom: boolean }) {
  const ca = useRef<ChromaticAberrationEffect>(null);
  const v = useRef(0);

  useFrame((_, delta) => {
    const e = ca.current;
    if (!e) return;
    v.current += (state.velocityN - v.current) * (1 - Math.pow(1 - 0.1, Math.min(delta, 0.1) * 60));
    const o = Math.min(CA_MAX, CA_BASE + v.current * CA_MAX);
    e.offset.set(o, o);
  });

  const noise = <Noise key="noise" opacity={0.06} blendFunction={BlendFunction.OVERLAY} />;
  const vignette = <Vignette key="vignette" offset={0.3} darkness={0.7} />;
  if (low) return <EffectComposer multisampling={0}>{[noise, vignette]}</EffectComposer>;
  return (
    <EffectComposer multisampling={4}>
      {bloom ? <Bloom intensity={0.35} luminanceThreshold={0.9} luminanceSmoothing={0.03} mipmapBlur /> : <></>}
      <ChromaticAberration ref={ca} offset={[CA_BASE, CA_BASE]} radialModulation={false} modulationOffset={0} />
      {noise}
      {vignette}
    </EffectComposer>
  );
}
