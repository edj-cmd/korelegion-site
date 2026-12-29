/* Shared 3D parts: lighting, glows, loading the models and dressing the drone. And Kore Dynasty's rings, which you can spin.
   Drawn with Three.js (lib/three.js, MIT). The drone was modelled in Blender (render/export.py) */
import * as T from "./lib/three.js";
import { pace } from "./stage.js";

export const rad = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (a, b, u) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new T.Vector3(x, z, -y); // Blender's axes to the browser's

/* A phone that has never drawn a scene needs a second or more to build its graphics programs, and asking for the first frame
   would stop the whole page until it had. So they are asked for ahead of time and waited on while the page carries on.
   It gives up after a few seconds, or if the phone takes the canvas back, and the first frame builds them the old way */
const built = async (r, scene, cam, late) => {
  let left; try { left = [...r.compile(scene, cam)]; } catch { return false; }
  for (;;) {
    try { left = left.filter(m => { const p = r.properties.get(m).currentProgram; return p && !p.isReady(); }); } catch { return false; }
    if (!left.length) return true; if (late()) return false;
    await new Promise(f => setTimeout(f, 16));
  }
};
const beat = () => new Promise(f => { let did = false; const go = () => { if (!did) { did = true; f(); } }; requestAnimationFrame(go); setTimeout(go, 120); });
/* The first time a program is used costs the phone a moment as well. So before a scene is shown, one of every kind of thing in it
   is drawn where nobody can see (its canvas is still clear), a few per frame, and the frame that is seen first has nothing left to wait for */
export const ready = async (r, scene, cam, ms = 8000) => {
  const gl = r.getContext(), t0 = performance.now(), late = () => performance.now() - t0 > ms || gl.isContextLost();
  if (!await built(r, scene, cam, late)) return;
  const was = new Map(), kinds = new Set(), todo = [], draws = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  const lit = o => { for (; o; o = o.parent) if (!was.get(o)[0]) return false; return true; };
  scene.traverse(o => { was.set(o, [o.visible, o.frustumCulled]); });
  for (const o of was.keys()) {
    if (!draws(o) || !o.material) continue;
    const g = o.geometry, k = [].concat(o.material).map(m => (r.properties.get(m).currentProgram?.id ?? m.uuid) + ":" + m.blending + m.transparent) + "|" + (g ? Object.keys(g.attributes).sort().map(n => n + g.attributes[n].itemSize) : "") + "|" + !!o.isInstancedMesh + !!o.isSkinnedMesh + !!o.isPoints; /* things that share a program, a blend and a shape of data share the work */
    if (!kinds.has(k)) { kinds.add(k); todo.push(o); }
  }
  const on = new Map(); for (const o of was.keys()) on.set(o, o.isLight ? lit(o) : !draws(o));
  try {
    for (const [o, v] of on) o.visible = v;
    let t = performance.now();
    for (const o of todo) {
      if (late()) break;
      o.visible = true; o.frustumCulled = false; r.render(scene, cam); o.visible = false; gl.getError(); /* asking a question makes the phone finish the drawing now, so the time it took can be counted */
      if (performance.now() - t > 7) { await beat(); t = performance.now(); }
    }
  } catch {} finally { for (const [o, [v, c]] of was) { o.visible = v; o.frustumCulled = c; } }
};

/* A photo studio: big soft lights in a dark room, turned into reflections.
   Making the reflections takes four graphics programs of its own, so those are built the same way first (the names with an
   underscore are the library's own parts, lib/three.js r182; if they ever change this step is skipped and nothing else is) */
export const studio = async (r, panels, room = .012) => {
  const s = new T.Scene(); s.background = new T.Color(room, room * 1.1, room * 1.5);
  for (const [x, y, z, w, h, c, k] of panels) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(k), side: T.DoubleSide }));
    m.position.copy(V(x, y, z)); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new T.PMREMGenerator(r);
  try {
    g._setSize(256); const was = r.getRenderTarget(), rt = g._allocateTargets(), cam = new T.PerspectiveCamera(), [a, b] = g._lodMeshes;
    g._backgroundBox ??= new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ name: "PMREM.Background", side: 1 /* seen from inside */, depthWrite: false, depthTest: false }));
    a.material = g._ggxMaterial; b.material = g._blurMaterial;
    const t0 = performance.now(), late = () => performance.now() - t0 > 8000 || r.getContext().isContextLost();
    r.setRenderTarget(rt); const all = [s, g._backgroundBox, a, b].map(o => built(r, o, cam, late)); r.setRenderTarget(was); rt.dispose();
    await Promise.all(all);
  } catch {}
  const t = g.fromScene(s, .025).texture; g.dispose(); return t;
};
/* A soft white shape for the graphics card: how see-through each point is, given how far it is from the middle (0 to 1) and its angle.
   It is written number by number. A browser that paints a see-through gradient may sprinkle fine noise into it to hide banding,
   and iPhone Safari then hands the card a few hundred wrongly coloured dots, which turn into confetti when a glow fills the screen */
export const soft = (n, see) => {
  const c = document.createElement("canvas"); c.width = c.height = n; const d = new ImageData(n, n), p = d.data;
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1; p[o] = p[o + 1] = p[o + 2] = 255; p[o + 3] = Math.round(255 * clamp(see(Math.hypot(x, y), Math.atan2(y, x)))); }
  c.getContext("2d").putImageData(d, 0, 0); return new T.CanvasTexture(c);
};
/* see-through by distance: pairs of [how far out, how solid], straight lines between them */
export const fade = (...s) => u => { if (u >= s[s.length - 1][0]) return s[s.length - 1][1]; let i = 1; while (u > s[i][0]) i++; const [a, va] = s[i - 1], [b, vb] = s[i]; return mix(va, vb, clamp((u - a) / (b - a || 1))); };
const glowTex = (() => { let t; return () => t ??= soft(128, fade([0, 1], [.25, .4], [1, 0])); })();
export const glow = (color, w, h = w) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.scale.set(w, h, 1); return s; };

/* Each model is its own small text file (a glb in base64), so a page only downloads what it shows:
   the home page needs the drone and nothing else. The bytes are kept, so the next scene that wants one doesn't wait */
const bank = {};
export const fetchModel = name => bank[name] ??= fetch(`lib/${name}.json`).then(r => { if (!r.ok) throw Error("model " + name); return r.json(); }).then(j => { const s = atob(j.glb), n = s.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i); return u.buffer; });
export const model = async name => (await new T.GLTFLoader().parseAsync((await fetchModel(name)).slice(0), "")).scene;
/* The drone and its pack with their real materials on, and handles for everything that moves */
export const dress = async ({ pack = false } = {}) => {
  const [g, pk] = await Promise.all([model("drone"), pack ? model("pack") : null]); if (pk) g.add(...[...pk.children]);
  const N = n => g.getObjectByName(n), body = N("drone"), hinge = [0, 1, 2, 3].map(i => N("hinge" + i)), prop = [0, 1, 2, 3].map(i => N("prop" + i)), door = [N("door0"), N("door1")];
  const led = new T.MeshStandardMaterial({ color: 0, emissive: new T.Color(.10, .34, 1), emissiveIntensity: 5, roughness: .4, side: T.DoubleSide }), lamp = new T.MeshStandardMaterial({ color: 0x222222, emissive: new T.Color(1, .97, .92), emissiveIntensity: 0 });
  const grain = m => { m.onBeforeCompile = s => { // woven cloth, without a texture to download
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOp=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vOp;float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{vec3 q=vOp*QS;float e=.6,b=n3(q);float fade=1.-smoothstep(.4,1.4,length(fwidth(q)));vec3 d=vec3(n3(q+vec3(e,0,0))-b,n3(q+vec3(0,e,0))-b,n3(q+vec3(0,0,e))-b);normal=normalize(normal-(viewMatrix*vec4(d,0.)).xyz*.55*fade);}".replace("QS", (90 / qs).toFixed(6)));
  }; };
  const lit = { ceramic: { color: [.70, .71, .725], roughness: .32, clearcoat: .7, clearcoatRoughness: .08 }, graphite: { color: [.020, .022, .026], roughness: .42, metalness: .5, clearcoat: .2 }, rubber: { color: [.012, .012, .014], roughness: .7 }, glass: { color: [.002, .002, .003], roughness: .05, clearcoat: 1, clearcoatRoughness: .03 }, metal: { color: [.55, .56, .58], roughness: .22, metalness: 1 }, fabric: { color: [.028, .030, .034], roughness: .66 }, inner: { color: [.05, .055, .065], roughness: .8 } };
  let qs = 1; const mats = {}; const blades = [];
  g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    const n = o.material.name, inProp = /^m_prop/.test(o.parent?.name) || /^m_prop/.test(o.name) || /^prop/.test(o.parent?.name);
    if (n === "led") { o.material = led; o.castShadow = false; return; } if (n === "lamp") { o.material = lamp; o.castShadow = false; return; }
    if (n === "fabric") { o.geometry.computeBoundingSphere(); const w = o.matrixWorld; let p = o, k = 1; while (p) { k *= p.scale.x; p = p.parent; } qs = 1 / k; }
    const key = n + (inProp ? "b" : ""), d = lit[n];
    if (!mats[key]) { const m = mats[key] = new T.MeshPhysicalMaterial({ ...d, color: new T.Color(...d.color), vertexColors: true, side: n === "fabric" || n === "inner" ? T.DoubleSide : 0 }); if (n === "fabric") grain(m); if (inProp) { m.transparent = true; blades.push(m); } }
    o.material = mats[key];
  });
  /* spinning blades blur into a disc */
  const blur = soft(256, (d, a) => mix(.69, .067, 1 - Math.abs((a / Math.PI * 3 + 6) % 2 - 1)) * clamp((127 / 128 - d) * 128 + .5) * clamp((d - 20 / 128) * 128 + .5)); /* three bright sweeps and three faint ones, in a ring */
  const discM = new T.MeshBasicMaterial({ map: blur, transparent: true, opacity: 0, depthWrite: false, color: 0x39445c, side: T.DoubleSide });
  prop.map(p => { const m = new T.Mesh(new T.CircleGeometry(.405, 48), discM); m.rotation.x = -Math.PI / 2; m.position.y = .015; p.add(m); return m; });
  const eye = glow(new T.Color(.16, .40, 1), .95); eye.position.copy(V(0, -1.09, 0)); body.add(eye);
  return { g, body, hinge, prop, door, led, lamp, eye, spinning(sp) { for (const m of blades) m.opacity = mix(1, .34, sm(.4, 1, sp)); discM.opacity = .5 * sm(.3, 1, sp); } };
};

/* ---------- Dynasty's rings: everything swings, the core stays level ---------- */
const gyro = async r => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26.8, 1, .1, 60), root = new T.Group(); root.rotation.x = -Math.PI / 2; scene.add(root); // from here in, Blender's axes
  scene.environment = await studio(r, [[3.4, -3.2, 4.4, 2.6, 2.6, [1, .92, .82], 26], [-4.2, 2.4, 2.2, 3, .8, [1, .66, .4], 70], [4.2, 3, -1.4, 2.8, .8, [.58, .72, 1], 34], [-2.6, -4.6, 1, 3.4, .5, [1, .95, .9], 20], [0, .5, 5, 3, 3, [1, .9, .8], 6]], .008);
  const blk = new T.MeshPhysicalMaterial({ color: new T.Color(.018, .017, .018), roughness: .33, metalness: .85, clearcoat: .3, clearcoatRoughness: .1, side: T.DoubleSide }), stl = new T.MeshStandardMaterial({ color: new T.Color(.62, .57, .50), roughness: .26, metalness: 1, side: T.DoubleSide }), ivory = new T.MeshStandardMaterial({ color: new T.Color(.86, .80, .70), roughness: .5, emissive: new T.Color(.86, .72, .5), emissiveIntensity: .10 }), hot = new T.MeshBasicMaterial({ color: new T.Color(6, 3.1, 1.15) });
  const lathe = (pts, m, par, seg) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg); g.rotateX(Math.PI / 2); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const strip = (a, b, m, par, seg) => lathe([a, b], m, par, seg);
  const ring = (R, w, h, par, n, major) => {
    const e = new T.Group(); par.add(e); const b = .018, S = 180;
    const P = [[R - w, -h + b], [R - w + b, -h], [R + w - b, -h], [R + w, -h + b], [R + w, -h * .42], [R + w - .022, -h * .36], [R + w - .022, h * .36], [R + w, h * .42], [R + w, h - b], [R + w - b, h], [R - w + b, h], [R - w, h - b]], bright = [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0];
    P.forEach((p, i) => strip(p, P[(i + 1) % 12], bright[i] ? stl : blk, e, S));
    const M = new T.InstancedMesh(new T.PlaneGeometry(1, 1), ivory, n * 2), o = new T.Object3D();
    for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = i / n * 2 * Math.PI, big = i % major === 0, L = w * (big ? 1.15 : .55), r0 = R + w - .05 - L / 2; o.position.set(Math.cos(a) * r0, Math.sin(a) * r0, s * (h + .002)); o.rotation.set(s > 0 ? 0 : Math.PI, 0, s > 0 ? a : -a); o.scale.set(L, big ? .016 : .010, 1); o.updateMatrix(); M.setMatrixAt(i * 2 + (s > 0 ? 0 : 1), o.matrix); }
    e.add(M); return e;
  };
  const pins = (par, R, L, ax) => { for (const s of [1, -1]) for (const [rr, l, d, m] of [[.052, L, R, stl], [.095, L * .42, R - L * .12, blk]]) { const o = new T.Mesh(new T.CylinderGeometry(rr, rr, l, 32), m); if (ax === "x") { o.rotation.z = Math.PI / 2; o.position.x = s * d; } else o.position.y = s * d; o.castShadow = true; par.add(o); } };
  const tilt = new T.Group(); root.add(tilt);
  const A = ring(1.72, .115, .10, tilt, 180, 15), B = ring(1.36, .10, .088, A, 144, 12), C = ring(1.03, .088, .078, B, 120, 10); pins(A, 1.54, .20, "x"); pins(B, 1.195, .18, "y"); pins(C, .86, .22, "x");
  const core = new T.Group(); root.add(core); const gap = .03;
  for (const s of [1, -1]) {
    const pr = [[.0001, .66 * s]]; for (let i = 0; i < 33; i++) { const a = (3 + i * 2.55) * rad; pr.push([.66 * Math.sin(a), s * .66 * Math.cos(a)]); } pr.push([.64, s * gap], [.0001, s * gap]); lathe(pr, blk, core, 128);
    for (const z of [.20, .36, .49]) { const R = Math.sqrt(.66 ** 2 - z * z); lathe([[R + .003, s * (z - .004)], [R + .0045, s * z], [R, s * (z + .005)]], stl, core, 128); }
    const cap = new T.Mesh(new T.CylinderGeometry(.13, .13, .03, 48), stl); cap.rotation.x = Math.PI / 2; cap.position.z = s * .655; core.add(cap);
  }
  lathe([[.625, -gap + .004], [.633, 0], [.625, gap - .004]], hot, core, 128);
  const halo = glow(new T.Color(1, .42, .12), 2.5, .55); halo.material.opacity = .38; root.add(halo);
  const key = new T.DirectionalLight(new T.Color(1, .93, .84), 2.2); key.position.set(3.4, 4.4, 3.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 2, far: 11 }); key.shadow.normalBias = .015; key.shadow.radius = 4; scene.add(key);
  const rim = new T.DirectionalLight(new T.Color(1, .7, .45), 1.4); rim.position.set(-4.2, 2.2, -2.4); scene.add(rim);
  let t = 0, view = 0; const v = [0, 0, 0], ex = [0, 0, 0], turn = { y: 0, p: 0, vy: 0, vp: 0, idle: 9, fling(dx, dy) { v[0] += dy * 2.2; v[1] += dx * 3 + dy * 2; v[2] += dx * 4.4; } };
  await ready(r, scene, cam);
  return {
    scene, cam, turn, length: 8, get time() { return t; }, set time(x) { t = x; },
    step(dt, aim) {
      t += dt; const w = t / 8 * 2 * Math.PI, S = Math.sin; for (let i = 0; i < 3; i++) { ex[i] += v[i] * dt; v[i] *= Math.exp(-dt * .55); v[i] = clamp(v[i], -7, 7); }
      const set = (o, x, y, z) => { o.rotation.order = "ZYX"; o.rotation.set(x, y, z); };
      set(A, 18 * rad * S(w) + 62 * rad + ex[0], 14 * rad * S(w + 1.1), 20 * rad * S(w)); set(B, 52 * rad * S(w + .6) + 12 * rad * S(2 * w) + ex[1], 0, 0); set(C, 0, w + 22 * rad * S(w) + ex[2], 0);
      view += (aim[0] - view) * Math.min(1, dt * 3); const a = view * .35, d = 9.3; cam.position.set(Math.sin(a) * d, 1.5 - aim[1] * .5, Math.cos(a) * d); cam.lookAt(0, 0, 0);
      halo.material.opacity = .34 + .05 * S(t * 2.1);
    }
  };
};

/* ---------- one canvas that moves to whichever page is open ---------- */
const make = { gyro }, made = {};
let r, cv, host = null, cur = null, raf = 0, last = 0, q = 1, tune;
const boot = () => {
  if (r) return; r = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" }); q = 1; tune = pace(v => { q = v; size(); });
  r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; cv = r.domElement; cv.className = "live3d"; cv.setAttribute("aria-hidden", "true");
  let px, py; const aim = cv.aim = [0, 0];
  cv.addEventListener("pointerdown", e => { px = e.clientX; py = e.clientY; const u = cur?.turn; if (!u) return; u.held = true; u.idle = 0; cv.setPointerCapture(e.pointerId); host.classList.add("touched"); });
  cv.addEventListener("pointermove", e => { const b = cv.getBoundingClientRect(), u = cur?.turn; if (!u) return; if (u.held) { const dx = (e.clientX - px) / b.width, dy = (e.clientY - py) / b.height; px = e.clientX; py = e.clientY; u.idle = 0; if (u.fling) u.fling(dx, dy); else { u.y -= dx * 3.6; u.p += dy * 1.6; u.vy = -dx * 3.6; u.vp = dy * 1.6; } } });
  for (const k of ["pointerup", "pointercancel"]) cv.addEventListener(k, () => { if (cur) cur.turn.held = false; });
};
addEventListener("pointermove", e => { if (!r || !host || e.pointerType === "touch") return; const b = cv.getBoundingClientRect(), aim = cv.aim; aim[0] = clamp((e.clientX - b.left - b.width / 2) / innerWidth * 1.6, -1, 1); aim[1] = clamp((e.clientY - b.top - b.height / 2) / innerHeight * 1.4, -1, 1); });
const size = () => { const w = host.clientWidth; r.setPixelRatio(Math.min(devicePixelRatio, 2) * q); r.setSize(w, w, false); };
const loop = now => {
  raf = 0; if (!cur || !host?.isConnected || !host.clientWidth) return; raf = requestAnimationFrame(loop);
  const b = host.getBoundingClientRect(); if (b.bottom < -80 || b.top > innerHeight + 80) { last = 0; return; }
  if (cv.width !== Math.floor(host.clientWidth * r.getPixelRatio())) size();
  const dt = last ? Math.min(.05, (now - last) / 1000) : .016, real = last ? now - last : 0; last = now;
  const u = cur.turn; u.idle += dt; if (!u.held && !u.fling) { u.y += u.vy; u.p += u.vp; u.vy *= Math.exp(-dt * 4); u.vp *= Math.exp(-dt * 4); if (u.idle > 3.5) { u.y = Math.atan2(Math.sin(u.y), Math.cos(u.y)) * Math.exp(-dt * 1.4); u.p *= Math.exp(-dt * 1.4); } }
  cur.step(dt, cv.aim); [r.toneMapping, r.toneMappingExposure] = cur.scene.tone ?? [T.AgXToneMapping, 1.25]; r.render(cur.scene, cur.cam);
  host.classList.add("is3d");
  if (tune(real) === "dead") return fail();
};
let fail = () => {};
/* can this browser draw 3D at all? Asked once, and the test canvas is handed straight back */
let able;
export const can = () => { if (able === undefined) try { const g = document.createElement("canvas").getContext("webgl2"); able = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { able = false; } return able; };
/* hand a scene's graphics memory back to the phone when its page is put away */
export const release = r => { try { r.dispose(); r.forceContextLoss(); } catch {} };
export const drop = () => { if (!r) return; cancelAnimationFrame(raf); raf = 0; cur = null; host?.classList.remove("is3d"); cv.remove(); release(r); r = null; host = null; for (const k in made) delete made[k]; };
export const show = async (box, name, onfail) => {
  boot(); host = box; fail = () => { cur = null; cv.remove(); box.classList.remove("is3d"); onfail?.(); };
  const mine = r; let got; /* getting ready takes a moment now. If the page was put away meanwhile (drop), this try simply ends, and the next visit starts afresh */
  try { made[name] ??= make[name](r); got = await made[name]; } catch (e) { if (r !== mine) return null; console.log(e); return fail(); }
  if (r !== mine || host !== box) return null; cur = got;
  if (cv.parentElement !== box) box.append(cv); last = 0; size(); if (!raf) raf = requestAnimationFrame(loop); return cur;
};
