// Procedural card art: one ShaderMaterial with 6 time-animated variants, hairline border, hover bend and RGB shift.
import { Color, ShaderMaterial } from "three";

/** Muted 2-color palettes (saturation <= 45%), one per variant. */
const PALETTES: [string, string][] = [
  ["#0f2a33", "#8fb6b0"],
  ["#1c1720", "#b98768"],
  ["#101a22", "#a9c4d6"],
  ["#0e1a14", "#9bb88a"],
  ["#15151b", "#b8b4d2"],
  ["#241c2e", "#d9b98f"],
];

const VERT = `
uniform float uBend;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  // cylindrical bulge across x; the mesh z scale equals the card width, so the bend is relative to it
  p.z += uBend * sin(uv.x * 3.14159265) * 0.45 * (0.6 + 0.4 * sin(uv.y * 3.14159265));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = `
uniform float uTime; uniform int uVariant; uniform float uShift; uniform float uDim; uniform float uFade;
uniform vec3 uA; uniform vec3 uB;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 19.19)); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return s;
}
const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);

float art(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(0.8, 1.0);
  float t = uTime;
  if (uVariant == 0) { // domain-warped fbm
    vec2 q = vec2(fbm(p * 3.0 + t * 0.05), fbm(p * 3.0 + vec2(5.2, 1.3) - t * 0.04));
    return smoothstep(0.2, 0.9, fbm(p * 3.0 + 2.2 * q));
  }
  if (uVariant == 1) { // moire stripes
    float a = sin(dot(p, vec2(0.94, 0.34)) * 70.0);
    float b = sin(dot(p, vec2(0.9, 0.44)) * 72.0 + t * 0.4);
    return 0.5 + 0.5 * a * b;
  }
  if (uVariant == 2) { // voronoi cells
    vec2 g = p * 6.0, ip = floor(g), fp = fract(g);
    float d1 = 8.0, d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 r = o + 0.5 + 0.45 * sin(t * 0.3 + 6.2831 * hash2(ip + o)) - fp;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
    return mix(smoothstep(0.0, 0.5, sqrt(d1)), 1.0 - smoothstep(0.0, 0.08, sqrt(d2) - sqrt(d1)), 0.45);
  }
  if (uVariant == 3) { // flow lines
    float f = fbm(p * 2.0 + vec2(0.0, t * 0.05));
    return pow(0.5 + 0.5 * sin(p.y * 46.0 + f * 14.0), 3.0);
  }
  if (uVariant == 4) { // dithered gradient
    float g = uv.y * 0.85 + 0.15 * sin(uv.x * 3.0 + t * 0.3) + 0.08 * fbm(p * 4.0 + t * 0.03);
    vec2 c = floor(uv * vec2(44.0, 55.0));
    ivec2 m = ivec2(mod(c, 4.0));
    float th = (float(BAYER[m.x + m.y * 4]) + 0.5) / 16.0;
    return step(th, g);
  }
  // ring interference
  vec2 c1 = vec2(0.18 * sin(t * 0.17), 0.2 * cos(t * 0.13));
  vec2 c2 = vec2(-0.2 * cos(t * 0.11), -0.16 * sin(t * 0.19));
  return 0.5 + 0.25 * (sin(length(p - c1) * 60.0 - t * 0.8) + sin(length(p - c2) * 56.0 + t * 0.6));
}

void main() {
  vec3 col;
  if (uShift > 0.0) {
    float r = art(vUv + vec2(uShift, 0.0)), g = art(vUv), b = art(vUv - vec2(uShift, 0.0));
    col = vec3(mix(uA.r, uB.r, r), mix(uA.g, uB.g, g), mix(uA.b, uB.b, b));
  } else {
    col = mix(uA, uB, art(vUv));
  }
  col *= uDim;
  vec2 e = min(vUv, 1.0 - vUv) * vec2(390.0, 488.0);
  float edge = 1.0 - smoothstep(0.8, 1.8, min(e.x, e.y));
  col = mix(col, vec3(0.933, 0.941, 0.965), edge * 0.3);
  gl_FragColor = vec4(col, uFade);
}`;

export const makeCardMaterial = (variant: number): ShaderMaterial => {
  const [a, b] = PALETTES[variant % PALETTES.length] ?? PALETTES[0] ?? ["#000000", "#ffffff"];
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime: { value: 0 },
      uVariant: { value: variant },
      uBend: { value: 0 },
      uShift: { value: 0 },
      uDim: { value: 1 },
      uFade: { value: 1 },
      uA: { value: new Color(a).convertLinearToSRGB() },
      uB: { value: new Color(b).convertLinearToSRGB() },
    },
  });
};
