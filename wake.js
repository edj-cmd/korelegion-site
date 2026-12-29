/* Home: the drone wakes up.
   It starts as one ring of light in the dark, close up, exactly where the page's own ring sat while this loaded. Then the
   camera backs away and the street comes up around it: light finds its edges, the arms swing out, lamps come on down the
   road one after another, the rotors blur and it lifts off the wet ground. After that it hovers, and turns its head to
   follow your pointer. Units are metres. The street runs away from the camera along -z. */
import * as T from "./lib/three.js";
import { studio, ready, glow, soft, fade, dress, release, mix, clamp, sm, rad } from "./live.js";
import { pace } from "./stage.js";

const S = Math.sin, C = Math.cos, v3 = (x, y, z) => new T.Vector3(x, y, z);
const SCALE = .1845;             // the model is drawn about half a metre across
const HOVER = .40, REST = .056;  // how high it flies, and how high its middle is when it sits on the ground
const HEADING = -30 * rad;       // which way it faces: a little to the left of where the camera ends up
const RING = .117 * SCALE;       // radius of the ring of light in its face
const LN = 10;                   // street lamps

const back = t => { t = clamp(t) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };                 // ease out, with a little overshoot
const flick = x => x < 0 ? 0 : x < .05 ? .7 : x < .10 ? .08 : x < .15 ? .9 : x < .19 ? .25 : Math.min(1, .7 + (x - .19) * 1.6); // a lamp striking

const NOISE = `
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

const SKY = `uniform vec3 hz,zen;
vec3 skyAt(vec3 v){float e=v.y,az=atan(v.x,-v.z);vec3 c=mix(hz,zen,pow(clamp(e*2.4,0.,1.),.5));return c+vec3(.085,.058,.040)*exp(-e*e*70.)*exp(-az*az*1.6)*.5;}`;

/* A wet street. The whole road has a film of water on it, so every light above is pulled into a long streak toward you and
   breaks up on the grit. Water stands in the low places, and there the reflections are clean: that's where you see the drone
   itself, upside down */
const GROUND = `
uniform float level,light,lift;uniform vec3 eye,lampC[LN],lampP[LN],beamP,beamT,drone,eyeP,eyeC,sky;varying vec3 w;
${NOISE}
const mat2 TW=mat2(.8,-.6,.6,.8);
float nf(vec2 p,float fr,float px){return mix(.5,n(p*fr),clamp(1.6-px*fr,0.,1.));}   // detail fades out before it gets smaller than a pixel, so nothing crawls
float streak(vec3 P,vec3 R,vec3 V,float wet){
  vec3 L=P-w;float tt=max(0.,dot(L,R));
  vec3 q=L-R*tt;float k=mix(.021,.010,wet)*(tt+1.);vec2 sd=normalize(vec2(-V.z,V.x));float side=dot(q.xz,sd),up=length(q-vec3(sd.x,0.,sd.y)*side);
  return exp(-side*side/(k*k*mix(5.,1.,wet)+.012)-up*up/(k*k*mix(300.,24.,wet)+.2));
}
void main(){
  vec3 V=w-eye;float d=length(V);V/=d;vec2 g=w.xz,fw=fwidth(g);float px=max(fw.x,fw.y);
  float close=1.-smoothstep(2.,20.,d),ax=abs(g.x),walk=smoothstep(3.02,3.02+fw.x*1.5+.01,ax);
  vec2 gp=g-vec2(-.10,.17);float low=max(n(g*.42)*.62+n(g*1.3+7.)*.38,.80*exp(-dot(gp,gp)*1.05));   // water always stands where the drone starts
  float pud=smoothstep(.560,.575+fw.y*.25,low)*(1.-walk),damp=smoothstep(.36,.56,low);
  vec2 g2=TW*g,g3=TW*g2;float fine=nf(g,52.,px),fine2=nf(g+.37,52.,px),grit=nf(g2,170.,px),micro=nf(g3,610.,px),mid=n(g*9.),rg=1.-pud;
  vec3 N=normalize(vec3((fine-.5)*.16*rg+(grit-.5)*.10*rg+(mid-.5)*.03*rg,1.,(fine2-.5)*.16*rg+(micro-.5)*.10*rg+(n(g*9.+31.)-.5)*.03*rg));
  vec3 R=reflect(V,N);float F=.04+.96*pow(1.-max(0.,-V.y),5.);
  // paint, worn: a broken line down the road
  float fz=fract(g.y/5.2),dash=smoothstep(0.,fw.y/5.2+.002,fz)*smoothstep(.46+fw.y/5.2+.002,.46,fz);
  float paint=smoothstep(.062+fw.x,.062-fw.x,abs(g.x-1.5))*dash*(.35+.65*smoothstep(.2,.62,n(g*vec2(9.,3.))))*(1.-pud*.8)/(1.+fw.y*3.);
  float kerb=walk*smoothstep(3.17+fw.x,3.15,ax),gutter=smoothstep(2.80,3.02,ax)*(1.-walk);
  vec3 alb=mix(vec3(.026,.028,.033),vec3(.060,.059,.058),walk)*mix(1.,.6,damp*(1.-walk))*(.62+.40*fine+.36*grit);
  alb=mix(alb,vec3(.105,.103,.100),kerb);alb=mix(alb,vec3(.30,.30,.29),paint);alb*=1.-.55*gutter;
  float wetk=mix(1.-.5*walk,1.,pud),glit=.16+2.3*smoothstep(.12,.50,grit*micro)*(.35+.65*fine);   // wet grit catches the light a grain at a time
  vec3 dif=sky*.9,spec=sky*mix(.3,1.,1.-abs(R.y))*F*mix(.40,.78,pud);
  for(int i=0;i<LN;i++){vec3 L=lampP[i]-w;float l2=dot(L,L);dif+=lampC[i]*L.y/(l2*sqrt(l2)+2.)*5.;
    spec+=lampC[i]*streak(lampP[i],R,V,pud)*mix(.25*glit,.30,pud)*wetk*(.3+F*2.2);}
  // its own eye in the wet, and the pool under its lamp
  spec+=eyeC*streak(eyeP,R,V,pud)*mix(.30*glit,.13,pud)*(.4+F*2.);vec3 E=eyeP-w;dif+=eyeC*.9/(1.+dot(E,E)*46.);
  vec3 B=w-beamP,axs=normalize(beamT-beamP);float bd=length(B),cs=dot(B/bd,axs),pool=smoothstep(.74,.96,cs)*light/(1.+bd*bd*1.6);
  vec3 lit=vec3(.80,.90,1.)*pool*13.;spec+=vec3(.80,.90,1.)*pool*(.10*glit+.05*pud);
  vec3 col=alb*(dif*(1.-.8*pud)+lit*(1.-.45*pud))+spec;   // standing water is a dark mirror, but its own lamp still reaches the road under it
  vec2 o=w.xz-drone.xz;col*=1.-.7*exp(-dot(o,o)*20.)*(1.-lift)*(1.-pud);   // where it sits, the ground is darker
  float far=smoothstep(.0,.55,exp(-pow(d*.028,2.)));
  float mirror=pud*clamp(.22+1.6*F,0.,.86)*close;                 // how much of what's under the surface shows through as a reflection
  gl_FragColor=vec4(col*level*far,far*(1.-mirror));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const start = async (cv, opt = {}) => {
  const hero = cv.parentElement, mark = hero.querySelector(".ignite");
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  r.setClearColor(0x020306, 1); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .03, 240);
  const sky = studio(r, [[0, 0, 6, 6, 4, [.55, .68, 1], 2.4], [-3, -4, 2.6, 3, 3, [.82, .9, 1], 5], [-3.4, 5, 2.4, 3.2, .8, [1, .66, .36], 24], [3.6, 4.4, 2, 2.6, .7, [1, .7, .42], 16], [5, -1, 1, 3, 1, [.42, .62, 1], 14]], .012); scene.environmentIntensity = 0;
  const D = await dress(); scene.environment = await sky;

  /* light: nothing at first. The dials further down bring each of these up */
  const key = new T.DirectionalLight(new T.Color(.80, .88, 1), 0), warm = new T.DirectionalLight(new T.Color(1, .62, .32), 0), cool = new T.DirectionalLight(new T.Color(.42, .60, 1), 0);
  key.position.set(-2.6, 2.2, 3.6); warm.position.set(2.2, 2.4, -5); cool.position.set(-5, 1.6, -3.2); scene.add(key, warm, cool);

  /* the drone, and the same drone upside down under the road, which is what you see in the wet patches */
  const fly = new T.Group(); fly.add(D.body); fly.scale.setScalar(SCALE); scene.add(fly);
  const twin = D.body.clone(true), under = new T.Group(); under.add(twin); scene.add(under);
  /* A reflection is the same drone under the same light, seen from below. So down there the light is turned over as well;
     otherwise the street lamps would light its belly */
  const pairs = new Map();
  twin.traverse(m => { if (!m.isMesh) return; const src = m.material; let c = pairs.get(src);
    if (!c) { c = src.clone(); c.customProgramCacheKey = () => "under" + src.customProgramCacheKey();
      c.onBeforeCompile = (sh, rr) => { src.onBeforeCompile(sh, rr);
        sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nvec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal-=2.*dot(normal,upV)*upV;nonPerturbedNormal-=2.*dot(nonPerturbedNormal,upV)*upV;vec3 vTurned=vViewPosition-2.*dot(vViewPosition,upV)*upV;")
          .replace("#include <lights_fragment_begin>", "#define vViewPosition vTurned\n#include <lights_fragment_begin>\n#undef vViewPosition"); };
      pairs.set(src, c); }
    m.material = c; });
  const th = [0, 1, 2, 3].map(i => twin.getObjectByName("hinge" + i)), tp = [0, 1, 2, 3].map(i => twin.getObjectByName("prop" + i));
  D.eye.material.opacity = .3;

  const U = { level: { value: 0 }, light: { value: 0 }, lift: { value: 0 }, eye: { value: v3(0, 0, 0) }, drone: { value: v3(0, 0, 0) }, eyeP: { value: v3(0, 0, 0) }, eyeC: { value: new T.Color(.13, .42, 1.25) }, beamP: { value: v3(0, 1, 0) }, beamT: { value: v3(0, 0, 0) }, sky: { value: new T.Color(.026, .042, .082) }, hz: { value: new T.Color(.030, .047, .092) }, zen: { value: new T.Color(.0028, .0052, .0135) }, lit: { value: 0 },
    lampC: { value: [...Array(LN)].map(() => new T.Color(0, 0, 0)) }, lampP: { value: [...Array(LN)].map(() => v3(0, 0, 0)) } };

  /* sky: lighter toward the far end of the street, so everything in front of it reads as a shape */
  const skyM = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, depthWrite: false, depthTest: false, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: `
uniform float level;varying vec3 w;${SKY}
void main(){vec3 v=normalize(w-cameraPosition);vec3 col=skyAt(v);col*=v.y<0.?exp(v.y*26.):1.;
  gl_FragColor=vec4(col*level,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const dome = new T.Mesh(new T.CylinderGeometry(110, 110, 200, 40, 1, true), skyM); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  const ground = new T.Mesh(new T.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, defines: { LN }, uniforms: U, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: GROUND }));
  ground.renderOrder = -5; scene.add(ground);

  /* buildings: only ever dark shapes against the sky */
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const wallM = new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: `
uniform float level,lit;varying vec3 w;${SKY}
void main(){vec3 v=w-cameraPosition;float d=length(v),k=1.-exp(-pow(d*.019,2.));
  vec3 col=mix(vec3(.0030,.0036,.0056)+vec3(.030,.016,.007)*lit*exp(-w.y*.42),skyAt(v/d),k*.94)*level;gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const NB = 18, blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), wallM, NB), o = new T.Object3D(); blocks.frustumCulled = false;
  for (let i = 0; i < NB; i++) { const side = i % 2 ? 1 : -1, hgt = 7 + rnd() * 15, wide = 6 + rnd() * 5, deep = 7 + rnd() * 4; o.position.set(side * (6.4 + rnd() * 1.8 + wide / 2), hgt / 2, 4 - (i >> 1) * 11 - rnd() * 2); o.scale.set(wide, hgt, deep); o.updateMatrix(); blocks.setMatrixAt(i, o.matrix); }
  scene.add(blocks);

  /* lamps: out of focus, so each one is a soft disc that stays the same size however far off it is */
  const disc = soft(128, fade([0, .69], [.72, .72], [.86, 1], [.94, .44], [1, 0]));
  const bokeh = (color, px) => { const s = new T.Sprite(new T.SpriteMaterial({ map: disc, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, sizeAttenuation: false, opacity: 0 })); s.userData.px = px; scene.add(s); return s; };
  const amber = new T.Color(1, .58, .28), pale = new T.Color(.70, .82, 1);
  const lamps = [...Array(LN)].map((_, i) => { const side = i % 2 ? 1 : -1, z = -5.5 - i * 6.2, c = i % 5 === 3 ? pale : amber, p = v3(side * 3.5, 3.5, z), s = bokeh(c, 30 - i * .8), hz = glow(c, 1, 1);
    s.position.copy(p); hz.position.copy(p); hz.material.sizeAttenuation = false; hz.material.opacity = 0; hz.userData.px = 250 - i * 9; hz.renderOrder = -2; scene.add(hz); U.lampP.value[i].copy(p); return { c, s, hz, at: 1.25 + i * .17 }; });
  const extra = [...Array(14)].map((_, i) => { const s = bokeh(rnd() < .75 ? amber : pale, 13 + rnd() * 12); s.position.set((rnd() < .5 ? -1 : 1) * (4.4 + rnd() * 7), .8 + rnd() * 6, -16 - rnd() * 70); return { s, at: 1.7 + rnd() * 1.6, a: .18 + rnd() * .3 }; });

  /* the lamp's beam, and the dust that drifts through it */
  const coneM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, t: { value: 0 } }, vertexShader: "varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}",
    fragmentShader: `uniform float a,t;varying vec2 u;varying float f;${NOISE}
void main(){float k=pow(u.y,1.7)*pow(f,1.5),grain=.72+.56*n(gl_FragCoord.xy*.5+vec2(0.,t*26.));gl_FragColor=vec4(vec3(.62,.78,1.)*k*a*grain,k*a);}` });
  const cone = new T.Mesh(new T.CylinderGeometry(.03, 1, 1, 40, 1, true).translate(0, -.5, 0), coneM); scene.add(cone);
  const ND = 90, dp = new Float32Array(ND * 3), dk = new Float32Array(ND); for (let i = 0; i < ND; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * .34; dp[i * 3] = C(a) * rr; dp[i * 3 + 1] = rnd() * .62; dp[i * 3 + 2] = S(a) * rr; dk[i] = rnd(); }
  const dustG = new T.BufferGeometry(); dustG.setAttribute("position", new T.BufferAttribute(dp, 3)); dustG.setAttribute("k", new T.BufferAttribute(dk, 1));
  const dustM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 }, px: { value: 1 }, top: { value: v3(0, 0, 0) } }, vertexShader: `
uniform float t,px;uniform vec3 top;attribute float k;varying float v;
void main(){vec3 p=position;p.y=mod(p.y+t*(.012+.03*k),.62);p.x+=.03*sin(t*.5+k*40.);p.z+=.03*cos(t*.4+k*31.);p.xz+=top.xz;
  float hgt=clamp(1.-p.y/max(top.y,.05),0.,1.),rad=length(p.xz-top.xz),edge=.05+.30*hgt;v=smoothstep(edge,edge*.4,rad)*step(p.y,top.y)*(.35+.65*abs(sin(t*(1.+k*2.)+k*20.)));
  vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=px*(1.2+2.2*k)/-mv.z;}`, fragmentShader: "uniform float a;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.75,.86,1.)*a*v*smoothstep(.5,.1,d),1.);}" });
  const dust = new T.Points(dustG, dustM); dust.frustumCulled = false; scene.add(dust);

  /* ---------- time ---------- */
  let u = opt.skip ? 30 : 0, clock = 0, spin = 0, raf = 0, last = 0, dead = false, shown = false, said = false, W = 0, H = 0, q = 1, f = 1000, dist = 1.5, pull = 2, tall = false, camY = REST, moved = -99;
  const tune = pace(v => { q = v; size(); });
  const pt = [0, 0], ptr = [0, 0], yaw = { x: 0, v: 0 }, nod = { x: 0, v: 0 }, e = new T.Euler(), tmp = v3(0, 0, 0), eyeW = v3(0, 0, 0), aim = v3(0, 0, 0), up1 = v3(0, -1, 0), dir = v3(0, 0, 0);
  const onMove = ev => { if (ev.pointerType === "touch") return; pt[0] = ev.clientX / innerWidth - .5; pt[1] = ev.clientY / innerHeight - .5; moved = clock; };
  addEventListener("pointermove", onMove, { passive: true });
  const spring = (s, want, dt, k = 26, c = 9.5) => { s.v += ((want - s.x) * k - s.v * c) * dt; s.x += s.v * dt; };

  const size = () => {
    W = cv.clientWidth; H = cv.clientHeight; r.setPixelRatio(opt.ratio || Math.min(devicePixelRatio, W < 800 ? 2 : 1.75) * q); r.setSize(W, H, false);
    tall = W / H < .8; cam.fov = tall ? 42 : 32; cam.aspect = W / H; f = H / (2 * Math.tan(cam.fov * rad / 2));
    /* stand exactly far enough back that the ring in its face is the size of the page's ring, in the same spot */
    const ring = mark.offsetWidth || (tall ? .26 * W : .13 * H), ex = mark.offsetWidth ? mark.offsetLeft / W : tall ? .5 : .68, ey = mark.offsetWidth ? mark.offsetTop / H : tall ? .29 : .42;
    dist = 2 * RING * f / ring; cam.setViewOffset(W, H, (.5 - ex) * W, (.5 - ey) * H, W, H); cam.updateProjectionMatrix();
    /* and this is how far it backs off: until the whole drone, arms out, sits in the part of the screen kept clear for it */
    pull = Math.max(1.15, (tall ? 3.19 : 3.45) * SCALE * f / (W * (tall ? .86 : .40)) / dist);
    dustM.uniforms.px.value = r.getPixelRatio() * H / 900 * 3.2;
    for (const l of lamps) { l.s.scale.setScalar(l.s.userData.px / f * (tall ? .8 : 1)); l.hz.scale.setScalar(l.hz.userData.px / f * (tall ? .7 : 1)); } for (const x of extra) x.s.scale.setScalar(x.s.userData.px / f * (tall ? .8 : 1));
  };

  const frame = dt => {
    clock += dt; u += dt;
    const gone = clamp(scrollY / Math.max(1, H));                                      // how far the page has scrolled past it
    const rimK = sm(.1, 1.3, u), keyK = sm(.8, 2.6, u), world = sm(.5, 2.9, u), open = sm(.8, 2.2, u), rotor = sm(1.9, 3.0, u), lift = u < 2.3 ? 0 : back((u - 2.3) / 1.6), air = sm(.5, 1, lift), idle = sm(3.6, 5, u);
    if (!said && u > 2.2) { said = true; hero.classList.add("said"); }
    /* the drone: on the ground, then up */
    const baseY = mix(REST, HOVER, lift) + gone * .22, auto = clock - moved > 4.5;
    spring(yaw, idle * (auto ? .17 * S(clock * .31) + .07 * S(clock * .83) : pt[0] * .7), dt); spring(nod, idle * (auto ? .045 * S(clock * .47) : pt[1] * .26) + gone * .2, dt);
    fly.position.set(air * (.012 * S(clock * .9) + .006 * S(clock * 2.3)), baseY + air * (.014 * S(clock * 1.35) + .005 * S(clock * 3.1)), air * .012 * C(clock * .77));
    e.set(nod.x + air * (.035 + .018 * S(clock * 1.7)), HEADING + yaw.x, clamp(-yaw.v * .16, -.3, .3) + air * .02 * S(clock * 1.1), "YXZ"); fly.quaternion.setFromEuler(e);
    D.hinge.forEach((h, i) => { const sx = i < 2 ? 1 : -1, k = clamp((1 - open) * 1.35 - (sx > 0 ? 0 : .35)), c = k * k * (3 - 2 * k); h.rotation.z = (6 * (1 - c) + c * 180) * rad * sx; th[i].rotation.z = h.rotation.z; });
    spin += dt * 26 * rotor; D.prop.forEach((p, i) => { p.rotation.y = spin * (i % 2 ^ (i > 1) ? -1 : 1); tp[i].rotation.y = p.rotation.y; }); D.spinning(rotor);
    under.position.set(fly.position.x, -fly.position.y, fly.position.z); under.quaternion.set(-fly.quaternion.x, fly.quaternion.y, -fly.quaternion.z, fly.quaternion.w); under.scale.set(SCALE, -SCALE, SCALE);
    fly.updateMatrixWorld(true); eyeW.set(0, 0, 1.09).applyMatrix4(fly.matrixWorld);
    /* light */
    let sum = 0; for (let i = 0; i < LN; i++) { const l = lamps[i], k = flick(u - l.at); sum += k; l.s.material.opacity = k * (.5 + .22 * (i % 3) * .5) * (1 - .5 * gone); l.hz.material.opacity = k * .34 * (1 - .5 * gone); U.lampC.value[i].copy(l.c).multiplyScalar(1.25 * k); }
    for (const x of extra) x.s.material.opacity = x.a * sm(0, .5, u - x.at) * (1 - .5 * gone);
    const street = sum / LN, dim = 1 - .45 * gone;
    D.led.emissiveIntensity = 5.6 + .5 * S(clock * 2.1); cool.intensity = 3.4 * rimK * dim; warm.intensity = 4.2 * street * dim; key.intensity = 1.05 * keyK * dim; scene.environmentIntensity = (.10 * rimK + .40 * keyK) * dim; U.level.value = world * dim; U.lit.value = street;
    const li = flick(u - 3.3) * (1 - .6 * gone); D.lamp.emissiveIntensity = 14 * li; U.light.value = li; U.lift.value = lift;
    tmp.set(0, -.262, .55).applyMatrix4(fly.matrixWorld); U.beamP.value.copy(tmp); dir.set(0, 0, 1).applyQuaternion(fly.quaternion); aim.set(tmp.x + dir.x * tmp.y * .34, 0, tmp.z + dir.z * tmp.y * .34); U.beamT.value.copy(aim);
    const len = Math.max(.05, tmp.distanceTo(aim)); cone.position.copy(tmp); cone.quaternion.setFromUnitVectors(up1, dir.copy(aim).sub(tmp).normalize()); cone.scale.set(len * .36, len, len * .36); coneM.uniforms.a.value = li * .5; coneM.uniforms.t.value = clock; cone.visible = li > .01;
    dustM.uniforms.t.value = clock; dustM.uniforms.a.value = li * .9; dustM.uniforms.top.value.copy(tmp); dust.visible = li > .01;
    U.eyeP.value.copy(eyeW); U.drone.value.copy(fly.position);
    for (const [a, b] of pairs) { b.opacity = a.opacity; if (a.emissive) b.emissiveIntensity = a.emissiveIntensity; }
    /* camera: starts square on to the ring, swings round as the street comes up, and rises with the drone */
    ptr[0] += (pt[0] - ptr[0]) * (1 - Math.exp(-dt * 3)); ptr[1] += (pt[1] - ptr[1]) * (1 - Math.exp(-dt * 3));
    camY += (baseY - camY) * (1 - Math.exp(-dt * 3.2));
    const swing = sm(.3, 4.1, u), az = mix(HEADING, HEADING + (tall ? 15 : 41) * rad, swing) - ptr[0] * .10 + .012 * S(clock * .4), el = mix(3.2, -5.5, sm(1.6, 4.3, u)) * rad + ptr[1] * .035, k = sm(.55, 3.9, u), far = dist * mix(1, pull, k * k * (3 - 2 * k)) * (1 + .02 * S(clock * .23) * idle);
    aim.set(0, camY, 0); tmp.copy(eyeW).lerp(aim, sm(.5, 3.2, u)); tmp.y += gone * .35;
    cam.position.set(tmp.x + S(az) * C(el) * far, Math.max(.035, tmp.y + S(el) * far + .006 * S(clock * .7)), tmp.z + C(az) * C(el) * far); cam.lookAt(tmp);
    U.eye.value.copy(cam.position); dome.position.set(cam.position.x, 0, cam.position.z);
    r.render(scene, cam);
  };
  const loop = now => {
    raf = 0; if (dead) return; if (!cv.clientWidth) { last = 0; return; } raf = requestAnimationFrame(loop);
    const R = cv.getBoundingClientRect(); if (R.bottom < 0 || R.top > innerHeight) { last = 0; return; }
    if (cv.clientWidth !== W || cv.clientHeight !== H) size();
    const gap = last ? now - last : 0; last = now; frame(gap ? Math.min(.05, gap / 1000) : .016);
    if (!shown) { shown = true; hero.classList.add("live"); }
    if (tune(gap) === "dead") { api.free(); opt.fail?.(); }
  };
  const api = {
    wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } },
    at(x) { u = x; }, get time() { return u; }, frame,
    free() { dead = true; cancelAnimationFrame(raf); raf = 0; removeEventListener("pointermove", onMove); hero.classList.remove("live"); hero.classList.add("said"); release(r); }
  };
  size(); await ready(r, scene, cam);
  api.wake(); return api;
};
