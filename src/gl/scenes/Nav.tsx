// Camera-attached HUD: brand (scroll to top), nav row spaced by measured widths, active-scene color, index with accent dot.
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group, MeshBasicMaterial } from "three";
import { content } from "../../content";
import { state, useStoreValue } from "../../core/store";
import { CameraAttached } from "../CameraAttached";
import { clamp01, easeOut, smoothstep } from "../ease";
import { GLText, type GLTextLayout, type Reveal } from "../GLText";
import { accentHdr, useTypeScale } from "../typeScale";
import { useHitProxy } from "../useHitProxy";

const NAV: Reveal = { delay: 150, stagger: 0, rise: 0.1, duration: 0.7 };
const META: Reveal = { delay: 1150, stagger: 0, rise: 0, duration: 0.6 };
const DOT_PX = 6;
const hintFade = (): number => 1 - smoothstep((state.sectionProgress.contact - 0.5) / 0.15);

function Item({ id, label, x, y, active, onLayout }: { id: string; label: string; x: number; y: number; active: boolean; onLayout: (l: GLTextLayout) => void }) {
  const ref = useRef<Group>(null);
  useHitProxy(id, ref);
  return (
    <group position={[x, y, 0]}>
      <GLText groupRef={ref} step="meta" lines={[label]} color={active ? "ink" : "muted"} align="right" anchorY="top" reveal={NAV} hud onLayout={onLayout} />
    </group>
  );
}

export function Nav() {
  const { vw, vh, margin } = useTypeScale();
  const height = useThree((st) => st.size.height);
  const scene = useStoreValue((st) => st.sceneIndex);
  const [nav, setNav] = useState<GLTextLayout[]>([]);
  const [index, setIndex] = useState<GLTextLayout | null>(null);
  const brand = useRef<Group>(null);
  const dot = useRef<MeshBasicMaterial>(null);
  useHitProxy("brand", brand);
  const m = content.hero.meta;
  const L = -vw / 2 + margin;
  const R = vw / 2 - margin;
  const T = vh / 2 - margin;
  const B = -vh / 2 + margin;
  const mobile = useThree((st) => st.size.width) < 768;
  const px = vh / height;
  const dotR = (DOT_PX / 2) * px;

  useFrame(() => {
    if (dot.current) dot.current.opacity = state.introStarted ? easeOut(clamp01((performance.now() - state.introStartedAt - META.delay) / (META.duration * 1000))) : 0;
  });

  const fs = nav[0]?.fontSize ?? 0.1;
  const gap = 2.4 * fs;
  const xs: number[] = [];
  let x = R;
  for (let i = content.nav.length - 1; i >= 0; i--) {
    xs[i] = x;
    x -= (nav[i]?.width ?? 0) + gap;
  }
  const onItem = (i: number) => (l: GLTextLayout) =>
    setNav((p) => {
      const q = p[i];
      if (q && q.width === l.width && q.fontSize === l.fontSize) return p;
      const next = [...p];
      next[i] = l;
      return next;
    });
  // mobile: the brand takes the whole top row, so nav and index drop to rows below it
  const navY = mobile ? T - fs * 3 : T;
  const trY = T - fs * (mobile ? 6 : 3);

  return (
    <CameraAttached>
      <group position={[L, T, 0]}>
        <GLText groupRef={brand} step="meta" lines={[m.tl]} color="muted" anchorY="top" reveal={META} hud />
      </group>
      {content.nav.map((n, i) => (
        <Item key={n.target} id={`nav-${n.target}`} label={n.label} x={xs[i] ?? R} y={navY} active={scene === i + 1} onLayout={onItem(i)} />
      ))}
      <group position={[R, trY, 0]}>
        <GLText step="meta" lines={[m.tr.replace("{n}", String(scene + 1).padStart(2, "0"))]} align="right" anchorY="top" reveal={META} hud onLayout={(l) => setIndex((p) => (p && p.width === l.width ? p : l))} />
      </group>
      {index && (
        <mesh position={[R - index.width - fs * 1.1 - dotR, trY - index.height / 2, 0]} renderOrder={10}>
          <circleGeometry args={[dotR, 24]} />
          <meshBasicMaterial ref={dot} color={accentHdr} transparent opacity={0} fog={false} depthTest={false} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <group position={[R, B, 0]}>
        <GLText step="meta" lines={[m.br]} align="right" anchorY="bottom" reveal={META} fade={hintFade} hud />
      </group>
    </CameraAttached>
  );
}
