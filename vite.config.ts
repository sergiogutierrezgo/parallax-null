import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { content } from "./src/content.ts";
import { renderStaticHtml } from "./src/dom/staticHtml.ts";

// Injects the semantic markup into #root so the page works without JS.
const prerender = (): Plugin => ({
  name: "prerender-static-html",
  transformIndexHtml: (html) => html.replace('<div id="root"></div>', `<div id="root">${renderStaticHtml(content)}</div>`),
});

// Meta CSP in production only: Vite dev injects inline styles/scripts (HMR, React refresh) that it would block.
// script-src blob: is required: troika-three-text workers importScripts() their modules from blob: URLs.
const csp = (): Plugin => ({
  name: "meta-csp",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: "default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'none'" }, injectTo: "head-prepend" }],
});

export default defineConfig({ plugins: [react(), prerender(), csp()] });
