/* Kore AI: a brain made of light that listens, thinks and answers, then becomes the Mac and the iPhone it lives on.
   Every point knows where it sits in each shape; the shader slides them all across together */
import * as T from "./lib/three.js";
import { clamp, mix, sm, near, seeded, run, pace } from "./stage.js";
import { ready, release } from "./live.js";

const S = Math.sin, C = Math.cos, V = `
attribute vec3 b1,b2,b3,n0;attribute vec4 q;uniform float t,m1,m2,m3,px,gain,hear,think,talk,show;varying vec4 c;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ease(float m){float u=clamp(m*1.5-q.x*.5,0.,1.);return u*u*(3.-2.*u);}
void main(){
  float e1=ease(m1),e2=ease(m2),e3=ease(m3),brain=1.-max(e1,max(e2,e3));
  vec3 p=position;
  float ear=length(p-vec3(1.1,-.1,.1)),wave=sin(ear*9.-t*7.)*exp(-ear*.8);p+=n0*wave*.045*hear*brain;
  float mouth=length(p-vec3(0.,-.45,1.3));float out_=sin(mouth*8.-t*8.)*exp(-mouth*.7);p+=n0*out_*.06*talk*brain;
  p+=n0*.008*sin(t*1.6+q.y*6.);
  p=mix(p,b1,e1);p=mix(p,b2,e2);p=mix(p,b3,e3);
  float mid=(e1*(1.-e1)+e2*(1.-e2)+e3*(1.-e3))*4.;p+=(vec3(n(position*2.+t*.2),n(position*2.+9.),n(position*2.+21.))-.5)*mid*.9;
  p.x+=show;
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  // lit like a solid thing: the side facing you catches a key light from up and to the left, the far side is only a ghost, and the edge glows
  vec3 N=normalize(normalMatrix*n0);float face=dot(N,normalize(-v.xyz)),here=smoothstep(-.08,.22,face),dif=max(0.,dot(N,normalize(vec3(-.42,.62,.66))));
  float lit=mix(1.,(clamp(face,0.,1.)*(.2+1.15*dif*dif)+(1.-here)*.03)*q.z,brain),rim=pow(1.-clamp(face,0.,1.),3.)*smoothstep(-.3,.02,face)*(.3+.7*q.z)*brain;
  // thought: bright fronts that wander through the folds, and whole regions that light up while it works
  float w1=n(position*1.5+vec3(0.,t*.55,-t*.35)),front=smoothstep(.06,0.,abs(w1-.5))*(.25+.75*think);
  float area=smoothstep(.54,.72,n(position*.95+vec3(t*.21,-t*.17,t*.13)))*think,spark_=step(.99,fract(q.w+t*.23))*(1.+1.4*think);
  vec3 blue=mix(vec3(.10,.06,.92),vec3(.30,.36,1.),q.z),violet=vec3(.46,.10,1.);
  vec3 k=blue*(.8*lit+.16*rim)+vec3(.55,.64,1.)*pow(dif,7.)*here*q.z*.3*brain+mix(vec3(.20,.24,1.),violet*1.15,think)*front*lit*1.4+vec3(.78,.36,1.)*area*lit*1.25+mix(vec3(.62,.72,1.),vec3(.70,.50,1.),think)*spark_*lit*.6;
  k+=vec3(.24,.40,1.)*max(0.,wave)*hear*brain*1.6+vec3(.36,.40,1.)*max(0.,out_)*talk*brain*1.6;
  float flat_=max(e1,max(e2,e3));k=mix(k,mix(vec3(.16,.08,1.),vec3(.32,.36,1.),q.y)*.75,flat_*.92);k+=violet*flat_*step(.95,q.w)*.8;k*=gain*(1.-.62*flat_);
  c=vec4(k,1.);gl_PointSize=px*(.55+.9*q.y)*(1.-.3*flat_)*(1.+.55*spark_+.5*front*brain+.3*area)/-v.z;
}`, F = `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb*(1.-smoothstep(.12,.5,d)),1.);
#include <colorspace_fragment>
}`;
/* The surface of a brain: two halves with a cleft between them, wrinkled into folds, the cerebellum tucked under the back, and the stem.
   The folds are the contour lines of a slow, bent noise, so they wander the way real ones do and keep about the same width */
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = u => u * u * (3 - 2 * u), a = f(x - i), b = f(y - j), c = f(z - k), L = (p, q, u) => p + (q - p) * u; return L(L(L(hash(i, j, k), hash(i + 1, j, k), a), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c); };
const fold = (x, y, z) => { const w = noise(x * 2.2 + 5, y * 2.2, z * 2.2 + 2), v = noise(x * 1.25 + w * .9, y * 1.25 - w * .7, z * 1.25 + w * .8) * 4.6 + noise(x * 3.3, y * 3.3 + 9, z * 3.3) * 1.1; return sm(0, .5, 1 - Math.abs(v - Math.floor(v) - .5) * 2); }; // 0 down in a groove, 1 along the top of a ridge
/* where the surface is, looking out from the middle along (dx, dy, dz) on side s. Fills out and returns how high on a fold that spot is */
const skin = (dx, dy, dz, s, out) => {
  dx = Math.abs(dx); const f = fold(dx * 1.2 + s * 3.1, dy * 1.2, dz * 1.3), lobe = sm(.1, -.5, dy) * sm(.25, .8, dx) * Math.exp(-(((dz - .15) / .5) ** 2)); // the lobe that hangs low at each side
  const e = (1 + .16 * lobe) * (1 - .075 * (1 - f)), x = dx * .8 * (1 - .13 * dz) * e;
  out[0] = s * (x + .035); out[1] = dy * (dy > 0 ? .86 : .6) * e - .09 * Math.exp(-((x / .13) ** 2)) * sm(-.2, .3, dy) + .05 * (1 - dz * dz) - .06 * sm(.5, 1, dz) + .12; out[2] = dz * 1.2 * e; return f;
};

export const start = async (cv, opt) => {
  const phone = innerWidth <= 760, N = phone ? 30000 : 64000, R = seeded(77);
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: "high-performance" }), scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 60);
  const A = { position: [], n0: [], b1: [], b2: [], b3: [], q: [] }, P0 = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  for (let i = 0; i < N; i++) {
    if (i % 5000 === 4999) await new Promise(r => setTimeout(r)); // built a slice at a time, so the page never stalls while it's made
    let p, nn, z = 1; const part = R();
    if (part < .8) {
      let d, f, side; do { const a = R() * 6.283, u = R() * 2 - 1, k = Math.sqrt(1 - u * u); d = [Math.abs(k * C(a)), u, k * S(a)]; side = R() < .5 ? -1 : 1; f = skin(d[0], d[1], d[2], side, P0); } while (R() > .16 + .84 * f); // most of the points sit up on the ridges, so the grooves stay dark
      /* which way the surface faces there, from two spots right beside it, so the light can shape every fold */
      const up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], t1 = unit(cross(d, up)), t2 = cross(d, t1), h = .035;
      skin(d[0] + t1[0] * h, d[1] + t1[1] * h, d[2] + t1[2] * h, side, P1); skin(d[0] + t2[0] * h, d[1] + t2[1] * h, d[2] + t2[2] * h, side, P2);
      nn = unit(cross([P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], [P2[0] - P0[0], P2[1] - P0[1], P2[2] - P0[2]])); if (nn[0] * side * d[0] + nn[1] * d[1] + nn[2] * d[2] < 0) nn = nn.map(v => -v);
      p = [P0[0], P0[1], P0[2]]; z = (.1 + .9 * f) * (.25 + .75 * sm(-.8, -.25, d[1])); // the flat underside stays dim
    } else if (part < .94) { let a, u, k, leaf; do { a = R() * 6.283; u = R() * 2 - 1; k = Math.sqrt(1 - u * u); leaf = Math.abs(S(u * 15 + 1.1 * S(a * 2))); } while (R() > .2 + .8 * leaf); // the cerebellum's fine leaves
      const x = k * C(a); p = [x * .54 * (1 - .13 * Math.exp(-((x / .22) ** 2))), -.5 + u * .25, -.72 + k * S(a) * .36]; nn = [x, u, k * S(a)]; z = .12 + .78 * leaf * leaf; }
    else { const a = R() * 6.283, h = R() ** 1.4; p = [C(a) * (.15 - .05 * h), -.52 - h * .4, -.36 - h * .1 + S(a) * (.14 - .04 * h)]; nn = [C(a), 0, S(a)]; z = .55 * (1 - h) ** 1.6; } // the stem, fading out as it goes down
    A.position.push(...p); A.n0.push(...nn); A.q.push(R(), R(), z, R());
    /* memory: pages of notes standing in the air */
    { const pg = i % 9, cx = (pg % 3 - 1) * 1.02, cy = (1 - Math.floor(pg / 3)) * .74, edge = R() < .3; let x, y; if (edge) { const w = R() * 4; x = w < 1 ? -.42 + .84 * w : w < 2 ? .42 : w < 3 ? .42 - .84 * (w - 2) : -.42; y = w < 1 ? .29 : w < 2 ? .29 - .58 * (w - 1) : w < 3 ? -.29 : -.29 + .58 * (w - 3); } else { const ln = Math.floor(R() * 5); y = .18 - ln * .095; x = -.33 + R() * [.36, .64, .58, .66, .4][(ln + pg) % 5]; } A.b1.push(cx + x, cy + y, -.12 + .28 * S(pg * 2.1)); }
    /* a Mac */
    { const w = R(); let x, y, zz; if (w < .30) { const u = R() * 4; x = (u < 1 ? -1 + 2 * u : u < 2 ? 1 : u < 3 ? 1 - 2 * (u - 2) : -1) * 1.22; y = (u < 1 ? 1 : u < 2 ? 1 - 2 * (u - 1) : u < 3 ? -1 : -1 + 2 * (u - 3)) * .76 + .32; zz = -.35 + (R() - .5) * .02; } else if (w < .62) { const ln = Math.floor(R() * 7); y = .84 - ln * .16; const me = ln % 3 === 1; x = me ? .25 + R() * .75 : -1.0 + R() * [1.2, 0, 1.5, .9, 0, 1.3, .7][ln]; y += (R() - .5) * .035; zz = -.35; } else { const u = R(), v = R(); x = (u * 2 - 1) * (1.22 + .10 * v); zz = -.35 + v * .92; y = -.46 - .02 * v; if (R() < .66) { x = Math.round(x * 9) / 9 * .86 + (R() - .5) * .055; zz = -.24 + Math.round(v * 5) / 5 * .42 + (R() - .5) * .05; y = -.45; } } A.b2.push(x, y, zz); }
    /* an iPhone */
    { const w = R(); let x, y; if (w < .42) { const hw = .54, hh = 1.14, rr = .17, a = 2 * (hw - rr), c = 2 * (hh - rr), arc = Math.PI * rr / 2, L = 2 * a + 2 * c + 4 * arc; let u = R() * L; const side = u < L / 2 ? 1 : -1; u %= L / 2; /* a rounded rectangle, walked at an even pace */ if (u < a) { x = -hw + rr + u; y = hh; } else if ((u -= a) < arc) { const k = Math.PI / 2 * (1 - u / arc); x = hw - rr + rr * C(k); y = hh - rr + rr * S(k); } else if ((u -= arc) < c) { x = hw; y = hh - rr - u; } else { u -= c; const k = -Math.PI / 2 * u / arc; x = hw - rr + rr * C(k); y = -hh + rr + rr * S(k); } x *= side; y *= side; } else { const ln = Math.floor(R() * 11), me = ln % 4 === 2; y = .86 - ln * .155 + (R() - .5) * .05; x = me ? .02 + R() * .42 : -.44 + R() * [.6, .72, 0, .5, .66, .7, 0, .4, .7, .55, 0][ln]; } A.b3.push(x, y, (R() - .5) * .03 + (w < .42 ? (R() - .5) * .10 : 0)); }
  }
  const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A[k]), k === "q" ? 4 : 3));
  const U = {}; for (const k of ["t", "m1", "m2", "m3", "px", "gain", "hear", "think", "talk", "show"]) U[k] = { value: 0 };
  const pts = new T.Points(g, new T.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: F, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  let W = 0, H = 0, q = 1; const at = [0, 0], to = [0, 0];
  const onMove = e => { if (e.pointerType !== "touch") { to[0] = e.clientX / innerWidth - .5; to[1] = e.clientY / innerHeight - .5; } }; addEventListener("pointermove", onMove, { passive: true });
  const tune = pace(v => { q = v; W = 0; }, .55);
  const api = run(cv, (b, t, dt, quiet, gap) => {
    if (quiet) return; if (cv.clientWidth !== W || cv.clientHeight !== H) { W = cv.clientWidth; H = cv.clientHeight; r.setPixelRatio(opt.ratio || Math.min(devicePixelRatio, 2) * q); r.setSize(W, H, false); }
    const tall = W / H < .85; at[0] += (to[0] - at[0]) * .06; at[1] += (to[1] - at[1]) * .06;
    U.t.value = t; U.hear.value = near(b, 1); U.think.value = near(b, 2, .35, .4); U.talk.value = near(b, 3) * (.65 + .35 * S(t * 3.1) * S(t * 1.7)); U.m1.value = sm(3.45, 3.95, b) * (1 - sm(4.5, 5.0, b)); U.m2.value = sm(4.5, 5.0, b) * (1 - sm(5.5, 6.0, b)); U.m3.value = sm(5.5, 6.0, b);
    const flat = Math.max(U.m1.value, U.m2.value, U.m3.value); pts.rotation.set(mix(.18, .06, flat) + at[1] * .3, mix(t * .16 + b * .9 + .6, .30 * S(t * .35) - .2, sm(.2, .9, flat)) + at[0] * .7, 0);
    if (flat > .01) { const full = Math.PI * 2, y0 = t * .16 + b * .9 + .6, home = Math.round(y0 / full) * full; pts.rotation.y = mix(y0, home + .30 * S(t * .35) - .16, sm(0, .8, flat)) + at[0] * .5; }
    cam.fov = tall ? 44 : 34; cam.aspect = W / H; cam.position.set(0, 0, tall ? mix(6.9, 7.6, sm(4.5, 5, b) * (1 - sm(5.5, 6, b)) + .55 * U.m1.value) : mix(6.25, 5.2, flat)); cam.setViewOffset(W, H, 0, H * (tall ? .15 : mix(.205, .13, flat)), W, H); cam.updateProjectionMatrix();   // the brain sits in the middle, the words under it
    U.gain.value = tall ? .6 : .35; U.px.value = H * (opt.ratio || Math.min(devicePixelRatio, 2) * q) * (tall ? .019 : .024);
    r.render(scene, cam); cv.classList.add("live");
    if (tune(gap) === "dead") opt.fail?.();
  }, opt, true);
  api.free = () => { api.stop(); removeEventListener("pointermove", onMove); release(r); };
  await ready(r, scene, cam); api.wake(); return api;
};
