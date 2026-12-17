// Renders the semantic page as an HTML string (no React) for the no-JS prerender in index.html.
import type { Content } from "../content";

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderStaticHtml(c: Content): string {
  const s = c.sections;
  const nav = c.nav.map((n) => `<li><a href="#${esc(n.target)}">${esc(n.label)}</a></li>`).join("");
  const works = c.works
    .map(
      (w) =>
        `<li><span class="idx">${esc(w.index)}</span><h3>${esc(w.title)}</h3><p>${esc(w.description)}</p><p class="meta">${esc(w.tags)}</p></li>`,
    )
    .join("");
  const caps = c.capabilities.map((x) => `<li class="meta">${esc(x)}</li>`).join("");
  const lines = (arr: string[]): string => arr.map((l) => `<span>${esc(l)}</span>`).join("");
  const wm = c.hero.wordmark;
  const m = c.hero.meta;
  return (
    `<div class="a11y"><a class="skip" href="#main">${esc(c.skipLabel)}</a>` +
    `<header class="site-header"><span class="brand">${esc(c.brand)}</span><nav aria-label="${esc(c.navLabel)}"><ul>${nav}</ul></nav></header>` +
    `<main id="main"><section id="${s.hero.id}"><div class="inner">` +
    `<svg class="hero-null" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="rgb(238 240 246 / 12%)" stroke-width="1"><circle cx="32" cy="32" r="16"/><path d="M18 46L46 18"/></svg>` +
    `<div class="hero-text"><h1><span class="sr-only">${esc(c.hero.h1)}</span><span class="wordmark" aria-hidden="true">${lines(wm.lines.slice(0, -1))}<span>${esc(wm.lines.at(-1) ?? "")}<span class="period">${esc(wm.period)}</span></span></span></h1>` +
    `<p class="subline">${c.hero.subline.map(esc).join("<br>")}</p></div>` +
    `<div class="hero-meta meta"><span>${esc(m.tl)}</span><span>${esc(m.tr.replace("{n}", m.trIndex))}</span><span>${esc(m.bl)}</span><span>${esc(m.br)}</span></div>` +
    `</div></section>` +
    `<section id="${s.work.id}"><div class="inner"><h2>${esc(s.work.heading)}</h2><p class="meta">${esc(c.workLabel)}</p><ol class="works">${works}</ol></div></section>` +
    `<section id="${s.manifesto.id}"><div class="inner"><h2>${esc(s.manifesto.heading)}</h2><p class="manifesto-text">${esc(c.manifesto)}</p><ul class="caps">${caps}</ul></div></section>` +
    `<section id="${s.contact.id}"><div class="inner"><h2>${esc(s.contact.heading)}</h2><p class="statement">${lines(c.contact.lines)}</p>` +
    `<a class="email" href="mailto:${esc(c.contact.email)}">${esc(c.contact.email)}</a><p class="meta">${esc(c.contact.emailNote)}</p></div></section></main>` +
    `<footer class="site-footer">${esc(c.brand)}</footer></div>`
  );
}
