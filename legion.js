/* Kore Legion: you, and nineteen agents made of light standing with you. Scrolling walks them from one job to the next:
   the team, a word passed along, a search party for someone who's gone quiet, a traffic stop, a room full of records, a line of lanterns */
import * as T from "./lib/three.js";
import { studio, ready, glow, model, release } from "./live.js";
import { clamp, mix, sm, near, seeded, run, pace } from "./stage.js";

const S = Math.sin, C = Math.cos, N = 19, V3 = (x, y, z) => new T.Vector3(x, y, z), R = seeded(41);
const CORE = [["Vera", "#e8b93c", "Chief of staff"], ["Shield", "#4f9dff", "Legal"], ["Ledger", "#22c08a", "Money"], ["Haven", "#8fd03f", "Health"], ["Rex", "#ff5f93", "Work"], ["Sal", "#a47bff", "Advisor"]];
const wedge = []; for (let row = 1, k = 0; k < N; row++) for (let c = 0; c <= row && k < N; c++, k++) wedge.push([(c - row / 2) * 1.12 + (R() - .5) * .16, row * 1.02 + (R() - .5) * .2]);
/* the six who are always there stand closest */
const front = [0, 1, 2, 3, 4, 5], AG = wedge.map((w, i) => ({ w, q: R(), s: .94 + R() * .11, col: new T.Color(CORE[i]?.[1] || "#6f9ae0"), name: CORE[i]?.[0], job: CORE[i]?.[2] }));

const HOLO = { v: `attribute vec3 tint;attribute float lit;varying vec3 vW,vN,vC;varying float vL,vY;uniform float t;
void main(){vec3 p=position;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vW=w.xyz;vY=p.y;vN=normalize(mat3(instanceMatrix)*normal);vC=tint;vL=lit;gl_Position=projectionMatrix*viewMatrix*w;}`,
f: `varying vec3 vW,vN,vC;varying float vL,vY;uniform float t,under;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float f=clamp(dot(N,V)*(under>0.?-1.:1.),0.,1.),d=length(cameraPosition-vW);
  vec3 q=vec3(vW.x,vY,vW.z)*58.;vec3 a=abs(N);vec2 p=a.z>a.x?q.xy:q.zy;vec2 fw=fwidth(p);float r=max(fw.x,fw.y);float dots=1.-smoothstep(.22,.22+r+.08,length(fract(p)-.5));dots=mix(dots,.18,smoothstep(.35,.9,r));
  float rim=pow(1.-f,2.2),band=exp(-pow((fract(vY*.45-t*.13+vC.r)-.5)*16.,2.));
  vec3 col=vC*(dots*(.22+.95*rim+.35*band)+rim*.55+.035)+vec3(1.)*rim*rim*.35;float fog=exp(-pow(d*.055,2.));
  gl_FragColor=vec4(col*vL*mix(.15,1.,fog)*(under>0.?.35*smoothstep(1.5,0.,vY):1.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` };
const FLOOR = `varying vec3 w;uniform vec4 P[20];uniform vec3 K[20];uniform float t,rec,ring,found,cop,lane;uniform vec3 eye;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){float d=length(w-eye);vec3 pool=vec3(0.),near_=vec3(0.);
  for(int i=0;i<20;i++){vec2 e=w.xz-P[i].xy;float r2=dot(e,e);vec3 k=K[i]*P[i].z;pool+=k*(.10/(1.+r2*9.)+.018/(1.+r2*1.2));near_+=k*exp(-r2*2.6);}
  vec3 col=vec3(.0035,.0055,.0115)+pool;
  // records laid out on the floor; you only see the ones somebody is standing over
  if(rec>0.){vec2 g=w.xz/vec2(1.05,.60),c=floor(g),f=fract(g);vec2 aa=fwidth(g)*.8;vec2 b=smoothstep(vec2(.04,.07)-aa,vec2(.04,.07)+aa,f)*smoothstep(vec2(.04,.07)-aa,vec2(.04,.07)+aa,1.-f);float card=b.x*b.y;
    float ln=0.;for(int j=0;j<3;j++){float y=.24+.24*float(j);ln+=smoothstep(.055+aa.y,.055-aa.y,abs(f.y-y))*step(.12,f.x)*step(f.x,.30+.5*h(c+float(j)*3.1));}
    float me=step(length(c-vec2(1.,-2.)),.1);float see=dot(near_,vec3(.5));
    col+=rec*(card*(vec3(.010,.018,.035)+near_*.10)+ln*card*(vec3(.02,.034,.06)+near_*.55));col=mix(col,vec3(.95,.70,.26)*(.55+.35*ln),me*card*found*rec);}
  // when you go quiet, they call out past the edge of the room
  float r=length(w.xz);float q=fract(r*.22-t*.22);col+=ring*vec3(.95,.70,.24)*(smoothstep(.90,1.,q)*(1.-smoothstep(.985,1.,q)))*exp(-r*.10)*.9;
  col+=cop*(mix(vec3(1.,.04,.05),vec3(.06,.16,1.),smoothstep(-.4,.4,sin(t*2.6)))*.10*exp(-pow(length(w.xz-vec2(-.6,-5.5))*.22,2.)));
  float fog=exp(-pow(d*.05,2.));gl_FragColor=vec4(col,mix(0.,.86,fog));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const key = pts => b => { let i = 0; while (i < pts.length - 2 && b > pts[i + 1][0]) i++; const [a, A] = pts[i], [z, Z] = pts[i + 1], t = clamp((b - a) / (z - a)), k = t * t * t * (t * (6 * t - 15) + 10); return A.map((n, j) => mix(n, Z[j], k)); };
const EYE = key([[0, [1.6, 1.25, -5.2]], [.35, [1.4, 1.25, -5.1]], [1, [0, 1.95, -6.2]], [1.35, [.2, 1.95, -6.1]], [2, [-2.6, 1.7, -4.2]], [2.35, [-2.5, 1.7, -4.1]], [3, [0, 5.4, -8.2]], [3.35, [.5, 5.2, -8.1]], [4, [-4.0, 1.45, -6.2]], [4.35, [-4.1, 1.4, -5.9]], [5, [2.6, 4.6, -5.6]], [5.4, [2.3, 4.3, -5.4]], [6, [0, 1.5, -6.6]], [6.4, [0, 1.5, -5.9]], [7, [0, 1.35, -6.0]], [7.6, [0, 1.6, -7.2]]]);
const AIM = key([[0, [0, 1.12, 1]], [1, [0, 1.12, 0]], [2, [0, 1.15, .8]], [3, [0, .45, .4]], [3.35, [0, .45, .4]], [4, [.2, .85, 0]], [4.35, [.2, .85, 0]], [5, [.4, .2, .2]], [5.4, [.4, .2, .2]], [6, [0, 1.15, 2]], [7, [0, 1.05, 1.4]]]);

export const start = async (cv, opt) => {
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .05, 80); const sky = studio(r, [[0, 2, 5, 6, 3, [.7, .82, 1], 3], [-4, 1, 2, 3, 2, [1, .78, .42], 5], [4, 1, 2, 3, 2, [.4, .6, 1], 8]], .02); scene.environmentIntensity = .5; scene.fog = new T.FogExp2(0x04070f, .05);
  const [agent, car] = await Promise.all([model("agent"), model("car")]); scene.environment = await sky;
  let geo; agent.updateWorldMatrix(true, true); agent.traverse(m => { if (m.isMesh) { geo = m.geometry.clone(); for (const k of ["position", "normal"]) { const a = geo.attributes[k], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } geo.setAttribute(k, new T.BufferAttribute(f, 3)); } geo.applyMatrix4(m.matrixWorld); } });
  const tint = new Float32Array(60), lit = new Float32Array(20); AG.forEach((a, i) => a.col.toArray(tint, i * 3)); tint.set([1, .90, .76], 57); geo.setAttribute("tint", new T.InstancedBufferAttribute(tint, 3)); const litA = new T.InstancedBufferAttribute(lit, 1); geo.setAttribute("lit", litA);
  const holo = u => new T.ShaderMaterial({ vertexShader: HOLO.v, fragmentShader: HOLO.f, side: T.DoubleSide, uniforms: { t: { value: 0 }, under: { value: u } } });
  const up = new T.InstancedMesh(geo, holo(0), 20), dn = new T.InstancedMesh(geo, holo(1), 20); up.frustumCulled = dn.frustumCulled = false; dn.renderOrder = -10; scene.add(up, dn);
  const sun = new T.DirectionalLight(new T.Color(1, .80, .52), 2.6), cool = new T.DirectionalLight(new T.Color(.55, .74, 1), 2.4), fill = new T.DirectionalLight(0xffffff, .5); sun.position.set(-3, 3, -2); cool.position.set(3.4, 2.6, 1.5); fill.position.set(0, 2, -5); scene.add(sun, cool, fill);
  const cop = new T.PointLight(0xffffff, 0, 14, 1.2), warm = new T.PointLight(new T.Color(1, .66, .30), 0, 7, 1.4); warm.position.set(0, 1.1, .2); scene.add(cop, warm); const g1 = glow(new T.Color(1, .08, .08), 5), g2 = glow(new T.Color(.10, .25, 1), 5); scene.add(g1, g2);
  const cg = new T.Group(); cg.add(car); scene.add(cg); const cm = { paint: [.05, .06, .08, .28, .6], carglass: [.004, .005, .008, .06, 0], tire: [.012, .012, .013, .85, 0], rim: [.35, .36, .38, .3, 1] };
  car.traverse(m => { if (!m.isMesh) return; const k = cm[m.material.name], tail = m.material.name === "tail"; m.material = k ? new T.MeshPhysicalMaterial({ color: new T.Color(k[0], k[1], k[2]), roughness: k[3], metalness: k[4], clearcoat: 1, side: T.DoubleSide }) : new T.MeshStandardMaterial({ color: 0, emissive: tail ? new T.Color(1, .05, .03) : new T.Color(.85, .93, 1), emissiveIntensity: tail ? 3 : 7, side: T.DoubleSide }); });
  const FU = { t: { value: 0 }, rec: { value: 0 }, ring: { value: 0 }, found: { value: 0 }, cop: { value: 0 }, lane: { value: 0 }, eye: { value: cam.position }, P: { value: [...Array(20)].map(() => new T.Vector4(0, 0, 0, 0)) }, K: { value: [...AG.map(a => a.col.clone()), new T.Color(1, .86, .66)] } };
  const floor = new T.Mesh(new T.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, uniforms: FU, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: FLOOR })); floor.renderOrder = -5; scene.add(floor);
  const lamps = AG.map(() => { const s = glow(new T.Color(1, .72, .34), .62); s.material.opacity = 0; scene.add(s); return s; });
  const core = glow(new T.Color(1, .74, .40), 1.7); core.position.set(0, 1.05, .2); scene.add(core);
  const word = glow(new T.Color(1, 1, 1), .5); scene.add(word);
  /* names over their heads, and the record that turns up */
  const tags = document.createElement("div"); tags.className = "tags"; tags.setAttribute("aria-hidden", "true"); tags.innerHTML = CORE.map(c => `<span style="--c:${c[1]}"><b>${c[0]}</b><i>${c[2]}</i></span>`).join("") + `<em><b>J. Rivera</b>Marlow County, booked 11:42 PM</em>`; cv.after(tags); const tag = [...tags.children];

  const o = new T.Object3D(), at = AG.map(a => [a.w[0], a.w[1], 0, 1]), v = V3(0, 0, 0), ptr = [0, 0], to = [0, 0], sx = [0, 0, 0, 0, 0, 0], ord = [0, 1, 2, 3, 4, 5], byX = (a, b) => sx[a] - sx[b]; let W = 0, H = 0, q = 1;
  const onMove = e => { if (e.pointerType !== "touch") { to[0] = e.clientX / innerWidth - .5; to[1] = e.clientY / innerHeight - .5; } }; addEventListener("pointermove", onMove, { passive: true });
  const tune = pace(v => { q = v; W = 0; });
  const api = run(cv, (b, t, dt, quiet, gap) => {
    if (cv.clientWidth !== W || cv.clientHeight !== H) { W = cv.clientWidth; H = cv.clientHeight; r.setPixelRatio(opt.ratio || Math.min(devicePixelRatio, W < 800 ? 2 : 1.75) * q); r.setSize(W, H, false); }
    const tall = W / H < .85, w6 = near(b, 1, .32, .45), chat = near(b, 2, .3, .4), ghost = near(b, 3, .34, .4), stop = near(b, 4, .32, .3), seek = near(b, 5, .36, .36), gone = near(b, 6, .4, .4), end = sm(6.5, 7, b);
    const sweep = t % 9, found = seek * sm(3.6, 4.3, sweep) * (1 - sm(8.3, 9, sweep));
    AG.forEach((a, i) => {
      let x = a.w[0], z = a.w[1], ry = Math.PI + (a.q - .5) * .3, k = 1; const go = (f, X, Z, Y, K = 1) => { const u = clamp(f * 1.4 - a.q * .4), e = u * u * (3 - 2 * u); x = mix(x, X, e); z = mix(z, Z, e); ry += Math.atan2(S(Y - ry), C(Y - ry)) * e; k = mix(k, K, e); };
      if (w6 > 0) i < 6 ? go(w6, [0, -1, 1, -2, 2, -3][i] * (tall ? .58 : .78) + (tall ? .29 : .39), i === 5 ? .1 : .05 * Math.abs(i - 2), Math.PI, 1.35) : go(w6, ((i - 6) - 6) * .62, 2.6 + (i % 2) * .8, Math.PI, .42);
      if (chat > 0) { const p = { 2: [-.95, .1, 1.9], 4: [.15, .75, -2.6], 0: [1.15, .15, -2.0] }[i]; p ? go(chat, p[0], p[1], p[2], 1.35) : go(chat, a.w[0] * 1.5, a.w[1] + 2, Math.PI, .4); }
      { const an = i / N * 6.2832 + .1; go(ghost, S(an) * 2.35, C(an) * 2.35, an + 0, 1); }
      i === 1 ? go(stop, .20, -1.55, .1, 1.5) : go(stop, (i % 2 ? 1 : -1) * (3 + a.q * 2), 4 + a.q * 3, Math.PI, .25);
      { const an = t * (.22 + .1 * a.q) + a.q * 30, R0 = 1.0 + (i % 5) * .62; const lead = i === 1 ? sm(2.6, 3.8, sweep) * (1 - sm(8.3, 9, sweep)) : 0; go(seek, mix(S(an + i) * R0 * 1.15, 1.95, lead), mix(C(an * 1.1 + i * 1.7) * R0, -.72, lead), mix(an + i + 1.57, -1.2, lead), 1); }
      { const side = i % 2 ? 1 : -1, n = Math.floor(i / 2); i === 0 ? go(gone, 0, 3.4, Math.PI, 1) : go(gone, side * (.95 + .10 * n), -1.9 + n * 1.02, -side * 1.35, .9); }
      const m = 1 - Math.exp(-dt * 5); at[i][0] += (x - at[i][0]) * m; at[i][1] += (z - at[i][1]) * m; const A = at[i][2] || ry; at[i][2] = A + Math.atan2(S(ry - A), C(ry - A)) * m; at[i][3] = k;
      const Y = .012 * S(t * 1.3 + a.q * 9); o.position.set(at[i][0], Y, at[i][1]); o.rotation.set(0, at[i][2] + Math.PI, 0); o.scale.setScalar(a.s); o.updateMatrix(); up.setMatrixAt(i, o.matrix); o.position.y = -Y; o.scale.y = -a.s; o.updateMatrix(); dn.setMatrixAt(i, o.matrix);
      lit[i] = k * (.92 + .08 * S(t * 2 + a.q * 20)) * (1 + .35 * ghost * S(t * 1.4 + i * .33)); const gd = gone * (.6 + .4 * S(t * 1.1 + a.q * 9)); const c = FU.K.value[i]; c.copy(a.col); if (gone > 0) c.lerp(o.userData.g ??= new T.Color(1, .66, .28), gone * .85); c.toArray(tint, i * 3);
      FU.P.value[i].set(at[i][0], at[i][1], lit[i] * mix(1, 1.6, seek) * (1 + gone * .8), 0);
      const fx = S(at[i][2]) * .26, fz = C(at[i][2]) * .26; lamps[i].position.set(at[i][0] + fx, 1.02 * a.s, at[i][1] + fz); lamps[i].material.opacity = gone * (.75 + .2 * S(t * 3 + a.q * 40)); lamps[i].visible = gone > .01;
    });
    /* and you, the one in white light */
    const here = clamp((1 - sm(2.55, 3.0, b)) + end), yz = mix(0, -.95, w6); o.position.set(0, .006 * S(t * 1.4), yz); o.rotation.set(0, .04 * S(t * .4), 0); const see = Math.max(here, ghost * .999) > .02 ? 1.03 : .0001; o.scale.setScalar(see); o.updateMatrix(); up.setMatrixAt(19, o.matrix); o.scale.y = -see; o.updateMatrix(); dn.setMatrixAt(19, o.matrix); lit[19] = Math.max(.10 * ghost, here * 1.9) * (b > 2.5 && b < 3.1 ? .6 + .4 * S(t * 30) : 1); FU.P.value[19].set(0, yz, here * 1.5, 0);
    up.instanceMatrix.needsUpdate = dn.instanceMatrix.needsUpdate = litA.needsUpdate = geo.attributes.tint.needsUpdate = true; if (quiet) return;
    up.material.uniforms.t.value = dn.material.uniforms.t.value = FU.t.value = t; FU.rec.value = seek; FU.ring.value = ghost; FU.found.value = found; FU.cop.value = stop;
    /* the stop */
    cg.visible = stop > .01; cg.position.set(1.25, 0, mix(4, -.2, sm(3.5, 3.9, b))); cg.rotation.y = Math.PI; const f = sm(-.4, .4, S(t * 2.6)); core.material.opacity = gone * (.8 + .15 * S(t * 1.9)); core.visible = gone > .01; cop.position.set(f * 1.6, 2.1, 4.6); cop.color.setRGB(mix(1, .1, f), .1, mix(.08, 1, f)); cop.intensity = stop * 60; g1.position.set(.2, 1.7, 6); g2.position.set(2.2, 1.7, 6); g1.material.opacity = stop * (1 - f) * .9; g2.material.opacity = stop * f; warm.intensity = gone * 9 + end * 0;
    /* a word on its way from one to the next */
    { const hop = [2, 4, 0], u = (t * .5) % 3, k = Math.floor(u), e = sm(.15, .85, u - k); word.visible = chat > .02 && k < 2; if (word.visible) { const A = at[hop[k]], Z = at[hop[k + 1]]; word.position.set(mix(A[0], Z[0], e), 1.45 + .28 * S(e * Math.PI), mix(A[1], Z[1], e)); word.material.color.copy(AG[hop[k]].col); word.material.opacity = chat * S(Math.PI * clamp((u - k) * 1.02)); } }
    ptr[0] += (to[0] - ptr[0]) * .05; ptr[1] += (to[1] - ptr[1]) * .05; const E = EYE(b), A = AIM(b); v.set(...A); cam.position.set(...E).sub(v).multiplyScalar(tall ? mix(1.42, Math.max(1.42, .5953 * H / (W - 92)), w6) + .2 * chat + .42 * ghost + .1 * stop : mix(.90, 1.06, clamp(b))).applyAxisAngle(V3(0, 1, 0), ptr[0] * .22 + .05 * S(t * .23)); if (tall) { v.x += .33 * chat; v.z -= .17 * chat; } /* a tall screen is narrow, so the camera backs off until all six fit, and steps sideways to keep the three who talk together */ cam.position.add(v); cam.position.y = Math.max(.3, cam.position.y + ptr[1] * .4); cam.lookAt(v); cam.fov = tall ? 42 : 33; cam.aspect = W / H; if (tall) cam.setViewOffset(W, H, 0, H * .15, W, H); else cam.setViewOffset(W, H, -W * .17, 0, W, H); cam.updateProjectionMatrix();
    r.render(scene, cam); cv.classList.add("live");
    const put = (n, x, y, z, a, shy, rise = 0) => { v.set(x, y, z).project(cam); const px = (v.x * .5 + .5) * W; n.style.transform = `translate(${px.toFixed(1)}px,${((-v.y * .5 + .5) * H - rise).toFixed(1)}px) translate(-50%,-100%)`; n.style.opacity = shy ? (a * clamp((Math.min(px, W - px) - 26) / 20)).toFixed(2) : a; }; /* a name fades before it can touch the edge of the screen */
    /* on a narrow screen the six stand too close for their names to share a row, so every other name steps up a line */
    for (let i = 0; i < 6; i++) sx[i] = v.set(at[i][0], 1.8, at[i][1]).project(cam).x * .5 * W; ord.sort(byX); let slack = 1e9; for (let k = 1; k < 6; k++) slack = Math.min(slack, sx[ord[k]] - sx[ord[k - 1]]); const lift = 20 * clamp((62 - slack) / 14) * sm(.55, .95, w6);
    for (let i = 0; i < 6; i++) put(tag[i], at[i][0], 1.80 * AG[i].s + .1, at[i][1], Math.max(sm(.55, .95, w6), [0, 2, 4].includes(i) ? sm(.5, .95, chat) : 0, i === 1 ? sm(.5, .95, stop) : 0), true, ord.indexOf(i) % 2 ? 0 : lift); put(tag[6], 1.58, .55, -.9, found.toFixed(2));
    if (tune(gap) === "dead") opt.fail?.();
  }, opt, true);
  api.free = () => { api.stop(); removeEventListener("pointermove", onMove); tags.remove(); release(r); };
  await ready(r, scene, cam); api.wake(); return api;
};
