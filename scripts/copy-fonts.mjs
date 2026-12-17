// Copies the latin and latin-ext Fontsource files into public/fonts under stable names.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";

const out = "public/fonts";
mkdirSync(out, { recursive: true });

const jobs = [
  ["unbounded", "unbounded", "400", "Unbounded-400"],
  ["unbounded", "unbounded", "800", "Unbounded-800"],
  ["geist", "geist", "400", "Geist-400"],
  ["geist", "geist", "500", "Geist-500"],
  ["geist-mono", "geist-mono", "400", "GeistMono-400"],
];

for (const [pkg, prefix, weight, name] of jobs) {
  const dir = `node_modules/@fontsource/${pkg}/files`;
  for (const [subset, suffix] of [["latin", ""], ["latin-ext", "-ext"]]) {
    for (const ext of ["woff", "woff2"]) {
      if (subset === "latin-ext" && ext === "woff") continue;
      const src = `${dir}/${prefix}-${subset}-${weight}-normal.${ext}`;
      if (!existsSync(src)) throw new Error(`Missing font source: ${src}`);
      copyFileSync(src, `${out}/${name}${suffix}.${ext}`);
    }
  }
}
