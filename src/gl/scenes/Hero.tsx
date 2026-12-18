// Hero scene: wordmark behind the glass, subline with scrim and the bottom-left meta, laid out around the hero anchor.
import { useEffect, useMemo, useState } from "react";
import { ShaderMaterial } from "three";
import { content } from "../../content";
import { pn } from "../../core/debug";
import { ANCHORS } from "../stops";
import { GLText, type GLTextLayout, type Reveal } from "../GLText";
import { useTypeScale } from "../typeScale";

const WORDMARK: Reveal = { delay: 320, stagger: 85, rise: 0.4, duration: 0.9 };
const SUBLINE: Reveal = { delay: 480, stagger: 40, rise: 0.1, duration: 0.7 };
const META: Reveal = { delay: 1150, stagger: 0, rise: 0, duration: 0.6 };

function Scrim({ w, h, x, y }: { w: number; h: number; x: number; y: number }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {},
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 vUv; void main(){ float d = length((vUv - 0.5) * 2.0); gl_FragColor = vec4(vec3(${(0x05 / 255).toFixed(4)}, ${(0x06 / 255).toFixed(4)}, ${(0x0a / 255).toFixed(4)}), 0.55 * (1.0 - smoothstep(0.0, 1.0, d))); }`,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh position={[x, y, 0.02]} renderOrder={1} material={material}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

export function Hero() {
  const { s, vw, vh, margin } = useTypeScale();
  const [sub, setSub] = useState({ w: 0, h: 0 });
  const m = content.hero.meta;
  const wm = content.hero.wordmark;
  const metaFs = 0.17 * s;
  const L = -vw / 2 + margin;
  const B = -vh / 2 + margin;
  const subBottom = B + metaFs * 4;

  const onWordmark = (l: GLTextLayout): void => {
    pn.wordmarkWidth = l.width;
    pn.vw = vw;
  };
  const onSub = (l: GLTextLayout): void => setSub((p) => (p.w === l.width && p.h === l.height ? p : { w: l.width, h: l.height }));

  return (
    <group position={ANCHORS.hero}>
      <group position={[0, 0, -2]}>
        <GLText step="wordmark" lines={wm.lines} accentSuffix={wm.period} fitWidth={0.92 * vw * 1.2 /* wordmark sits at z -2, 12 units from the hero camera: 92% of the screen */} align="center" reveal={WORDMARK} onLayout={onWordmark} />
      </group>

      <Scrim w={sub.w * 1.9 + 4 * metaFs} h={sub.h * 3.2} x={L + sub.w / 2} y={subBottom + sub.h / 2} />
      <group position={[L, subBottom, 0.04]}>
        <GLText step="body" scale={1.6} lines={content.hero.subline} anchorY="bottom" reveal={SUBLINE} onLayout={onSub} />
      </group>

      <group position={[L, B, 0]}>
        <GLText step="meta" lines={[m.bl]} anchorY="bottom" reveal={META} />
      </group>
    </group>
  );
}
