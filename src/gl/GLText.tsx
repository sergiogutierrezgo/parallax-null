// Token-based troika text: per-word layout from measured caret positions, one-shot word-split reveal, width fitting.
import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import { Box3, Vector3, type Group, type Mesh } from "three";
import { debugEnabled, pn } from "../core/debug";
import { state } from "../core/store";
import { clamp01, easeOut } from "./ease";
import { colors, useTypeScale, type ColorToken } from "./typeScale";

export type Step = "wordmark" | "display" | "title" | "body" | "meta";

const FONT = {
  display: "/fonts/Unbounded-800.woff",
  title: "/fonts/Unbounded-400.woff",
  text: "/fonts/Geist-400.woff",
  mono: "/fonts/GeistMono-400.woff",
};
// size is a multiple of s; wordmark size comes from fitWidth.
const STEPS: Record<Step, { font: string; size: number; lh: number; ls: number; upper?: boolean }> = {
  wordmark: { font: FONT.display, size: 2, lh: 0.86, ls: -0.04 },
  display: { font: FONT.display, size: 1.6, lh: 0.9, ls: -0.03 },
  title: { font: FONT.title, size: 0.7, lh: 1, ls: -0.02 },
  body: { font: FONT.text, size: 0.26, lh: 1.45, ls: 0 },
  meta: { font: FONT.mono, size: 0.17, lh: 1.3, ls: 0.14, upper: true },
};

export interface Reveal {
  /** ms after intro start */
  delay: number;
  /** ms between words */
  stagger: number;
  /** start offset below the final position, in multiples of s (0 = opacity only) */
  rise: number;
  /** seconds */
  duration: number;
}

export interface GLTextLayout {
  width: number;
  height: number;
  fontSize: number;
}

interface Props {
  lines: string[];
  step: Step;
  /** multiplier on the step size */
  scale?: number;
  color?: ColorToken;
  align?: "left" | "center" | "right";
  anchorY?: "top" | "middle" | "bottom";
  /** accent-colored text glued to the end of the last line (the wordmark period) */
  accentSuffix?: string;
  /** wordmark: scale the font so the widest line is this wide (world units) */
  fitWidth?: number;
  reveal?: Reveal;
  /** when the reveal starts: "intro" (default), "mount" (first layout), a performance.now() time, or null (not yet) */
  start?: "intro" | "mount" | number | null;
  /** final opacity multiplier */
  opacity?: number;
  /** cap on the widest line (world units); defaults to the viewport minus margins, ignored with fitWidth */
  maxWidth?: number;
  /** screen-fixed text: ignore depth */
  hud?: boolean;
  /** scroll-bound visibility multiplier 0..1, read every frame */
  fade?: () => number;
  groupRef?: Ref<Group>;
  onLayout?: (l: GLTextLayout) => void;
}

interface Meas {
  /** width of the line at fontSize 1 */
  width: number;
  /** x of each character start at fontSize 1 */
  caret: number[];
}
interface Token {
  text: string;
  x: number;
  line: number;
  index: number;
  accent: boolean;
}
interface Layout {
  tokens: Token[];
  widths: number[];
  fs: number;
}

type TroikaMesh = Mesh & { fillOpacity: number; textRenderInfo?: { blockBounds: number[]; caretPositions: Float32Array } };

const revealEnd = (r: Reveal, count: number): number => r.delay + r.stagger * count + r.duration * 1000;

export function GLText({ lines, step, scale = 1, color, align = "left", anchorY = "middle", accentSuffix, fitWidth, reveal, start = "intro", opacity = 1, maxWidth, hud, fade, groupRef, onLayout }: Props) {
  const { s, vw, vh, margin } = useTypeScale();
  const height = useThree((st) => st.size.height);
  const readyAt = useRef(0);
  const cfg = STEPS[step];
  const texts = useMemo(
    () => lines.map((l, i) => (cfg.upper ? l.toUpperCase() : l) + (accentSuffix && i === lines.length - 1 ? accentSuffix : "")),
    [lines, cfg.upper, accentSuffix],
  );
  const meas = useRef(new Map<string, Meas>());
  const [tick, setTick] = useState(0);
  const ready = useRef(false);
  const last = useRef<Layout | null>(null);
  const group = useRef<Group>(null);
  const words = useRef<(TroikaMesh | null)[]>([]);
  const onLayoutRef = useRef(onLayout);
  onLayoutRef.current = onLayout;

  useEffect(() => {
    state.textPending++;
    return () => {
      if (!ready.current) state.textPending--;
    };
  }, []);

  useEffect(() => {
    const g = group.current;
    if (!debugEnabled || !g) return;
    pn.textObjs.add(g);
    return () => {
      pn.textObjs.delete(g);
    };
  }, []);

  const measure = (text: string, mesh: TroikaMesh): void => {
    const info = mesh.textRenderInfo;
    if (!info) return;
    const [minX, , maxX] = info.blockBounds as [number, number, number];
    const caret: number[] = [];
    for (let i = 0; i < text.length; i++) caret.push((info.caretPositions[i * 4] ?? 0) - minX);
    const prev = meas.current.get(text);
    const width = maxX - minX;
    if (prev && Math.abs(prev.width - width) < 1e-6) return;
    meas.current.set(text, { width, caret });
    setTick((t) => t + 1);
  };

  const complete = texts.every((t) => meas.current.has(t));
  const layout = useMemo<Layout | null>(() => {
    if (!complete) return last.current;
    const widths = texts.map((t) => meas.current.get(t)?.width ?? 0);
    const widest = Math.max(...widths, 1e-6);
    // body and meta never drop below a legible pixel size
    const floor = step === "body" ? 13 : step === "meta" ? 10 : 0;
    const base = fitWidth ? fitWidth / widest : Math.max(cfg.size * s * scale, (floor * vh) / height);
    const fs = fitWidth ? base : Math.min(base, (maxWidth ?? vw - 2 * margin) / widest);
    const tokens: Token[] = [];
    let index = 0;
    texts.forEach((t, line) => {
      const m = meas.current.get(t);
      if (!m) return;
      const split = accentSuffix && line === texts.length - 1 ? t.length - accentSuffix.length : t.length;
      let i = 0;
      while (i < split) {
        if (t[i] === " ") {
          i++;
          continue;
        }
        let j = i;
        while (j < split && t[j] !== " ") j++;
        tokens.push({ text: t.slice(i, j), x: m.caret[i] ?? 0, line, index: index++, accent: false });
        i = j;
      }
      if (split < t.length) tokens.push({ text: t.slice(split), x: m.caret[split] ?? 0, line, index: Math.max(0, index - 1), accent: true });
    });
    const next = { tokens, widths, fs };
    last.current = next;
    return next;
  }, [complete, tick, texts, fitWidth, cfg.size, s, scale, accentSuffix, step, vh, height, vw, margin, maxWidth]);

  const lh = cfg.lh * (layout?.fs ?? 0);
  const n = lines.length;
  const lineY = (i: number): number => (anchorY === "top" ? -(i + 0.5) : anchorY === "middle" ? n / 2 - i - 0.5 : n - i - 0.5) * lh;
  const lineX = (i: number): number => {
    const w = (layout?.widths[i] ?? 0) * (layout?.fs ?? 0);
    return align === "left" ? 0 : align === "center" ? -w / 2 : -w;
  };

  useLayoutEffect(() => {
    if (!layout) return;
    if (!ready.current) {
      ready.current = true;
      readyAt.current = performance.now();
      state.textPending--;
    }
    const w = Math.max(...layout.widths) * layout.fs;
    const h = n * lh;
    const minX = align === "left" ? 0 : align === "center" ? -w / 2 : -w;
    const minY = anchorY === "top" ? -h : anchorY === "middle" ? -h / 2 : 0;
    const box = new Box3(new Vector3(minX, minY, 0), new Vector3(minX + w, minY + h, 0));
    if (group.current) group.current.userData.localBox = box;
    onLayoutRef.current?.({ width: w, height: h, fontSize: layout.fs });
  }, [layout, n, lh, align, anchorY]);

  const startTime = (): number | null => {
    if (start === "intro") return state.introStarted ? state.introStartedAt : null;
    if (start === "mount") return readyAt.current || null;
    return start;
  };

  useFrame(() => {
    if (!layout) return;
    const meshes = words.current;
    if (!reveal && !fade) return;
    const now = performance.now();
    const base = startTime();
    const f = fade ? fade() : 1;
    layout.tokens.forEach((tok, i) => {
      const mesh = meshes[i];
      if (!mesh) return;
      if (!reveal) {
        mesh.fillOpacity = f * opacity;
        mesh.visible = mesh.fillOpacity > 0.002;
        return;
      }
      const p = base === null ? 0 : easeOut(clamp01((now - base - reveal.delay - tok.index * reveal.stagger) / (reveal.duration * 1000)));
      mesh.fillOpacity = p * opacity * f;
      mesh.visible = mesh.fillOpacity > 0.002;
      mesh.position.y = lineY(tok.line) - reveal.rise * s * (1 - p);
    });
  });

  const base = startTime();
  const done = !reveal || (base !== null && performance.now() - base > revealEnd(reveal, layout?.tokens.length ?? 0));

  return (
    <group ref={(g) => {
      group.current = g;
      if (typeof groupRef === "function") groupRef(g);
      else if (groupRef) groupRef.current = g;
    }}>
      {[...new Set(texts)].map((t) => (
        <Text key={`m-${t}`} visible={false} font={cfg.font} fontSize={1} letterSpacing={cfg.ls} lineHeight={cfg.lh} anchorX="left" anchorY="middle" onSync={(m) => measure(t, m as unknown as TroikaMesh)}>
          {t}
        </Text>
      ))}
      {layout?.tokens.map((tok, i) => (
        <Text
          key={`${tok.line}-${tok.index}-${tok.text}`}
          ref={(m) => {
            words.current[i] = m as unknown as TroikaMesh | null;
          }}
          font={cfg.font}
          fontSize={layout.fs}
          letterSpacing={cfg.ls}
          lineHeight={cfg.lh}
          anchorX="left"
          anchorY="middle"
          color={tok.accent ? colors.accent : colors[color ?? (step === "meta" ? "muted" : "ink")]}
          fillOpacity={done ? opacity : 0}
          position={[lineX(tok.line) + tok.x * layout.fs, lineY(tok.line), 0]}
          renderOrder={hud ? 10 : 2}
        >
          {tok.text}
          <meshBasicMaterial attach="material" fog={false} transparent depthWrite={false} depthTest={!hud} toneMapped={false} />
        </Text>
      ))}
    </group>
  );
}
