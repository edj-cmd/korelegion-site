/* Kore Dynasty: a made-up market you can watch being traded, laid out the way trading software lays it out. Prices run down
   the right of the chart and the clock runs under it; beside them sits the order panel, with the position, the gold LOCKED IN
   box and a Sell now button that never leaves. Prices are invented on the spot; nothing here is a real result.
   Scrolling changes the situation: a trade opens, the profit locks in by itself, the floor climbs until the price falls back to it,
   somebody sells by hand, one goes wrong, the day gets switched off */
import * as T from "./lib/three.js";
import { glow, ready, release } from "./live.js";
import { clamp, mix, near, seeded, run, pace } from "./stage.js";

const S = Math.sin, NC = 54, GAP = .235, PT = 11, TT = 8, V3 = (x, y, z) => new T.Vector3(x, y, z), usd = n => "$" + Math.round(Math.abs(n) * 100), gain = n => (n > -.005 ? "+" : "\u2212") + usd(n);
const clock = n => { const m = (570 + n) % 1440; return String(m / 60 | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }; // candle n on the demo's own clock
const put = (n, s) => { if (n.s !== s) n.textContent = n.s = s; }, move = (n, x, y) => { const s = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (n.t !== s) n.style.transform = n.t = s; }, fade = (n, o) => { o = o < .03 ? 0 : o > .97 ? 1 : Math.round(o * 16) / 16; if (n.o !== o) n.style.opacity = n.o = o; };
const LIT = `varying vec3 vN,vW,vC;varying float vE;uniform float under,dim;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float f=pow(1.-clamp(abs(dot(N,V)),0.,1.),2.4);float up=.5+.5*N.y*(under>0.?-1.:1.);
  vec3 c=vC*(.20+.34*up+.95*f+vE*1.1)+vec3(1.)*f*f*.35;float d=length(cameraPosition-vW);c*=mix(.12,1.,exp(-pow(d*.062,2.)))*(1.-.86*dim);if(under>0.)c*=.30*smoothstep(-2.2,0.,vW.y);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`, VS = "attribute vec4 tint;varying vec3 vN,vW,vC;varying float vE;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(normal/vec3(length(instanceMatrix[0]),length(instanceMatrix[1]),length(instanceMatrix[2])));vC=tint.rgb;vE=tint.a;gl_Position=projectionMatrix*viewMatrix*w;}";

export const start = async (cv, opt) => {
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .05, 60);
  const box = new T.BoxGeometry(1, 1, 1), tint = new Float32Array(NC * 2 * 4), tA = new T.InstancedBufferAttribute(tint, 4); box.setAttribute("tint", tA);
  const mk = u => { const m = new T.InstancedMesh(box, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: LIT, side: T.DoubleSide, uniforms: { under: { value: u }, dim: { value: 0 } } }), NC * 2); m.frustumCulled = false; scene.add(m); return m; }, up = mk(0), dn = mk(1); dn.renderOrder = -10;
  const WV = "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}";
  const floor = new T.Mesh(new T.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, uniforms: { eye: { value: cam.position }, hot: { value: V3(0, 0, 0) }, hx: { value: 0 }, off: { value: 0 }, roll: { value: 0 } }, vertexShader: WV, fragmentShader: `varying vec3 w;uniform vec3 eye,hot;uniform float hx,off,roll;void main(){float d=length(w-eye);vec2 u=vec2((w.x/${GAP}+roll)/5.,w.z/1.2),g=abs(fract(u)-.5),fw=fwidth(u);float ln=max(smoothstep(.5-fw.x*1.2,.5,g.x),smoothstep(.5-fw.y*1.2,.5,g.y));float r=length(w.xz-vec2(hx,0.));vec3 c=vec3(.012,.010,.009)+vec3(.05,.045,.04)*ln*exp(-d*.12)+hot*(.10/(1.+r*r*1.6));c*=1.-.8*off;float f=exp(-pow(d*.06,2.));gl_FragColor=vec4(c,mix(0.,.84,f));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); floor.renderOrder = -5; scene.add(floor);
  /* the chart's own grid, standing behind the candles: a line at every price on the scale, and one every five candles */
  const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { eye: { value: cam.position }, hx: { value: 0 }, off: { value: 0 }, roll: { value: 0 }, lo: { value: 95 }, rng: { value: 10 }, stp: { value: 1 }, span: { value: 2.35 } }, vertexShader: WV, fragmentShader: `varying vec3 w;uniform vec3 eye;uniform float hx,off,roll,lo,rng,stp,span;void main(){float u=(lo+(w.y-.45)/span*rng)/stp,a=1.-smoothstep(0.,fwidth(u)*1.3,abs(fract(u+.5)-.5));float x=(w.x/${GAP}+roll)/5.;a=max(a,.6*(1.-smoothstep(0.,fwidth(x)*1.3,abs(fract(x+.5)-.5))));float d=length(w-eye);
  a*=exp(-pow(d*.078,2.))*smoothstep(.02,.4,w.y)*(1.-smoothstep(span+.5,span+1.2,w.y))*(1.-.8*off);gl_FragColor=vec4(.86,.76,.64,a*.17);}` })); back.renderOrder = -4; back.scale.set(22, 3.6, 1); scene.add(back);
  /* lines that matter: where it got in, and where it gets out if it's wrong */
  const bar = (c, h) => { const m = new T.Mesh(new T.BoxGeometry(1, h, .012), new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false })); scene.add(m); return m; };
  const entryL = bar(0xf4e6cf, .010), stopL = bar(0xffa34d, .020), lastL = bar(0xffffff, .008), wall = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffa34d, transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide })), head = glow(new T.Color(.4, 1, .8), .7), burst = glow(new T.Color(1, .85, .55), 3); scene.add(wall, head, burst);
  const hud = document.createElement("div"); hud.className = "hud"; hud.innerHTML = `<div class="scale" aria-hidden="true">${"<i></i>".repeat(PT)}${"<s></s>".repeat(TT)}</div><em class="tE" aria-hidden="true"></em><em class="tS" aria-hidden="true"></em><em class="tP" aria-hidden="true"></em><em class="tN" aria-hidden="true"></em>
<div class="quote"><b>DEMO</b><span class="px"></span><i class="mode"><u>Demo</u><s>Live</s></i></div>
<div class="ticket"><p class="auto"><i></i><span>Automatic</span><b></b></p>
<dl class="stats"><div><dt>In</dt><dd></dd></div><div><dt></dt><dd></dd></div><div><dt>Open</dt><dd></dd></div></dl>
<div class="slot"><div class="held"><span>LOCKED IN</span><span>FLOOR</span><b></b><u></u></div><p class="hint"></p><div class="result" role="status"></div></div>
<button type="button" class="sell" disabled>Sell now</button><ol class="log" aria-hidden="true"></ol></div>`; cv.after(hud);
  const $ = q => hud.querySelector(q), px = $(".px"), tE = $(".tE"), tS = $(".tS"), tP = $(".tP"), tN = $(".tN"), desk = $(".ticket"), auto = $(".auto"), autoB = $(".auto b"), sell = $(".sell"), held = $(".held"), heldB = $(".held b"), heldU = $(".held u"), hint = $(".hint"), done = $(".result"), log = $(".log"),
    [sI, sS, sO] = hud.querySelectorAll(".stats dd"), sL = hud.querySelectorAll(".stats dt")[1], ticks = [...hud.querySelectorAll(".scale i")], times = [...hud.querySelectorAll(".scale s")], narrow = matchMedia("(max-width: 760px)");
  /* what the software did, newest first. A floor that keeps climbing rewrites its own line instead of filling the list */
  const feed = [], tell = (k, s) => { if (k === "up" && feed[0]?.k === "up") { feed[0].n.lastChild.textContent = s; return; } const n = document.createElement("li"); n.className = k; n.innerHTML = `<time>${clock(born)}</time><span></span>`; n.lastChild.textContent = s; log.prepend(n); feed.unshift({ k, n }); if (feed.length > 6) feed.pop().n.remove(); }, hush = () => { feed.length = 0; log.textContent = ""; };

  /* the invented market */
  const R = seeded(9), G = () => (R() + R() + R()) / 1.5 - 1, K = []; let p = 100, tick = 0, drift = 0, wild = 1, born = 0; const candle = () => ({ o: p, h: p, l: p, c: p });
  const push = () => { K.push(candle()); born++; if (K.length > NC) K.shift(); };
  for (let i = 0; i < NC; i++) { push(); for (let j = 0; j < 12; j++) { p += G() * .16 + .010 + .02 * S(i * .3); const k = K[K.length - 1]; k.c = p; k.h = Math.max(k.h, p); k.l = Math.min(k.l, p); } }
  let pos = null, note = null, rest = 0, slip = 0, lo = 95, hi = 105, stage = -1, since = 0, stopY = 0, pop = 0, glowUp = 0, stp = 1;
  const open = d => { pos = { e: p, stop: p - d, d, top: p, age: 0, safe: false, told: 0 }; stopY = pos.stop; tell("in", `In at ${p.toFixed(2)}. Stop at ${pos.stop.toFixed(2)}.`); };
  const close = why => { if (!pos) return; const g = p - pos.e; note = { g, why, t: 0 }; pos = null; rest = 3.4; pop = 1; tell(g >= 0 ? "won" : "lost", `${{ floor: "Sold at the floor", stop: "Stopped out", you: "Sold by hand" }[why]}, ${gain(g)}.`); };
  sell.addEventListener("click", () => close("you"));
  const v = V3(0, 0, 0), o = new T.Object3D(), green = [.10, .92, .60], red = [1, .24, .22], gold = [1, .70, .30], ptr = [0, 0], to = [0, 0], usedP = new Uint8Array(PT), usedT = new Uint8Array(TT);
  let W = 0, H = 0, q = 1, SX = 0, SY = 0, phone = false, axR = 0, tagW = 0, headX = 0, footY = 0, headMin = -1e9;
  const see = (x, yy, zz = .14) => { v.set(x, yy, zz).project(cam); SX = (v.x * .5 + .5) * W; SY = (-v.y * .5 + .5) * H; }, cls = (n, s) => { if (n.c !== s) n.className = n.c = s; }, html = (n, s) => { if (n.h !== s) n.innerHTML = n.h = s; };
  const onMove = e => { if (e.pointerType !== "touch") { to[0] = e.clientX / innerWidth - .5; to[1] = e.clientY / innerHeight - .5; } }; addEventListener("pointermove", onMove, { passive: true });
  const tune = pace(v => { q = v; W = 0; });
  const api = run(cv, (b, t, dt, quiet, gap) => {
    /* what's happening at this caption */
    const at = Math.round(clamp(b, 0, 7)), off = near(b, 6, .34, .3);
    if (at !== stage) { stage = at; note = null; rest = 0; since = t; if (at === 0 || at === 1 || at === 5 || at === 6) { pos = null; hush(); } if (at === 1 || at === 5) rest = .5; if (at === 6) tell("off", "Daily limit reached. Trading is off."); if (pos) pos.age = 0; }
    const aim = at === 2 ? .60 : at === 3 ? (pos && pos.safe && pos.age > 3.8 ? -1.5 : .66) : at === 4 ? .42 : at === 5 ? (pos ? -.62 : .25) : at === 1 ? .14 : at === 7 ? .30 * S(t * .5) + .12 : .22 * S(t * .37); drift += (aim - drift) * (1 - Math.exp(-dt * 1.6)); wild = 1 - off;
    p += (drift * dt + G() * Math.sqrt(dt) * .42) * wild; p = Math.max(60, p); const k = K[K.length - 1]; k.c = p; k.h = Math.max(k.h, p); k.l = Math.min(k.l, p); tick += dt * wild; if (tick > .62) { tick -= .62; push(); slip += 1; } slip *= Math.exp(-dt * 7);
    rest = Math.max(0, rest - dt); if (!pos && !rest && at > 0 && at !== 6) { note = null; open(at === 5 ? 1.5 : 1.9); }
    if (pos) { pos.age += dt; pos.top = Math.max(pos.top, p); /* far enough up, it puts a floor under the trade by itself; the floor follows the price and never steps back */
      if (at > 1 && at !== 5 && t - since > 1 && p > pos.e + 1.25) pos.safe = true;
      if (pos.safe) { pos.stop = Math.max(pos.stop, Math.round((pos.top - 1) * 10) / 10); if (!pos.told) { pos.told = pos.stop; tell("lock", `Floor set at ${pos.stop.toFixed(2)}.`); } else if (pos.stop >= pos.told + .4) { pos.told = pos.stop; tell("up", `Floor up to ${pos.stop.toFixed(2)}.`); } }
      if (p <= pos.stop) { p = pos.stop; close(pos.safe ? "floor" : "stop"); } else if (at === 4 && pos.age > 3.9 && p > pos.e) close("you"); }
    if (note) note.t += dt; pop *= Math.exp(-dt * 2.6); if (pos) stopY += (pos.stop - stopY) * (1 - Math.exp(-dt * 9));

    const tall = innerWidth / innerHeight < .85, seen = phone ? 14 : tall ? 26 : 36; let a = 1e9, z = -1e9; for (let i = NC - seen; i < NC; i++) { a = Math.min(a, K[i].l); z = Math.max(z, K[i].h); } if (pos) a = Math.min(a, pos.stop - .3); if (phone) z += (z - a) * .16; const m = 1 - Math.exp(-dt * 3); lo += (a - lo) * m; hi += (z - hi) * m; if (quiet) return;
    if (cv.clientWidth !== W || cv.clientHeight !== H) { W = cv.clientWidth; H = cv.clientHeight; r.setPixelRatio(opt.ratio || Math.min(devicePixelRatio, W < 800 ? 2 : 1.75) * q); r.setSize(W, H, false);
      /* where the panel left room: the scale's right edge, and the spot the newest price is held at */
      phone = narrow.matches; axR = phone ? W - 8 : desk.offsetLeft - 16; tagW = phone ? 98 : 114; headX = axR - tagW - (phone ? 30 : 60); footY = phone ? desk.offsetTop - 12 : H;
      { const row = px.parentNode, sw = row.querySelector(".mode"); headMin = phone ? (sw.offsetParent ? row.offsetTop + row.offsetHeight : 56) + 42 : -1e9; } /* on a phone the newest price stays under the top row, with room for the amount that rides above it */ }
    const rng = Math.max(2.2, hi - lo), span = phone ? 1.2 : 2.35, y = n => Math.max(.02, .45 + (n - lo) / rng * span), X = i => (i - NC + 1 + slip) * GAP, hx = X(NC - 1), hy = y(p), roll = ((born - 1 - slip) % 5 + 5) % 5;
    /* the camera first, so everything after it can be pinned to the screen: the newest price sits at one spot whatever the view does */
    ptr[0] += (to[0] - ptr[0]) * .05; ptr[1] += (to[1] - ptr[1]) * .05; const zoom = near(b, 3, .3, .4) + near(b, 4, .3, .4) * .6, D = (tall ? 8.6 : 7.4) - zoom * (tall ? 1.1 : 1.3), an = mix(-.42, -.18, zoom) + ptr[0] * .3 + .04 * S(t * .3);
    v.set(hx - (tall ? .62 : 1.6), 1.55, 0); cam.position.set(v.x + S(an) * D, 2.0 + ptr[1] * .5 + .5 * off, Math.cos(an) * D); cam.lookAt(v); cam.fov = tall ? 42 : 34; cam.aspect = W / H; cam.clearViewOffset(); cam.updateMatrixWorld();
    see(hx, hy); const x0 = SX, y0 = SY; see(hx + 1, hy); const end = hx + (axR - tagW - 8 - headX) / Math.max(1, SX - x0); see(end, .45); const lift = phone ? Math.min(SY - footY + 14, y0 - headMin) : tall ? H * .092 : -H * .06, headY = y0 - lift; cam.setViewOffset(W, H, x0 - headX, lift, W, H);

    for (let i = 0; i < NC; i++) { const c = K[i], x = X(i), g = c.c >= c.o, col = g ? green : red, last = i === NC - 1, y0 = y(Math.min(c.o, c.c)), y1 = y(Math.max(c.o, c.c)), thin = clamp(i / 7);
      const set = (n, cx, y0, y1, w) => { const h = Math.max(.016, y1 - y0); o.position.set(cx, (y0 + y1) / 2, 0); o.scale.set(w * thin + .0001, h, w * thin + .0001); o.updateMatrix(); up.setMatrixAt(n, o.matrix); o.position.y *= -1; o.updateMatrix(); dn.setMatrixAt(n, o.matrix); tint.set([...col, last ? .9 : .12 + .25 * clamp((i - NC + 9) / 9)], n * 4); };
      set(i, x, y0, y1, .145); set(NC + i, x, y(c.l), y(c.h), .022); }
    up.instanceMatrix.needsUpdate = dn.instanceMatrix.needsUpdate = tA.needsUpdate = true; up.material.uniforms.dim.value = dn.material.uniforms.dim.value = off;
    const won = !note || note.g >= 0, len = tall ? 5.4 : 8.6; for (const [l, n] of [[entryL, pos?.e], [stopL, pos ? stopY : null]]) { l.visible = n != null; if (l.visible) { l.position.set(end - len / 2, y(n), .14); l.scale.x = len; } }
    wall.visible = !!pos; if (pos) { const yy = y(stopY); wall.position.set(end - len / 2, yy / 2, .13); wall.scale.set(len, yy, 1); }
    const hue = pos ? (p >= pos.e ? green : red) : gold; head.material.color.setRGB(...hue); head.position.set(hx, hy, .12); head.scale.setScalar(.55 + .10 * S(t * 5)); head.material.opacity = 1 - off; burst.visible = pop > .02; burst.position.set(hx, hy, .3); burst.scale.setScalar(1 + (1 - pop) * 6); burst.material.opacity = pop * .9; burst.material.color.setRGB(...(won ? gold : red));
    lastL.position.set((hx + end) / 2, hy, .14); lastL.scale.x = Math.max(.01, end - hx); lastL.material.color.setRGB(...hue); lastL.material.opacity = .5 * (1 - off);
    const fu = floor.material.uniforms; fu.hot.value.set(...hue); fu.hx.value = hx; fu.off.value = off; fu.roll.value = roll;
    /* the scale picks a round step and keeps it until the range has really changed, so the lines don't flicker between two */
    const want = rng / (span * 1.9); if (want > stp * 1.45 || want < stp * .6) stp = [.25, .5, 1, 2, 5, 10, 20].find(n => n >= want * .85) || 50;
    const bu = back.material.uniforms; back.position.set(hx - 9.5, 1.8, -.2); bu.hx.value = hx; bu.off.value = off; bu.roll.value = roll; bu.lo.value = lo; bu.rng.value = rng; bu.stp.value = stp; bu.span.value = span;
    r.render(scene, cam); cv.classList.add("live");

    /* the numbers around the chart: prices down the right, the clock along the foot */
    const ink = 1 - .6 * off; usedP.fill(0); usedT.fill(0);
    let yE = 0, yS = 0; if (pos) { see(end, y(pos.e)); yE = SY; see(end, y(stopY)); yS = phone ? Math.min(SY, footY - 6) : SY; } /* on a phone the stop's tag stays above the ticket, even when its line has slid behind it */ const showE = !!pos && Math.abs(yE - yS) > 26 && Math.abs(yE - headY) > 27;
    const room = sy => { const g = phone ? 25 : 18, by = v => clamp((Math.abs(sy - v) - g) / 5 + 1); return by(headY) * (pos ? by(yS) : 1) * (showE ? by(yE) : 1); }; // a price on the scale steps aside for a tag that lands on it
    for (let n = Math.ceil((lo - .25 / span * rng) / stp), top = (lo + (span + .4) / span * rng) / stp; n <= top; n++) { const j = (n % PT + PT) % PT, pr = n * stp, yy = y(pr); see(end, yy); usedP[j] = 1; put(ticks[j], pr.toFixed(2)); move(ticks[j], axR, SY); fade(ticks[j], SY < (phone ? 116 : 84) || SY > footY ? 0 : ink * room(SY) * clamp((yy - .2) / .3) * clamp((span + .85 - yy) / .3)); }
    if (!phone) for (let i = NC - 1; i > NC - 40; i--) { const n = born - NC + i; if (n % 5) continue; see(X(i), 0, .45); const j = n / 5 % TT, far = axR - tagW - 30; if (SX < W * .38 || SX > far || SY > H - 66) continue; usedT[j] = 1; put(times[j], clock(n)); move(times[j], SX, SY + 8); fade(times[j], ink * clamp((SX - W * .38) / 70) * clamp((far - SX) / 30) * clamp((H - 66 - SY) / 24)); }
    for (let i = 0; i < PT; i++) if (!usedP[i]) fade(ticks[i], 0); for (let i = 0; i < TT; i++) if (!usedT[i]) fade(times[i], 0);
    /* the tags on the scale: the price now, where it got in, and the stop that turns into the floor */
    const safe = !!pos && pos.safe, day = off > .5, upNow = !!pos && p >= pos.e;
    put(px, p.toFixed(2)); cls(px, p < k.o ? "px fell" : "px"); put(tP, p.toFixed(2)); cls(tP, pos ? (upNow ? "tP up" : "tP down") : "tP"); move(tP, axR, headY); fade(tP, ink);
    fade(tE, showE ? ink * (phone ? clamp((footY + 2 - yE) / 10) : 1) : 0); /* and the price it got in at bows out before it reaches the ticket */ fade(tS, pos ? ink : 0); fade(tN, pos ? 1 : 0);
    if (pos) { put(tE, "In " + pos.e.toFixed(2)); move(tE, axR, yE); put(tS, (safe ? "Floor " : "Stop ") + stopY.toFixed(2)); cls(tS, safe ? "tS safe" : "tS"); move(tS, axR, yS); put(tN, gain(p - pos.e)); cls(tN, upNow ? "tN up" : "tN down"); move(tN, headX, headY - (phone ? 15 : 22)); }
    /* the order panel */
    put(sI, pos ? pos.e.toFixed(2) : "\u2013"); put(sL, safe ? "Floor" : "Stop"); put(sS, pos ? stopY.toFixed(2) : "\u2013"); cls(sS, safe ? "gold" : pos ? "amber" : ""); put(sO, pos ? gain(p - pos.e) : "\u2013"); cls(sO, pos ? (upNow ? "up" : "down") : "");
    cls(held, safe ? "held on" : "held"); if (safe) { put(heldB, usd(stopY - pos.e)); put(heldU, stopY.toFixed(2)); }
    sell.disabled = !pos; cls(sell, at === 4 && pos && pos.age > 3.65 ? "sell hit" : "sell"); put(autoB, day ? "Off for today" : pos ? "In a trade" : "Watching"); cls(auto, day ? "auto off" : "auto");
    const told = !pos && (day || !!note); cls(done, told ? "result on" : "result"); cls(hint, !safe && !told ? "hint on" : "hint"); put(hint, pos ? "Stop is on. The floor sets itself when the trade is up enough." : "No trade open.");
    if (day) { html(done, "<b>Done for today</b><span>The daily limit switched it off</span>"); done.dataset.k = "off"; } else if (note) { html(done, `<b>${gain(note.g)}</b><span>${{ floor: "Sold at the floor. It sold by itself.", stop: "Stopped out. Small loss, over quickly.", you: "Sold. Your call, one press." }[note.why]}</span>`); done.dataset.k = note.g >= 0 ? "up" : "down"; }
    const gold_ = safe ? 1 : 0; glowUp += (gold_ - glowUp) * .12; stopL.material.color.setRGB(1, mix(.30, .56, glowUp), .06); wall.material.color.copy(stopL.material.color); wall.material.opacity = .07 + .10 * glowUp;
    if (tune(gap) === "dead") opt.fail?.();
  }, opt, true);
  api.free = () => { api.stop(); removeEventListener("pointermove", onMove); hud.remove(); release(r); };
  await ready(r, scene, cam); api.wake(); return api;
};
