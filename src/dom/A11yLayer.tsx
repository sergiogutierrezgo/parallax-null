// Semantic DOM layer: SEO, screen-reader content, scroll height and the styled fallback page.
import type { KeyboardEvent, MouseEvent } from "react";
import { content as c } from "../content";
import type { Mode } from "../core/capabilities";
import { scrollToCard, scrollToSection } from "../core/scroll";
import { HitProxy } from "./HitProxy";
import "./a11y.css";

export function A11yLayer({ mode }: { mode: Mode }) {
  const s = c.sections;
  const m = c.hero.meta;
  const lastLine = c.hero.wordmark.lines.at(-1);
  const onNav = (target: string) => (e: MouseEvent) => {
    if (mode !== "gl") return;
    e.preventDefault();
    scrollToSection(target);
  };
  const onCardKey = (i: number) => (e: KeyboardEvent<HTMLElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    e.currentTarget.closest("ol")?.querySelectorAll("button")[Math.min(c.works.length - 1, Math.max(0, i + step))]?.focus();
  };
  return (
    <div className="a11y">
      <a className="skip" href="#main">{c.skipLabel}</a>
      <header className="site-header">
        <HitProxy id="brand" className="brand" href="#hero" onClick={onNav("hero")}>{c.brand}</HitProxy>
        <nav aria-label={c.navLabel}>
          <ul>
            {c.nav.map((n) => (
              <li key={n.target}>
                <HitProxy id={`nav-${n.target}`} href={`#${n.target}`} onClick={onNav(n.target)}>{n.label}</HitProxy>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main">
        <section id={s.hero.id}>
          <div className="inner">
            <svg className="hero-null" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="rgb(238 240 246 / 12%)" strokeWidth="1">
              <circle cx="32" cy="32" r="16" />
              <path d="M18 46L46 18" />
            </svg>
            <div className="hero-text">
              <h1>
                <span className="sr-only">{c.hero.h1}</span>
                <span className="wordmark" aria-hidden="true">
                  {c.hero.wordmark.lines.slice(0, -1).map((l) => <span key={l}>{l}</span>)}
                  <span>{lastLine}<span className="period">{c.hero.wordmark.period}</span></span>
                </span>
              </h1>
              <p className="subline">
                {c.hero.subline.map((l, i) => (i ? [<br key="br" />, l] : l))}
              </p>
            </div>
            <div className="hero-meta meta">
              <span>{m.tl}</span>
              <span>{m.tr.replace("{n}", m.trIndex)}</span>
              <span>{m.bl}</span>
              <span>{m.br}</span>
            </div>
          </div>
        </section>
        <section id={s.work.id}>
          <div className="inner">
            <h2>{s.work.heading}</h2>
            <p className="meta">{c.workLabel}</p>
            <ol className="works">
              {c.works.map((w, i) =>
                mode === "gl" ? (
                  <li key={w.index}>
                    <HitProxy id={`card-${i}`} className="card" label={`${w.title} — ${w.description}`} onFocus={() => scrollToCard(i)} onClick={() => scrollToCard(i)} onKeyDown={onCardKey(i)}>
                      {w.title}
                    </HitProxy>
                  </li>
                ) : (
                  <li key={w.index}>
                    <span className="idx">{w.index}</span>
                    <h3>{w.title}</h3>
                    <p>{w.description}</p>
                    <p className="meta">{w.tags}</p>
                  </li>
                ),
              )}
            </ol>
          </div>
        </section>
        <section id={s.manifesto.id}>
          <div className="inner">
            <h2>{s.manifesto.heading}</h2>
            <p className="manifesto-text">{c.manifesto}</p>
            <ul className="caps">
              {c.capabilities.map((x) => <li className="meta" key={x}>{x}</li>)}
            </ul>
          </div>
        </section>
        <section id={s.contact.id}>
          <div className="inner">
            <h2>{s.contact.heading}</h2>
            <p className="statement">{c.contact.lines.map((l) => <span key={l}>{l}</span>)}</p>
            <HitProxy id="email" className="email" href={`mailto:${c.contact.email}`} onFocus={() => mode === "gl" && scrollToSection("contact")}>{c.contact.email}</HitProxy>
            <p className="meta">{c.contact.emailNote}</p>
          </div>
        </section>
      </main>
      <footer className="site-footer">{c.brand}</footer>
    </div>
  );
}
