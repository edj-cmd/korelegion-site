/* What every scroll scene shares: easing helpers and one loop that glides toward the caption you've scrolled to,
   keeps moving gently while you read, and sleeps when it's off screen */
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, u) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); };
export const near = (b, i, hold = .3, fade = .35) => 1 - sm(hold, hold + fade, Math.abs(b - i)); // 1 while caption i is up
export const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/* Keeps a scene smooth. Feed it the gap between frames: when frames run long it lowers the resolution a step, and if two
   steps bought nothing (a phone in Low Power Mode draws 30 a second whatever it's given) it puts the sharpness back and
   leaves it alone. Answers "dead" when the device can't draw the scene at all */
export const pace = (apply, floor = .5) => {
  let q = 1, sum = 0, n = 0, warm = 0, first = 0, steps = 0, settled = false;
  return gap => {
    if (settled || window.keep3d || !gap || gap > 400 || ++warm < 30) return;
    sum += gap; if (++n < 40) return;
    const ms = sum / n; sum = n = 0;
    if (ms > 90) return "dead";
    if (ms < 21) { if (steps) settled = true; return; }
    if (!first) first = ms;
    if (steps >= 2 && ms > first * .86) { settled = true; if (q !== 1) apply(q = 1); return; }
    if (q <= floor) { settled = true; return; }
    steps++; apply(q = Math.max(floor, q * .8));
  };
};

export const run = (host, draw, opt = {}, hold = false) => {
  let want = opt.beat ?? 0, b = want, t = 0, raf = 0, last = 0, dead = false;
  const step = (dt, quiet, gap = 0) => { b += (want - b) * (1 - Math.exp(-dt * 5.2)); if (Math.abs(want - b) < .0004) b = want; t += dt; draw(b, t, dt, quiet, gap); if (!quiet) opt.said?.(b); };
  const loop = now => {
    raf = 0; const r = host.getBoundingClientRect(); if (dead || !r.height || r.bottom < 0 || r.top > innerHeight) { last = 0; return; }
    raf = requestAnimationFrame(loop); const gap = last ? now - last : 0; last = now; step(gap ? Math.min(.05, gap / 1000) : .016, false, gap);
  };
  const api = { set beat(x) { want = x; }, get beat() { return b; }, step, opt,
    jump(x, n = 60) { want = b = x; for (let i = 0; i < n; i++) step(.05, i < n - 1); },
    stop() { cancelAnimationFrame(raf); raf = 0; dead = true; }, wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } } };
  if (!hold) api.wake(); return api;
};
/* A 2D canvas that stays sharp and matches its box */
export const paper = cv => { const x = cv.getContext("2d"); return () => { const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio, 2); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); return [x, W, H]; }; };
