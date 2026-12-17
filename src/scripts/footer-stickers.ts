/** Footer storyboard: scroll-linked panel grow, wordmark rise, draggable stickers. */
export function initFooterStickers() {
  const layer = document.querySelector<HTMLElement>("[data-footer-stickers]");
  const footer = layer?.closest("footer");
  if (!layer || !footer || layer.dataset.ready) return;
  layer.dataset.ready = "true";
  const space = document.querySelector<HTMLElement>(".Footer_Space");
  const wordmark = footer.querySelector<HTMLElement>(".Footer_Big_Logo_Text");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, v));

  wordmark
    ?.querySelectorAll<HTMLElement>(":scope > span")
    .forEach((part, i) => part.style.setProperty("--i", String(i)));

  const play = () => {
    footer.classList.remove("fs-in");
    void footer.offsetWidth;
    footer.classList.add("fs-in");
  };
  // A fixed footer is always "on screen": measure the spacer that reveals it.
  const fixed = () =>
    !!footer.closest(".Footer_Wrapper")?.classList.contains("Fixed");

  // Scroll-linked: 0 while the footer is still hidden, 1 once fully revealed.
  // The storyboard plays once, when a fifth of it is revealed.
  let raf = 0;
  let played = false;
  const update = () => {
    raf = 0;
    const target = fixed() && space ? space : footer;
    const r = target.getBoundingClientRect();
    const vh = innerHeight;
    const span = Math.min(r.height, vh) || 1;
    const p = clamp((vh - r.top) / span, 0, 1);
    footer.style.setProperty("--fs-sp", (1 - (1 - p) ** 2).toFixed(4));
    if (!played && p >= 0.2) {
      played = true;
      play();
    }
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  update();
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);

  wordmark?.style.setProperty("pointer-events", "auto");
  wordmark?.style.setProperty("cursor", "pointer");
  wordmark?.addEventListener("click", () => {
    layer.querySelectorAll<HTMLElement>(".fs-st").forEach(goHome);
    if (!reduced.matches) play();
  });

  const wiggle = (el: Element | null, frames: Keyframe[], duration: number) => {
    if (!reduced.matches)
      (el as HTMLElement | null)?.animate?.(frames, {
        duration,
        easing: "cubic-bezier(.3,1.4,.4,1)",
      });
  };
  const slap: Keyframe[] = [
    { transform: "scale(1.14)" },
    { transform: "scale(.93,1.04)", offset: 0.4 },
    { transform: "scale(1.02,.98)", offset: 0.7 },
    { transform: "none" },
  ];
  const shake: Keyframe[] = [
    { transform: "none" },
    { transform: "rotate(-14deg) scale(1.1)", offset: 0.3 },
    { transform: "rotate(9deg)", offset: 0.6 },
    { transform: "none" },
  ];

  let z = 3;
  const put = (st: HTMLElement, x: number, y: number) => {
    st.style.left = clamp(x, 2, 98) + "%";
    st.style.top = clamp(y, -60, 110) + "%";
  };
  function goHome(st: HTMLElement) {
    put(st, Number(st.dataset.x), Number(st.dataset.y));
    wiggle(st.querySelector(".fs-lift"), slap, 420);
  }

  layer.querySelectorAll<HTMLElement>(".fs-st").forEach((st) => {
    const btn = st.querySelector<HTMLButtonElement>(".fs-btn")!;
    const lift = st.querySelector(".fs-lift");
    let drag: {
      id: number;
      sx: number;
      sy: number;
      px: number;
      py: number;
      lx: number;
      t: number;
      tilt: number;
      w: number;
      h: number;
      went: boolean;
    } | null = null;

    btn.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const r = layer.getBoundingClientRect();
      btn.setPointerCapture(e.pointerId);
      st.style.zIndex = String(++z);
      drag = {
        id: e.pointerId,
        sx: parseFloat(st.style.left),
        sy: parseFloat(st.style.top),
        px: e.clientX,
        py: e.clientY,
        lx: e.clientX,
        t: performance.now(),
        tilt: 0,
        w: r.width,
        h: r.height,
        went: false,
      };
    });
    btn.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.px;
      const dy = e.clientY - drag.py;
      if (!drag.went && Math.hypot(dx, dy) < 4) return;
      if (!drag.went) st.classList.add("is-drag");
      drag.went = true;
      put(st, drag.sx + (dx / drag.w) * 100, drag.sy + (dy / drag.h) * 100);
      // Tilt with the throw: smoothed horizontal velocity.
      const now = performance.now();
      const v = (e.clientX - drag.lx) / Math.max(1, now - drag.t);
      drag.tilt = drag.tilt * 0.75 + clamp(v * 22, -24, 24) * 0.25;
      drag.lx = e.clientX;
      drag.t = now;
      st.style.setProperty("--tilt", drag.tilt.toFixed(2) + "deg");
    });
    const end = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const went = drag.went;
      drag = null;
      st.classList.remove("is-drag");
      st.style.setProperty("--tilt", "0deg");
      wiggle(lift, went ? slap : shake, went ? 420 : 520);
    };
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointercancel", end);
    btn.addEventListener("dblclick", () => goHome(st));
    btn.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 6 : 2;
      const go: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      if (go[e.key]) {
        e.preventDefault();
        st.style.zIndex = String(++z);
        put(
          st,
          parseFloat(st.style.left) + go[e.key][0],
          parseFloat(st.style.top) + go[e.key][1],
        );
      } else if (e.key === "Escape" || e.key === "Home") {
        e.preventDefault();
        goHome(st);
      }
    });
  });
}
