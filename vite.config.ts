import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { content } from "./src/content.ts";
import { renderStaticHtml } from "./src/dom/staticHtml.ts";

// Injects the semantic markup into #root so the page works without JS.
const prerender = (): Plugin => ({
  name: "prerender-static-html",
  transformIndexHtml: (html) => html.replace('<div id="root"></div>', `<div id="root">${renderStaticHtml(content)}</div>`),
});

export default defineConfig({ plugins: [react(), prerender()] });
