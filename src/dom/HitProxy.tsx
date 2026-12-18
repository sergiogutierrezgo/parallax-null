// DOM link (or button, without href) that sits over a GL element (positioned each frame by syncProxies) and carries focus, click and hover.
import { useEffect, useRef, type FocusEventHandler, type KeyboardEventHandler, type MouseEventHandler, type ReactNode } from "react";
import { proxyEls } from "../core/proxies";
import { state } from "../core/store";

interface Props {
  id: string;
  href?: string;
  label?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  onFocus?: FocusEventHandler<HTMLElement>;
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
  className?: string;
  children: ReactNode;
}

export function HitProxy({ id, href, label, onClick, onFocus, onKeyDown, className, children }: Props) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) proxyEls.set(id, el);
    return () => {
      proxyEls.delete(id);
      state.hover[id] = false;
    };
  }, [id]);
  const common = {
    ref: (el: HTMLElement | null) => {
      ref.current = el;
    },
    className: `proxy ${className ?? ""}`,
    onClick,
    "aria-label": label,
    onKeyDown,
    // hover is a fine-pointer feature: touch pointers never set it
    onPointerEnter: (e: { pointerType: string }) => {
      if (e.pointerType === "mouse") state.hover[id] = true;
    },
    onPointerLeave: () => {
      state.hover[id] = false;
    },
    onFocus: (e: Parameters<FocusEventHandler<HTMLElement>>[0]) => {
      state.hover[id] = true;
      onFocus?.(e);
    },
    onBlur: () => {
      state.hover[id] = false;
    },
  };
  return href === undefined ? (
    <button type="button" {...common}>{children}</button>
  ) : (
    <a href={href} {...common}>{children}</a>
  );
}
