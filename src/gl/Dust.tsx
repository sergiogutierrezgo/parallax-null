// Dust: soft round points on three depth planes spread along the whole camera travel; drifts, speeds up with scroll velocity, parallaxes with the pointer.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";
import { state } from "../core/store";
import { clamp01, easeOut } from "./ease";
import { CAMERA_FOV } from "./typeScale";

const X: [number, number] = [-20, 8];
const Y: [number, number] = [-50, 8];
/** z, share of the total, size in world units, parallax factor (x 0.1 vw) */
const LAYERS = [
  { z: -8, share: 0.6, size: 0.05, par: -0.15 },
  { z: -3, share: 0.3, size: 0.04, par: -0.3 },
  { z: 4, share: 0.1, size: 0.2, par: 0.6 },
];

const VERT = `
attribute float aSize; attribute float aAlpha; attribute float aPar;
uniform float uDrift; uniform vec2 uPointer; uniform vec2 uY; uniform float uScale; uniform float uIntro; uniform float uNearMax;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.y = uY.x + mod(p.y + uDrift - uY.x, uY.y - uY.x);
  p.xy += uPointer * aPar;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = max(1.0, aSize * uScale / -mv.z);
  gl_PointSize = aPar > 0.0 ? min(px, uNearMax) : px;
  vAlpha = aAlpha * uIntro;
}`;
const FRAG = `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(0.933, 0.941, 0.965, vAlpha * (1.0 - smoothstep(0.0, 1.0, d)));
}`;

const rand = (seed: number): (() => number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

export function Dust({ mobile }: { mobile: boolean }) {
  const height = useThree((st) => st.size.height);
  const dpr = useThree((st) => st.viewport.dpr);
  const vw = useThree((st) => st.viewport.getCurrentViewport(st.camera, [0, 0, 0]).width);
  const total = mobile ? 900 : 1800;
  const { geometry, material } = useMemo(() => {
    const layers = mobile ? LAYERS.slice(0, 2) : LAYERS;
    const sum = layers.reduce((a, l) => a + l.share, 0);
    const r = rand(7);
    const pos = new Float32Array(total * 3);
    const size = new Float32Array(total);
    const alpha = new Float32Array(total);
    const par = new Float32Array(total);
    let n = 0;
    layers.forEach((l, li) => {
      const count = li === layers.length - 1 ? total - n : Math.round((total * l.share) / sum);
      for (let k = 0; k < count; k++, n++) {
        pos.set([X[0] + r() * (X[1] - X[0]), Y[0] + r() * (Y[1] - Y[0]), l.z + (r() - 0.5)], n * 3);
        size[n] = l.size * (0.6 + r() * 0.8);
        alpha[n] = Math.min(0.15 + r() * 0.25, l.par > 0 ? 0.25 : 1);
        par[n] = l.par;
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aSize", new BufferAttribute(size, 1));
    g.setAttribute("aAlpha", new BufferAttribute(alpha, 1));
    g.setAttribute("aPar", new BufferAttribute(par, 1));
    const m = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: { uDrift: { value: 0 }, uPointer: { value: [0, 0] }, uY: { value: Y }, uScale: { value: 1 }, uIntro: { value: 0 }, uNearMax: { value: 6 } },
    });
    return { geometry: g, material: m };
  }, [mobile, total]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const points = useMemo(() => {
    const p = new Points(geometry, material);
    p.frustumCulled = false;
    p.renderOrder = -1;
    return p;
  }, [geometry, material]);

  useFrame((_, delta) => {
    const u = material.uniforms;
    if (!u.uDrift || !u.uPointer || !u.uScale || !u.uIntro || !u.uNearMax) return;
    u.uDrift.value += Math.min(delta, 0.1) * 0.02 * (1 + 3 * state.velocityN);
    u.uPointer.value = [state.pointerLerp.x * 0.1 * vw, state.pointerLerp.y * 0.1 * vw];
    u.uScale.value = (height * dpr) / (2 * Math.tan((CAMERA_FOV * Math.PI) / 360));
    // near bokeh never exceeds ~6 css px so it cannot read as a blob
    u.uNearMax.value = 6 * dpr;
    u.uIntro.value = state.introStarted ? easeOut(clamp01((performance.now() - state.introStartedAt) / 1400)) : 0;
  });

  return <primitive object={points} />;
}
