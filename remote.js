/* Kore Remote: a desktop you can really drive. The Mac and the phone draw the same state, and your finger on the phone moves both */
const APPS = [["ai", "Kore AI", "img/icon-ai.webp"], ["zero", "Kore Zero", "img/icon-zero.webp"], ["tv", "Kore TV", "img/icon-tv.svg"], ["notes", "Notes", ""]];
const body = { ai: `<div class="w-ai"><b>What's on for today?</b><i>Two things, and one of them can wait. Want the short version?</i></div>`, zero: `<div class="w-pic" style="background-image:url(img/map-s.webp)"><img src="img/storm.webp" alt=""></div>`, tv: `<div class="w-pic" style="background-image:url(img/tv-hero.webp)"></div>`, notes: `<div class="w-note"><b>Saturday</b><i>Fix the gate</i><i>Call the roofer back</i><i>Dinner, 7:30</i></div>` };
export const desk = () => `<div class="desk"><div class="wall"></div><div class="mb"><b></b><b></b><b></b><b></b></div>${APPS.map(a => `<div class="win" data-app="${a[0]}"><p>${a[1]}</p>${body[a[0]]}</div>`).join("")}<div class="dock">${APPS.map(a => `<span data-app="${a[0]}">${a[2] ? `<img src="${a[2]}" alt="">` : `<i class="nt"></i>`}</span>`).join("")}</div><svg class="ptr" viewBox="0 0 24 24"><path d="M4 2l15 11.2-6.7.9 3.8 7-3 1.6-3.7-7.1L4.6 20z"/></svg></div>`;

export const start = async el => {
  el.innerHTML = `<div class="mac"><div class="lid">${desk()}</div><div class="base"></div></div><div class="phone"><div class="glass">${desk()}</div></div>`;
  const both = [...el.querySelectorAll(".desk")], glass = el.querySelector(".phone .desk"), big = el.querySelector(".mac .desk");
  /* one state, positions in % of the desktop */
  const S = { x: 60, y: 62, down: false, top: 3, w: { ai: { x: 7, y: 13, on: true, z: 2 }, zero: { x: 40, y: 22, on: true, z: 3 }, tv: { x: 26, y: 12, on: false, z: 1 }, notes: { x: 62, y: 16, on: false, z: 1 } } };
  let hold = null, mine = 0, t = 0;
  const paint = () => { for (const d of both) { const p = d.querySelector(".ptr"); p.style.left = S.x + "%"; p.style.top = S.y + "%"; d.classList.toggle("down", S.down);
    for (const k in S.w) { const n = d.querySelector(`.win[data-app=${k}]`), w = S.w[k]; n.style.left = w.x + "%"; n.style.top = w.y + "%"; n.style.zIndex = w.z; n.classList.toggle("shut", !w.on); } } };
  const WW = 40, WH = 50, over = (x, y) => Object.entries(S.w).filter(([, w]) => w.on && x > w.x && x < w.x + WW && y > w.y && y < w.y + WH).sort((a, b) => b[1].z - a[1].z)[0];
  const press = () => { S.down = true;
    if (S.y > 84) { const i = Math.round((S.x - 50) / 9.2 + 1.5); if (i >= 0 && i < 4) { const w = S.w[APPS[i][0]]; if (w.on && w.z === S.top) w.on = false; else { w.on = true; w.z = ++S.top; } } return; }
    const h = over(S.x, S.y); if (!h) return; h[1].z = ++S.top; if (S.y < h[1].y + 7 && S.x < h[1].x + 4.5) h[1].on = false; else hold = { w: h[1], dx: S.x - h[1].x, dy: S.y - h[1].y }; };
  const move = (x, y) => { S.x = Math.max(1, Math.min(98, x)); S.y = Math.max(2, Math.min(97, y)); if (hold) { hold.w.x = Math.max(-12, Math.min(72, S.x - hold.dx)); hold.w.y = Math.max(6, Math.min(70, S.y - hold.dy)); } };
  const lift = () => { S.down = false; hold = null; };
  for (const s of [glass, big]) {
    const at = e => { const r = s.getBoundingClientRect(); if (s === glass) { const c = getComputedStyle(el.querySelector(".phone")).rotate, a = -(parseFloat(c) || 0) * Math.PI / 180, cx = r.left + r.width / 2, cy = r.top + r.height / 2, X = e.clientX - cx, Y = e.clientY - cy; return [(X * Math.cos(a) - Y * Math.sin(a)) / s.offsetWidth * 100 + 50, (X * Math.sin(a) + Y * Math.cos(a)) / s.offsetHeight * 100 + 50]; } return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
    s.addEventListener("pointerdown", e => { mine = performance.now(); el.classList.add("yours"); s.setPointerCapture(e.pointerId); move(...at(e)); press(); paint(); });
    s.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || S.down) { mine = performance.now(); move(...at(e)); paint(); } });
    for (const k of ["pointerup", "pointercancel"]) s.addEventListener(k, () => { lift(); paint(); });
  }
  /* until you take over, it drives itself */
  const plan = [[1.0, 60, 27], [.35, 60, 27, 1], [1.5, 32, 60, 1], [.4, 32, 60, 0], [1.1, 54.6, 90], [.2, 54.6, 90, 1], [.9, 54.6, 90, 0], [1.1, 45, 18], [.3, 45, 18, 1], [1.4, 66, 34, 1], [.4, 66, 34, 0], [1.0, 63.8, 90], [.2, 63.8, 90, 1], [1.4, 63.8, 90, 0], [1.0, 45.4, 90], [.2, 45.4, 90, 1], [1.0, 45.4, 90, 0]];
  let i = 0, u = 0, from = [S.x, S.y], raf = 0, last = 0;
  const loop = now => {
    raf = 0; const r = el.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > innerHeight) { last = 0; return; } raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; step(now, dt);
  };
  const step = (now, dt) => {
    if (now - mine < 5000 && mine) { from = [S.x, S.y]; u = 0; if (!S.down) i = 0; return; }
    const [d, x, y, dn = 0] = plan[i]; if (u === 0) { if (dn && !S.down) press(); if (!dn && S.down) lift(); } u += dt / d; const k = Math.min(1, u), e = k * k * (3 - 2 * k); move(from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e); paint(); if (u >= 1) { from = [x, y]; u = 0; i = (i + 1) % plan.length; }
  };
  paint(); el.classList.add("live"); const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }; wake(); return { wake, step, S, paint };
};
