/* Kore AI: the face you get on a call. This is the app's own head. The model and its mouth, brow and eye shapes are the ones
   Kore AI uses (lib/face.json), and it's drawn the way the call screen draws it: a dark blue shell under a net of light, the
   eyes lit, rings turning slowly around it and a line sweeping down. It blinks, looks around and talks by the app's own rules.
   Built when you get near it, drawn only while it's on screen, and handed back when the page closes */
import * as T from "./lib/three.js";
import { can, ready, release } from "./live.js";

const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }, i16 = s => new Int16Array(bytes(s)), u16 = s => new Uint16Array(bytes(s));
let bank; const fetchFace = () => bank ??= fetch("lib/face.json").then(r => { if (!r.ok) throw Error("face model"); return r.json(); });
const shape = m => { const src = i16(m.p), p = new Float32Array(src.length), k = m.q / 32767; for (let i = 0; i < p.length; i++) p[i] = src[i] * k; const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(u16(m.i), 1)); return g; };
const ease = k => k * k * (3 - 2 * k);

/* the call screen's rings and sweep line, drawn over the head in the same picture. Sizes are in screen points, as they are in the app */
const hud = () => new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, premultipliedAlpha: true,
  uniforms: { mid: { value: new T.Vector2() }, rad: { value: 1 }, u: { value: 1 }, rot: { value: new T.Vector2() }, line: { value: new T.Vector4() }, show: { value: 0 } },
  vertexShader: `void main() { gl_Position = vec4(position.xy * 2., 0., 1.); }`,
  fragmentShader: `uniform vec2 mid, rot; uniform float rad, u, show; uniform vec4 line;
    float on(float x, float h) { return 1. - smoothstep(h - .5, h + .5, x); }
    float dash(float s, float c, float h, float P) { return on(abs(mod(s - c + P * .5, P) - P * .5) * u, h * u); }
    float turn(float a, float r, float P) { float n = floor(6.2831853 * r / (P * u) + .5); return fract(a / 6.2831853 * n) * P; }
    void main() {
      vec2 p = gl_FragCoord.xy - mid; float d = length(p), a = atan(p.y, p.x), w = .5 * u;
      float c = .24 * on(abs(d - rad * .98), w);
      float r1 = rad * .82, r2 = rad * .66;
      c += .42 * on(abs(d - r1), w) * dash(turn(a + rot.x, r1, 8.5), .75, .75, 8.5);
      float s = turn(a + rot.y, r2, 36.); c += .32 * on(abs(d - r2), w) * (dash(s, 7., 7., 36.) + dash(s, 25., 1., 36.));
      float lx = (gl_FragCoord.x - line.x) / (line.y - line.x), g = lx > 0. && lx < 1. ? 1. - abs(lx * 2. - 1.) : 0.;
      c = c * show + .8 * g * on(abs(gl_FragCoord.y - line.z), w) * line.w;
      gl_FragColor = vec4(vec3(.31, .765, .969) * c, 0.);
    }` });

export const start = async (cv, opt = {}) => {
  if (!can()) throw Error("no 3D");
  const data = await fetchFace(), size = data.box;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.autoClear = false; r.setClearColor(0, 0); // clear to nothing from the very first frame, so the page shows through
  const scene = new T.Scene(), over = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .5, 60), root = new T.Group(); root.position.set(-data.c[0], -data.c[1], -data.c[2]); scene.add(root);
  /* the app's three looks: the shell, the net of light over it, and the eyes and teeth lit from inside */
  const fill = new T.MeshBasicMaterial({ color: 0x0e3a5c, transparent: true, opacity: .55, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), net = new T.MeshBasicMaterial({ color: 0x4fc3f7, wireframe: true, transparent: true, opacity: .28, blending: T.AdditiveBlending, depthWrite: false }), dim = new T.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
  const hg = shape(data.head), dict = {}; hg.computeBoundingBox(); const hw = hg.boundingBox.max.x - hg.boundingBox.min.x, hh = hg.boundingBox.max.y - hg.boundingBox.min.y; hg.morphTargetsRelative = true; // its real size, measured before the expressions go on
  hg.morphAttributes.position = Object.keys(data.head.t).map((n, j) => { dict[n] = j; const t = data.head.t[n], ids = u16(t.k), d = i16(t.d), a = new Float32Array(data.head.n * 3), k = t.q / 32767; for (let i = 0; i < ids.length; i++) { const o = ids[i] * 3; a[o] = d[i * 3] * k; a[o + 1] = d[i * 3 + 1] * k; a[o + 2] = d[i * 3 + 2] * k; } return new T.BufferAttribute(a, 3); });
  const head = new T.Mesh(hg, fill), wire = new T.Mesh(hg, net), inf = head.morphTargetInfluences; wire.morphTargetInfluences = inf;
  const parts = [head, new T.Mesh(shape(data.teeth), dim), wire, ...data.eyes.map(e => new T.Mesh(shape(e), dim))]; parts.forEach((m, i) => { m.renderOrder = i; m.frustumCulled = false; root.add(m); }); // the order the app draws them in
  const rings = hud(), pane = new T.Mesh(new T.PlaneGeometry(1, 1), rings), U = rings.uniforms; pane.frustumCulled = false; over.add(pane);

  /* the rest is the app's own animation, kept as it is there */
  let state = "", raf = 0, last = 0, t = 0, W = 0, H = 0, dpr = 1, phase = -1, until = 0, born = -1, mouth = 0, box = null;
  /* with a mouse it turns a little toward the pointer, then drifts back when the pointer rests */
  let mx = 0, my = 0, moved = -9, lx = 0, ly = 0; const onMove = e => { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; moved = t; box = null; } }; if (!opt.still) addEventListener("pointermove", onMove, { passive: true });
  const cur = {}, set = (n, v, k = .35) => { if (!(n in dict)) return; cur[n] = (cur[n] ?? 0) + (v - (cur[n] ?? 0)) * k; inf[dict[n]] = cur[n]; };
  let nextBlink = 2, blinkT = -1, vis = "a", visT = 0, gx = 0, gy = 0, gtx = 0, gty = 0, nextGaze = 1.5;
  const blinkGap = () => Math.random() < .2 ? .5 + Math.random() * .7 : 2 + Math.random() * 5.5;
  /* on a call the mouth follows the voice. Here there's no voice, so it listens, thinks, says a sentence, and goes round again */
  const script = [["listening", 2.4], ["thinking", 1.7], ["speaking", 4.4], ["listening", 2.1], ["speaking", 3.2], ["thinking", 1.4], ["speaking", 5]];
  const say = s => { if (s !== state) { state = s; opt.said?.(s); } };
  const frame = dt => {
    t += dt; if (t >= until) { phase = (phase + 1) % script.length; say(script[phase][0]); until = t + script[phase][1]; }
    mouth = state === "speaking" ? Math.max(0, .16 + .5 * Math.abs(Math.sin(t * 9.7 + 1.3 * Math.sin(t * 2.9))) * (.55 + .45 * Math.sin(t * 3.7 + 1))) * Math.min(1, (until - t) * 4) : 0;
    let jaw = 0, fun = 0, puck = 0, smile = .12, brow = 0, lookUp = 0, squint = 0, tilt = 0, yaw = Math.sin(t * .4) * .06, pitch = Math.sin(t * .55) * .025;
    if (state === "listening") { smile = .18; brow = .18 + .05 * Math.sin(t * 1.7); pitch += -.03 + .03 * Math.max(0, Math.sin(t * .9)); jaw = .02; }
    else if (state === "thinking") { lookUp = .5; brow = .3; smile = .02; squint = .15; tilt = .08 * Math.sin(t * .6); yaw = .14 * Math.sin(t * .5); }
    else { if (t > visT) { visT = t + .09 + Math.random() * .12; vis = "aoeum"[Math.floor(Math.random() * 5)]; }
      const open = Math.min(1, mouth * 1.6); jaw = vis === "m" ? open * .2 : open * .6; fun = vis === "o" ? open * .7 : 0; puck = vis === "u" ? open * .6 : 0; smile = vis === "e" ? .25 + open * .25 : .1; brow = .12 + .12 * open; }
    set("jawOpen", jaw, .5); set("mouthFunnel", fun, .4); set("mouthPucker", puck, .4); set("mouthSmile_L", smile, .2); set("mouthSmile_R", smile, .2);
    set("browInnerUp", brow, .15); set("browOuterUp_L", brow * .6, .15); set("browOuterUp_R", brow * .6, .15);
    /* gaze: slow drift plus a small shift every few seconds, and a longer glance away now and then while thinking or talking */
    if (t > nextGaze) { const away = state !== "listening" && Math.random() < .25; gtx = (Math.random() - .5) * (away ? .8 : .4); gty = (Math.random() - .5) * (away ? .6 : .4) + (state === "thinking" ? .15 : 0); nextGaze = t + (away ? .8 + Math.random() * .8 : 1.5 + Math.random() * 3.5); }
    gx += (gtx - gx) * Math.min(1, dt * 9); gy += (gty - gy) * Math.min(1, dt * 9);
    const dx = gx + .02 * Math.sin(t * .9) + .012 * Math.sin(t * 2.3), dy = gy + .015 * Math.sin(t * .7 + 1), up = Math.max(0, dy) + lookUp, down = Math.max(0, -dy);
    set("eyeLookUp_L", up, .5); set("eyeLookUp_R", up, .5); set("eyeLookDown_L", down, .5); set("eyeLookDown_R", down, .5);
    set("eyeLookOut_L", Math.max(0, dx), .5); set("eyeLookIn_R", Math.max(0, dx), .5); set("eyeLookIn_L", Math.max(0, -dx), .5); set("eyeLookOut_R", Math.max(0, -dx), .5); set("eyeSquint_L", squint, .1); set("eyeSquint_R", squint, .1);
    /* blink: irregular spacing, a quick close and a slower open */
    if (blinkT < 0 && t > nextBlink) { blinkT = 0; nextBlink = t + blinkGap(); }
    let bl = 0; if (blinkT >= 0) { blinkT += dt; bl = blinkT < .07 ? blinkT / .07 : 1 - (blinkT - .07) / .15; if (blinkT > .22) { blinkT = -1; bl = 0; } }
    set("eyeBlink_L", Math.max(0, bl), .9); set("eyeBlink_R", Math.max(0, bl), .9);
    let tx = 0, ty = 0; if (t - moved < 3.5) { box ??= cv.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (mx - box.left - box.width / 2) / (innerWidth * .5))); ty = Math.max(-1, Math.min(1, (my - box.top - box.height / 2) / (innerHeight * .5))); }
    lx += (tx - lx) * .045; ly += (ty - ly) * .045; yaw += lx * .24; pitch += ly * .1;
    root.rotation.y += (yaw - root.rotation.y) * .05; root.rotation.x += (pitch - root.rotation.x) * .05; root.rotation.z += (tilt - root.rotation.z) * .05;
  };
  const draw = () => {
    if (cv.clientWidth !== W || cv.clientHeight !== H) { W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; dpr = Math.min(devicePixelRatio, 2); r.setPixelRatio(dpr); r.setSize(W, H, false);
      const half = Math.tan(cam.fov * Math.PI / 360), d = Math.max(hh / .75 / (2 * half), hw / .8 / (2 * half * W / H)); cam.aspect = W / H; cam.position.set(0, size[1] * .01 - .12, d); cam.lookAt(0, -.12, 0); // the chin sits nearer the lens than the crown, so aim a little low to keep the head centred cam.updateProjectionMatrix(); box = null;
      U.mid.value.set(W * dpr / 2, H * dpr / 2); U.rad.value = Math.min(W, H) * .5 * dpr; U.u.value = dpr; }
    if (!W) return;
    /* the first time it's seen it prints itself from the top down, the sweep line leading. After that the line keeps sweeping, as it does on a call */
    const k = opt.still ? 1 : born < 0 ? 0 : Math.min(1, (t - born) / 1.3), e = ease(k), ring = opt.still ? 1 : born < 0 ? 0 : ease(Math.min(1, Math.max(0, (t - born - .5) / 1.2)));
    let ly = 0, la = 0; if (opt.still) la = 0; else if (k < 1) { ly = e; la = Math.min(1, k * 8) * Math.min(1, (1 - k) * 6) * 1.2; } else { const c = ((t - born - 1.3) / 6) % 1, m = c < .5 ? 2 * c * c : 1 - 2 * (1 - c) * (1 - c); ly = .02 + .96 * m; la = .7 * Math.min(1, c / .12, (1 - c) / .12); }
    U.rot.value.set(t * 6.2831853 / 70, -t * 6.2831853 / 110); U.show.value = ring; U.line.value.set(W * .1 * dpr, W * .9 * dpr, (1 - ly) * H * dpr, la);
    r.setScissorTest(false); r.clear(); if (k < 1) { r.setScissorTest(true); r.setScissor(0, H * (1 - e), W, Math.max(1, H * e)); }
    if (k > 0) r.render(scene, cam); r.setScissorTest(false); r.render(over, cam); cv.classList.add("live");
  };
  const loop = now => { raf = requestAnimationFrame(loop); const dt = last ? Math.min(.1, Math.max(.001, (now - last) / 1000)) : .016; last = now; frame(dt); draw(); };
  const again = () => { if (!raf) draw(); }; addEventListener("resize", again);
  const api = { wake() { if (raf || opt.still) return; last = 0; raf = requestAnimationFrame(loop); }, reveal() { if (born < 0) born = t; }, sleep() { cancelAnimationFrame(raf); raf = 0; }, free() { api.sleep(); removeEventListener("resize", again); removeEventListener("pointermove", onMove); release(r); } };
  await ready(r, scene, cam); await ready(r, over, cam); /* the phone gets its programs built before the first frame is asked for, so scrolling past doesn't catch */
  /* with motion turned off it holds one frame: listening, eyes open */
  if (opt.still) { for (let i = 0; i < 60; i++) frame(.016); nextBlink = 1e9; draw(); } else frame(.016);
  return api;
};
