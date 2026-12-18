// Manifesto scene: paragraph whose characters light 0.2 -> 1 with scene progress, plus the capability list and STUDIO label.
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Mesh } from "three";
import { content } from "../../content";
import { state } from "../../core/store";
import { clamp01 } from "../ease";
import { GLText } from "../GLText";
import { ANCHORS } from "../stops";
import { useTypeScale } from "../typeScale";

type TroikaText = Mesh & { colorRanges: Record<number, number>; sync: () => void; textRenderInfo?: { blockBounds: number[] } };

const TEXT = content.manifesto;
const FROM = 0.1;
const TO = 0.8;
const INK = [0xee, 0xf0, 0xf6] as const;
const BG = [0x05, 0x06, 0x0a] as const;
const STEPS = 4;
const CAPS_ONE = [content.capabilities.join(" · ")];
const LABEL = [content.sections.manifesto.heading];

const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
/** Packed rgb of ink at opacity a over the bg color; troika treats range colors as linear, so the sRGB mix is decoded first. */
const mix = (a: number): number =>
  INK.map((c, i) => Math.round(255 * lin(((BG[i] ?? 0) + (c - (BG[i] ?? 0)) * a) / 255))).reduce((acc, v) => (acc << 8) | v, 0);

export function Manifesto({ mobile }: { mobile: boolean }) {
  const { s, vw, vh, margin } = useTypeScale();
  const ref = useRef<TroikaText>(null);
  const lit = useRef(-1);
  const [height, setHeight] = useState(0);
  const fs = 1.6 * s * 0.55;
  const left = mobile ? -vw / 2 + margin : -0.2 * vw;
  const width = mobile ? vw - 2 * margin : Math.min(0.7 * vw, vw / 2 - margin - left);
  const n = TEXT.length;

  useFrame(() => {
    const t = ref.current;
    if (!t) return;
    // `lit` counts quarter characters, so the range table is rebuilt only when it visibly changes
    const f = clamp01((state.sectionProgress.manifesto - FROM) / (TO - FROM)) * n;
    const q = Math.round(f * STEPS);
    if (q === lit.current) return;
    lit.current = q;
    const ranges: Record<number, number> = {};
    for (let i = 0; i < n; i++) ranges[i] = mix(0.2 + 0.8 * clamp01(f - i));
    t.colorRanges = ranges;
    t.sync();
  });

  return (
    <group position={ANCHORS.manifesto}>
      <group position={[left, 0, 0]}>
        <Text
          ref={(t) => {
            ref.current = t as unknown as TroikaText | null;
          }}
          font="/fonts/Unbounded-800.woff"
          fontSize={fs}
          letterSpacing={-0.03}
          lineHeight={0.9 * 1.25}
          maxWidth={width}
          anchorX="left"
          anchorY="middle"
          color="#EEF0F6"
          onSync={(m) => {
            const b = (m as unknown as TroikaText).textRenderInfo?.blockBounds;
            const h = b ? (b[3] ?? 0) - (b[1] ?? 0) : 0;
            setHeight((p) => (Math.abs(p - h) < 1e-4 ? p : h));
          }}
        >
          {TEXT}
          <meshBasicMaterial attach="material" fog={false} transparent depthWrite={false} toneMapped={false} />
        </Text>
        <group position={[0, -height / 2 - 1.2 * s, 0]}>
          <GLText step="meta" lines={mobile ? content.capabilities : CAPS_ONE} anchorY="top" />
        </group>
      </group>
      <group position={[-vw / 2 + margin, -vh / 2 + margin, 0]}>
        <GLText step="meta" lines={LABEL} anchorY="bottom" />
      </group>
    </group>
  );
}
