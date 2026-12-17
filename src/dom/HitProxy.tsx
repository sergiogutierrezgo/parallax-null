// DOM link that sits over a GL element (positioned each frame by syncProxies) and carries focus, click and hover.
import { useEffect, useRef, type MouseEventHandler, type ReactNode } from "react";
import { proxyEls } from "../core/proxies";
import { state } from "../core/store";

interface Props {
  id: string;
  href: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  className?: string;
  children: ReactNode;
}

export function HitProxy({ id, href, onClick, className, children }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) proxyEls.set(id, el);
    return () => {
      proxyEls.delete(id);
      state.hover[id] = false;
    };
  }, [id]);
  const set = (v: boolean) => () => {
    state.hover[id] = v;
  };
  return (
    <a ref={ref} className={`proxy ${className ?? ""}`} href={href} onClick={onClick} onPointerEnter={set(true)} onPointerLeave={set(false)} onFocus={set(true)} onBlur={set(false)}>
      {children}
    </a>
  );
}
