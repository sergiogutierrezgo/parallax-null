// Single-line accent text whose letters roll up on hover (glyph leaves up, a copy arrives from below), clipped to the line box.
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import { Box3, Vector3, type Group, type Mesh } from "three";
import { state } from "../core/store";
import { clamp01, easeHover } from "./ease";
import type { GLTextLayout } from "./GLText";
import { colors, useTypeScale } from "./typeScale";

const FONT = "/fonts/Unbounded-400.woff";
const SIZE = 0.7;
const LS = -0.02;
const DUR = 0.35;
const STAGGER = 0.02;

type RollMesh = Mesh & { clipRect: number[]; textRenderInfo?: { blockBounds: number[]; caretPositions: Float32Array } };
interface Meas {
  width: number;
  caret: number[];
}

interface Props {
  text: string;
  /** state.hover key driving the roll */
  hoverId: string;
  groupRef?: Ref<Group>;
  onLayout?: (l: GLTextLayout) => void;
}

export function EmailRoll({ text, hoverId, groupRef, onLayout }: Props) {
  const { s, vw, margin } = useTypeScale();
  const [meas, setMeas] = useState<Meas | null>(null);
  const ready = useRef(false);
  const roll = useRef(0);
  const glyphs = useRef<(RollMesh | null)[]>([]);
  const copies = useRef<(RollMesh | null)[]>([]);
  const group = useRef<Group>(null);
  const onLayoutRef = useRef(onLayout);
  onLayoutRef.current = onLayout;
  const letters = useMemo(() => [...text].map((ch, i) => ({ ch, i })).filter((l) => l.ch !== " "), [text]);
  const total = DUR + STAGGER * text.length;

  useEffect(() => {
    state.textPending++;
    return () => {
      if (!ready.current) state.textPending--;
    };
  }, []);

  const fs = meas ? Math.min(SIZE * s, (vw - 2 * margin) / Math.max(meas.width, 1e-6)) : 0;
  const w = (meas?.width ?? 0) * fs;

  useLayoutEffect(() => {
    if (!meas) return;
    if (!ready.current) {
      ready.current = true;
      state.textPending--;
    }
    if (group.current) group.current.userData.localBox = new Box3(new Vector3(-w / 2, -fs / 2, 0), new Vector3(w / 2, fs / 2, 0));
    onLayoutRef.current?.({ width: w, height: fs, fontSize: fs });
  }, [meas, w, fs]);

  useFrame((_, delta) => {
    if (!meas) return;
    const dt = Math.min(delta, 0.1);
    roll.current = Math.min(total, Math.max(0, roll.current + (state.hover[hoverId] ? dt : -dt)));
    letters.forEach((l, k) => {
      const p = easeHover(clamp01((roll.current - l.i * STAGGER) / DUR));
      const g = glyphs.current[k];
      const c = copies.current[k];
      if (!g || !c) return;
      const half = fs / 2;
      g.position.y = -p * fs;
      c.position.y = (1 - p) * fs;
      // clipRect is local to each mesh, so it counter-moves to stay on the fixed line box
      g.clipRect = [-fs, -half + p * fs, 3 * fs, half + p * fs];
      c.clipRect = [-fs, -half - (1 - p) * fs, 3 * fs, half - (1 - p) * fs];
    });
  });

  return (
    <group
      ref={(g) => {
        group.current = g;
        if (typeof groupRef === "function") groupRef(g);
        else if (groupRef) groupRef.current = g;
      }}
    >
      <Text
        visible={false}
        font={FONT}
        fontSize={1}
        letterSpacing={LS}
        anchorX="left"
        anchorY="middle"
        onSync={(m) => {
          const info = (m as unknown as RollMesh).textRenderInfo;
          if (!info) return;
          const [minX, , maxX] = info.blockBounds as [number, number, number];
          const caret = [...text].map((_, i) => (info.caretPositions[i * 4] ?? 0) - minX);
          setMeas((p) => (p && Math.abs(p.width - (maxX - minX)) < 1e-6 ? p : { width: maxX - minX, caret }));
        }}
      >
        {text}
      </Text>
      {meas &&
        letters.flatMap((l, k) => {
          const x = -w / 2 + (meas.caret[l.i] ?? 0) * fs;
          return [glyphs, copies].map((arr, which) => (
            <Text
              key={`${which}-${l.i}`}
              ref={(m) => {
                const t = m as unknown as RollMesh | null;
                arr.current[k] = t;
                if (t) t.clipRect = [-fs, -fs / 2 - which * fs, 3 * fs, fs / 2 - which * fs];
              }}
              font={FONT}
              fontSize={fs}
              letterSpacing={LS}
              anchorX="left"
              anchorY="middle"
              color={colors.accent}
              position={[x, which === 0 ? 0 : fs, 0]}
              renderOrder={2}
            >
              {l.ch}
              <meshBasicMaterial attach="material" fog={false} transparent depthWrite={false} toneMapped={false} />
            </Text>
          ));
        })}
    </group>
  );
}
