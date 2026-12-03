import { useLayoutEffect } from "react";

// Compartido por ventanas superpuestas; cerrar una no libera el bloqueo de otra.
const locks = new Set();
let restore;
export function lockPageScroll() {
  const token = Symbol("overlay");
  if (!locks.size) {
    const html = document.documentElement;
    const body = document.body;
    const x = window.scrollX,
      y = window.scrollY;
    const previous = {
      html: html.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      width: body.style.width,
      padding: body.style.paddingRight,
      behavior: html.style.scrollBehavior,
    };
    const gap = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = `-${x}px`;
    body.style.width = "100%";
    if (gap > 0)
      body.style.paddingRight = `${parseFloat(getComputedStyle(body).paddingRight) + gap}px`;
    restore = () => {
      html.style.overflow = previous.html;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.width = previous.width;
      body.style.paddingRight = previous.padding;
      html.style.scrollBehavior = "auto";
      window.scrollTo(x, y);
      html.style.scrollBehavior = previous.behavior;
    };
  }
  locks.add(token);
  return () => {
    if (!locks.delete(token)) return;
    if (!locks.size) {
      restore?.();
      restore = undefined;
    }
  };
}
export function useScrollLock(open) {
  useLayoutEffect(() => (open ? lockPageScroll() : undefined), [open]);
}
