// Single source of every string on the page, read by the DOM layer and the GL scenes.
export const content = {
  brand: "Parallax Null",
  hero: {
    h1: "Parallax Null",
    wordmark: { lines: ["PARALLAX", "NULL"], period: "." },
    subline: ["Real-time worlds", "for curious brands."],
    meta: {
      tl: "PARALLAX NULL — CREATIVE STUDIO",
      tr: "INDEX {n}/04",
      trIndex: "01",
      bl: "CONCEPT BUILD 2026",
      br: "SCROLL ↓",
    },
  },
  nav: [
    { label: "Work", target: "work" },
    { label: "Studio", target: "manifesto" },
    { label: "Contact", target: "contact" },
  ],
  skipLabel: "Skip to content",
  navLabel: "Primary",
  sections: {
    hero: { id: "hero" },
    work: { id: "work", heading: "Work" },
    manifesto: { id: "manifesto", heading: "Studio" },
    contact: { id: "contact", heading: "Contact" },
  },
  workLabel: "CONCEPT WORK — FICTIONAL CLIENTS",
  works: [
    { index: "01", title: "Tidal Archive", description: "Interactive ocean data sculpture", tags: "WebGL · 2026" },
    { index: "02", title: "Vanta Runner", description: "Browser racing teaser", tags: "Three.js" },
    { index: "03", title: "Saltglass", description: "Configurator for a glass atelier", tags: "R3F" },
    { index: "04", title: "Night Garden", description: "Gallery you can walk through", tags: "WebXR" },
    { index: "05", title: "Signal/Noise", description: "Generative identity system", tags: "GLSL" },
    { index: "06", title: "Paper Moons", description: "Scroll story for a children's publisher", tags: "GSAP · WebGL" },
  ],
  manifesto:
    "We treat the browser as a stage. Light, glass and type, rendered sixty times a second, tuned until it feels physical.",
  capabilities: ["Real-time 3D", "Shader art", "WebXR", "Creative development", "Motion systems"],
  contact: {
    lines: ["Got a strange", "idea? Good."],
    email: "hello@parallaxnull.studio",
    emailNote: "Placeholder address — fictional studio",
    watermark: "PARALLAX NULL",
  },
};

export type Content = typeof content;

const collect = (v: unknown, out: string[]): void => {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => collect(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collect(x, out));
};

const strings: string[] = [];
collect(content, strings);

/** Unique characters of all copy, for GL font preload. */
export const allGlyphs: string = [...new Set(strings.join(""))].join("");
