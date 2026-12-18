// Work scene: 6 procedural-shader cards on an arc rotated by scroll, hover bend, active-card info and hit proxies.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Group, Mesh, ShaderMaterial } from "three";
import { content } from "../../content";
import { setActiveCard, state, useStoreValue } from "../../core/store";
import { clamp01, easeHover, easeOut } from "../ease";
import { GLText, type Reveal } from "../GLText";
import { makeCardMaterial } from "../shaders/cardArt";
import { ANCHORS, workFade } from "../stops";
import { useTypeScale } from "../typeScale";
import { useHitProxy } from "../useHitProxy";

const INFO: Reveal = { delay: 0, stagger: 40, rise: 0.1, duration: 0.6 };
const LAST = content.works.length - 1;
const HOVER_S = 0.35;
const OUT_S = 0.25;
const fade = (): number => workFade(state.smoothProgress);

interface CardProps {
  index: number;
  material: ShaderMaterial;
  w: number;
  h: number;
  angle: number;
  radius: number;
  arc: { current: number };
  finePointer: boolean;
}

function Card({ index, material, w, h, angle, radius, arc, finePointer }: CardProps) {
  const ref = useRef<Mesh>(null);
  const hover = useRef(0);
  useHitProxy(`card-${index}`, ref);

  useFrame(({ clock }, delta) => {
    const m = ref.current;
    if (!m) return;
    const dt = Math.min(delta, 0.1);
    const on = finePointer && state.hover[`card-${index}`] === true;
    hover.current = clamp01(hover.current + (on ? dt : -dt) / HOVER_S);
    const e = easeHover(hover.current);
    const u = material.uniforms;
    if (!u.uTime || !u.uBend || !u.uShift || !u.uDim || !u.uFade) return;
    const f = fade();
    u.uFade.value = f;
    // opaque while fully visible so the glass can still refract the cards
    material.transparent = f < 1;
    material.depthWrite = f >= 1;
    m.visible = f > 0.002;
    u.uTime.value = clock.elapsedTime;
    u.uBend.value = 0.35 * e;
    u.uShift.value = 0.006 * e;
    u.uDim.value = 1 - 0.45 * clamp01(Math.abs(index - arc.current));
    const sc = 1 + 0.04 * e;
    m.scale.set(w * sc, h * sc, w);
  });

  return (
    <mesh ref={ref} material={material} position={[radius * Math.sin(angle), 0, radius * Math.cos(angle)]} rotation={[0, angle, 0]}>
      <planeGeometry args={[1, 1, 24, 1]} />
    </mesh>
  );
}

export function Work({ mobile, finePointer }: { mobile: boolean; finePointer: boolean }) {
  const { s, vw, vh, margin } = useTypeScale();
  const height = useThree((st) => st.size.height);
  const active = useStoreValue((st) => st.activeCard);
  const arcGroup = useRef<Group>(null);
  const arc = useRef(0);
  const materials = useMemo(() => content.works.map((_, i) => makeCardMaterial(i)), []);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  const w = (mobile ? 0.6 : 0.24) * vw;
  const h = w * 1.25;
  const radius = 1.4 * vw;
  const step = (1.25 * w) / radius;
  const cardY = (mobile ? 0.12 : 0.08) * vh;

  useFrame((_, delta) => {
    const target = state.sectionProgress.work * LAST;
    arc.current += (target - arc.current) * (1 - Math.pow(1 - 0.025, Math.min(delta, 0.1) * 60));
    if (arcGroup.current) arcGroup.current.rotation.y = -arc.current * step;
    // commit only when settled near a card, so the info never flips mid-travel
    if (Math.abs(arc.current - Math.round(arc.current)) < 0.3) setActiveCard(Math.min(LAST, Math.max(0, Math.round(arc.current))));
  });

  const px = vh / height;
  const metaH = Math.max(0.17 * s, 10 * px) * 1.3;
  const titleH = 0.7 * s;
  const bodyH = Math.max(0.26 * s, 13 * px) * 1.45;
  const gap = metaH * 0.5;
  const yTitle = -(metaH + gap);
  const yDesc = yTitle - titleH - gap;
  const yTags = yDesc - bodyH - gap * 0.5;
  const [infos, setInfos] = useState<{ cur: number; prev: { idx: number; at: number } | null }>({ cur: active, prev: null });
  if (infos.cur !== active) setInfos({ cur: active, prev: { idx: infos.cur, at: performance.now() } });
  const hasPrev = infos.prev !== null;
  useEffect(() => {
    if (!hasPrev) return;
    const t = setTimeout(() => setInfos((p) => ({ ...p, prev: null })), OUT_S * 1000 + 50);
    return () => clearTimeout(t);
  }, [hasPrev, infos.cur]);
  const shown = [...(infos.prev ? [{ idx: infos.prev.idx, at: infos.prev.at }] : []), { idx: infos.cur, at: null as number | null }];

  return (
    <group position={ANCHORS.work}>
      <group ref={arcGroup} position={[0, cardY, -radius]}>
        {materials.map((m, i) => (
          <Card key={i} index={i} material={m} w={w} h={h} angle={i * step} radius={radius} arc={arc} finePointer={finePointer} />
        ))}
      </group>
      {shown.map(({ idx, at }) => {
        const item = content.works[idx];
        if (!item) return null;
        // the outgoing info fades out in place (no rise) while the new one rises
        const f = (): number => fade() * (at === null ? 1 : 1 - easeOut(clamp01((performance.now() - at) / (OUT_S * 1000))));
        return (
          <group key={idx} position={[0, cardY - h / 2 - 0.3 * s, 0]}>
            <GLText step="meta" lines={[item.index]} align="center" anchorY="top" reveal={INFO} start="mount" fade={f} />
            <group position={[0, yTitle, 0]}>
              <GLText step="title" lines={[item.title]} align="center" anchorY="top" reveal={INFO} start="mount" fade={f} />
            </group>
            <group position={[0, yDesc, 0]}>
              <GLText step="body" lines={[item.description]} color="muted" align="center" anchorY="top" reveal={INFO} start="mount" fade={f} />
            </group>
            <group position={[0, yTags, 0]}>
              <GLText step="meta" lines={[item.tags]} align="center" anchorY="top" reveal={INFO} start="mount" fade={f} />
            </group>
          </group>
        );
      })}
      <group position={[-vw / 2 + margin, -vh / 2 + margin, 0]}>
        <GLText step="meta" lines={[content.workLabel]} anchorY="bottom" fade={fade} />
      </group>
    </group>
  );
}
