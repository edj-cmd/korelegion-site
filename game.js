/* A made-up match, played by lights on a wet pitch. No real team, league or ground */
import { clamp, mix, paper } from "./stage.js";
export const match = cv => {
  const wipe = paper(cv), P = [...Array(20)].map((_, i) => ({ a: i < 10, x: 0, z: 0, h: [(i % 5) / 4, Math.floor((i % 10) / 5)], s: i * 1.7 })); let set, from = 3, to = 7, u = 0, bx = 0, bz = 0;
  return (t, dt) => {
    const [g, W, H] = wipe(), pan = Math.sin(t * .22) * 7, at = (x, z, y = 0) => { const d = 34 + z, k = 46 / d; return [W / 2 + (x - pan) * k * W * .0175, H * .30 + (17 - y * 1.9) * k * H * .0215, k]; };
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#04070d"); sky.addColorStop(.36, "#0d1a2c"); sky.addColorStop(1, "#04070d"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { const x = ((i * 61.803) % 100) / 100 * W, y = H * (.10 + ((i * 38.197) % 100) / 100 * .27); g.fillStyle = `rgba(150,185,230,${.10 + .16 * Math.abs(Math.sin(i + t * .7))})`; g.fillRect(x, y, W * .0022, W * .0022); }
    const quad = (a, b, c, d, f) => { g.fillStyle = f; g.beginPath(); [[a, c], [b, c], [b, d], [a, d]].forEach(([x, z], i) => { const q = at(x, z); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.fill(); };
    for (let i = -6; i < 6; i++) quad(i * 9, i * 9 + 9, -16, 30, i % 2 ? "#123f2c" : "#17503a");
    g.strokeStyle = "#dfeee6b0"; g.lineWidth = Math.max(1, W * .0022); const line = (...p) => { g.beginPath(); p.forEach(([x, z], i) => { const q = at(x, z); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); };
    line([-50, -14], [50, -14]); line([-50, 28], [50, 28]); line([0, -14], [0, 28]); line(...[...Array(33)].map((_, i) => [Math.cos(i / 16 * Math.PI) * 8, 7 + Math.sin(i / 16 * Math.PI) * 8])); for (const s of [-1, 1]) { line([50 * s, -14], [50 * s, 28]); line([50 * s, -3], [36 * s, -3], [36 * s, 17], [50 * s, 17]); }
    /* everyone drifts with the ball; the ball goes from one to the next */
    u += dt / .95; if (u >= 1) { u = 0; from = to; const s = P[from].a, n = P.map((_, i) => i).filter(i => i !== from && (P[i].a === s || Math.sin(t * 9 + i) > .86)); to = n[Math.floor(Math.abs(Math.sin(t * 12.9)) * n.length) % n.length]; }
    for (const p of P) { const side = p.a ? -1 : 1, X = side * (p.h[1] * 13 + 3) + bx * .55 + Math.sin(t * .5 + p.s) * 4, Z = -9 + p.h[0] * 32 + (bz - 7) * .18 + Math.cos(t * .43 + p.s * 2) * 3; p.x += (X - p.x) * (set ? 1 - Math.exp(-dt * 1.5) : 1); p.z += (Z - p.z) * (set ? 1 - Math.exp(-dt * 1.5) : 1); } set = 1;
    const e = clamp(u * 1.25), A = P[from], B = P[to]; bx = mix(A.x, B.x, e); bz = mix(A.z, B.z, e);
    for (const p of [...P].sort((a, b) => b.z - a.z)) { const [x, y, k] = at(p.x, p.z), h = H * .064 * k, run = Math.sin(t * 9 + p.s) * h * .15; g.fillStyle = "#0006"; g.beginPath(); g.ellipse(x + h * .3, y, h * .42, h * .08, 0, 0, 7); g.fill(); g.lineCap = "round"; g.strokeStyle = "#e9f1ff"; g.lineWidth = h * .10; for (const s of [1, -1]) { g.beginPath(); g.moveTo(x, y - h * .46); g.lineTo(x + run * s, y); g.stroke(); } g.strokeStyle = p.a ? "#ffb13d" : "#5aa2ff"; g.lineWidth = h * .27; g.beginPath(); g.moveTo(x, y - h * .74); g.lineTo(x, y - h * .50); g.stroke(); g.fillStyle = "#e8c6a8"; g.beginPath(); g.arc(x, y - h * .98, h * .115, 0, 7); g.fill(); }
    const [x, y, k] = at(bx, bz, .25 + Math.sin(e * Math.PI) * 1.1); g.shadowColor = "#fff"; g.shadowBlur = 8; g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, H * .008 * k, 0, 7); g.fill(); g.shadowBlur = 0;
    for (const s of [-1, 1]) { const lx = W * (.5 + s * .43), r = g.createRadialGradient(lx, H * .05, 0, lx, H * .05, W * .28); r.addColorStop(0, "#e6f1ffd0"); r.addColorStop(.07, "#a9cdff70"); r.addColorStop(1, "#a9cdff00"); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  };
};
