/* How Kore Remote works, step by step: pair once, see the Mac, drive it, and get back on by itself */
import { clamp, mix, sm, near, paper, run } from "./stage.js";
import { desk } from "./remote.js";

export const start = async (el, opt) => {
  el.innerHTML = `<div class="linkup"><div class="mac"><div class="lid">${desk()}<div class="ready"><img src="img/icon-remote.webp" alt=""><b>Ready for your iPhone</b><i>Open this link on it, once</i><span>Pairing link</span></div></div><div class="base"></div></div>
    <canvas></canvas><div class="phone"><div class="glass">${desk()}<div class="lost">Reconnecting</div><i class="tap"></i></div><div class="vert"><img src="img/icon-remote.webp" alt=""><b></b><i></i></div></div>
    <div class="how"><span>Direct touch</span><span>Trackpad</span><span>Keyboard</span></div></div>`;
  const $ = s => el.querySelector(s), box = $(".linkup"), mac = $(".mac"), ph = $(".phone"), ready = $(".ready"), vert = $(".vert"), vb = $(".vert b"), vi = $(".vert i"), lost = $(".lost"), tap = $(".tap"), how = [...el.querySelectorAll(".how span")], both = [...el.querySelectorAll(".desk")], [md, pd] = both, wipe = paper($("canvas"));
  await Promise.all([...el.querySelectorAll("img")].map(i => i.decode?.().catch(() => {}))); el.classList.add("live");
  const WORDS = "Pick up the paint", path = u => [50 + 27 * Math.cos(u) + 6 * Math.cos(2.7 * u), 50 + 24 * Math.sin(u * 1.3)];
  for (const d of both) { const n = d.querySelector('.win[data-app=notes] .w-note'); n.insertAdjacentHTML("beforeend", '<i class="typed"></i>'); for (const w of d.querySelectorAll(".win")) w.classList.toggle("shut", !["notes", "zero"].includes(w.dataset.app)); const put = (k, x, y, z) => { const w = d.querySelector(`.win[data-app=${k}]`); w.style.cssText = `left:${x}%;top:${y}%;z-index:${z}`; }; put("zero", 8, 14, 1); put("notes", 48, 24, 2); }
  const typed = [...el.querySelectorAll(".typed")], ptrs = both.map(d => d.querySelector(".ptr"));
  let at = -1, since = 0;
  /* how far down the stage the tallest caption starts. Read again only when the stage changes size or the fonts arrive */
  const stage = el.parentNode, lines = [...stage.querySelectorAll(".says > li")], down = n => { let y = 0; for (; n && n !== stage; n = n.offsetParent) y += n.offsetTop; return y; };
  let lw = 0, lh = 0, lim = 0; document.fonts?.ready.then(() => { lw = 0; });
  return run(el, (b, t) => {
    if (Math.round(b) !== at) { at = Math.round(b); since = t; } const here = t - since;
    const W = el.clientWidth, H = el.clientHeight, tall = W / H < .85, wide = sm(1.35, 1.95, b), on = sm(1.2, 1.9, b), pair = sm(.5, 1.0, b);
    /* where the two devices stand. On a phone, or a tablet held upright, they are stacked above the words, so both are sized to end just above the tallest caption.
       That spot is measured, because Safari's bars and the size of the type both move it. 1.0364 is the stack with the phone on its side (half the Mac's width for its lid,
       plus .9 x .596 for the phone); 1.113 is the phone standing up */
    if (tall && (W !== lw || H !== lh)) { lw = W; lh = H; lim = Math.min(...lines.map(down).filter(y => y > 0)); if (!(lim > 240 && lim < H)) { lim = H - (W > 760 ? 313 : 226); lw = 0; } }
    const my = tall ? 116 : H * .15, room = lim - my - 8, fit = tall ? clamp((room - 18) / (W * 1.0364), .5, 1) : 1, up = clamp((room / (W * fit) - .5) / 1.113, .46, .56);
    const mw = tall ? W * .80 * fit : W * .43, mx = tall ? (W - mw) / 2 : W * .50, pl = tall ? mix(W * up, W * .90, wide) * fit : mix(W * .27, W * .33, wide), phh = pl * .47, px = tall ? W * .5 : mix(W * .53, W * .605, wide), py = tall ? my + mw * .625 + mix(pl * .55, phh * .5 + 18, wide) : mix(H * .60, H * .74, wide);
    mac.style.cssText = `width:${mw}px;left:${mx}px;top:${my}px`; ph.style.cssText = `width:${pl}px;left:${px - pl / 2}px;top:${py - phh / 2}px;rotate:${(mix(90, tall ? 0 : -4, wide)).toFixed(2)}deg`; vert.style.opacity = 1 - sm(1.35, 1.6, b); box.style.setProperty("--pw", pl + "px");
    ready.style.opacity = 1 - sm(1.3, 1.6, b); ready.style.scale = 1 - .06 * sm(1.3, 1.6, b); const joined = pair > .9; vb.textContent = b < .55 ? "No Mac yet" : joined ? "Paired" : "Pairing"; vi.textContent = b < .55 ? "Waiting for your link" : joined ? "You won't do this again" : "Trading keys"; vert.classList.toggle("ok", joined);
    /* the drop: every few seconds on the last step the line goes, then comes back */
    const c4 = b > 3.55 ? here % 6.5 : 9, gone = c4 > 1.3 && c4 < 3.2 ? 1 : 0; lost.style.opacity = gone; pd.style.filter = gone ? "blur(3px) brightness(.4)" : "";
    pd.style.opacity = on;
    /* your finger, three ways */
    const m = b > 2.5 && b < 3.5 ? Math.floor(here / 2.4) % 3 : -1, u = t * .8, [x, y] = path(gone ? 3 : u); how.forEach((h, i) => h.classList.toggle("on", i === m)); $(".how").style.opacity = near(b, 3, .3, .25);
    ptrs.forEach(p => { p.style.left = x + "%"; p.style.top = y + "%"; }); const f = m === 1 ? [30 + x * .4, 66 + (y - 50) * .5] : [x, y]; tap.style.left = 7.5 + f[0] * .85 + "%"; tap.style.top = f[1] + "%"; tap.style.opacity = (m === 0 || m === 1 ? 1 : 0) * near(b, 3, .3, .25);
    const s = m === 2 ? WORDS.slice(0, Math.floor((here % 2.4) * 9)) : b > 3.5 ? WORDS : ""; for (const n of typed) if (n.textContent !== s) n.textContent = s;
    /* the line between them */
    const [g] = wipe(), ax = mx + mw * (tall ? .5 : .30), ay = my + mw * .60, bx = px, by = py, live = b < .5 ? 0 : gone ? 0 : 1, N = 44; if (live) { g.globalCompositeOperation = "lighter"; for (let i = 0; i < N; i++) { const q = (i / N + t * .22 * (i % 2 ? 1 : 1)) % 1, k = i % 2 && on > .5 ? 1 - q : q, X = mix(ax, bx, k) + Math.sin(k * Math.PI) * Math.sin(i * 2.4 + t) * 15, Y = mix(ay, by, k); g.fillStyle = `rgba(110,165,255,${(.8 * Math.sin(k * Math.PI) * sm(.45, .7, b)).toFixed(3)})`; g.beginPath(); g.arc(X, Y, 1.2 + (i % 5) * .45, 0, 7); g.fill(); }
      const sound = sm(1.75, 2, b) * (1 - sm(2.3, 2.6, b)); if (sound > .01) for (let i = 0; i < 4; i++) { const q = (t * .45 + i / 4) % 1; g.strokeStyle = `rgba(150,190,255,${(sound * .5 * (1 - q)).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.arc(px, py, phh * .5 + q * pl * .6, -.6 - Math.PI / 2, .6 - Math.PI / 2); g.stroke(); } }
  }, opt);
};
