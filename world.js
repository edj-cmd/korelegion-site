/* Robotics: one continuous 3D street that your scroll moves you through.
   Every position below is keyed to "beat" numbers: beat 3 is the fourth caption on the page. Scrolling sets
   the beat, everything eases toward it, and when you stop the scene keeps breathing: the person walks, the
   drone hovers, looks around and leans into its turns. Units are metres. The person faces -z. */
import * as T from "./lib/three.js";
import { studio, ready, glow, model, dress, release, mix, clamp, sm, rad } from "./live.js";
import { pace } from "./stage.js";

const S = Math.sin, C = Math.cos, v3 = (x, y, z) => new T.Vector3(x, y, z);
/* smooth curve through [beat, value or [x,y,z]] keys, flat wherever two neighbours match */
const track = keys => b => {
  let i = 0; while (i < keys.length - 2 && b > keys[i + 1][0]) i++;
  const [a, A] = keys[i], [z, Z] = keys[i + 1], t = clamp((b - a) / (z - a)), k = t * t * t * (t * (6 * t - 15) + 10);
  return A.length ? A.map((n, j) => mix(n, Z[j], k)) : mix(A, Z, k);
};

/* what the camera does: where it stands, what it looks at, how wide */
const CAM = track([[-.6, [2.1, 1.9, 5.2]], [0, [.95, 1.42, 2.55]], [.35, [.95, 1.42, 2.55]], [1, [.62, 1.36, 1.12]], [1.3, [.5, 1.36, 1.2]], [2, [-.50, 1.52, 1.62]], [2.3, [-.6, 1.56, 1.75]], [3, [-1.25, 1.62, 2.15]], [3.25, [-1.35, 1.6, 2.0]], [4, [2.75, 1.70, -.85]], [4.35, [2.7, 1.68, -1.0]], [5, [-2.9, 1.55, 3.1]], [5.35, [-2.9, 1.5, 3.0]], [6, [.42, 1.80, 1.62]], [6.4, [.50, 1.78, 1.55]], [7, [1.5, 2.1, 4.6]], [7.35, [1.4, 2.1, 4.5]], [8, [-1.9, .75, 3.3]], [8.35, [-2.05, .7, 3.2]], [9, [9.5, 13.0, 12.5]], [9.35, [9.0, 12.4, 12.2]], [10, [-.95, 1.5, 2.6]], [10.7, [-1.3, 1.6, 4.4]]]);
const EYE = track([[-.6, [0, 1.0, -1]], [0, [0, 1.16, 0]], [1, [0, 1.20, .16]], [2, [0, 1.24, .2]], [3, [.02, 1.55, .72]], [4, [-.05, 1.50, -.22]], [4.35, [-.05, 1.50, -.22]], [5, [.05, 1.18, -.5]], [6, [-.34, 1.62, -.5]], [6.4, [-.34, 1.62, -.5]], [7, [.5, 1.0, -4]], [8, [-.05, 2.02, .1]], [8.35, [-.05, 2.02, .1]], [9, [-2.0, 1.4, -3.0]], [9.35, [-2.0, 1.4, -3.0]], [10, [0, 1.25, .2]]]);
/* where the drone flies once it is out of the pack */
const FLY = track([[2.55, [0, 1.30, .72]], [2.85, [.02, 1.66, .98]], [3.3, [.02, 1.68, .96]], [3.6, [-.95, 1.95, .25]], [4, [-.10, 1.76, -1.02]], [4.4, [-.10, 1.76, -1.02]], [4.7, [.1, 2.45, -.1]], [5, [.72, 2.12, .62]], [5.4, [.72, 2.12, .62]], [5.7, [.1, 2.35, -.5]], [6, [-.86, 1.80, -.62]], [6.4, [-.86, 1.80, -.62]], [6.8, [.8, 2.0, -3.0]], [7, [1.35, 1.95, -4.4]], [7.35, [1.35, 1.95, -4.4]], [7.7, [.3, 2.6, -.4]], [8, [-.35, 2.32, .75]], [8.4, [-.35, 2.32, .75]], [9, [.4, 2.3, .7]], [9.5, [.02, 1.75, 1.05]], [9.75, [0, 1.30, .72]]]);
/* what it is looking at */
const LOOK = track([[2.6, [0, 1.3, 6]], [3, [-.9, 1.6, 3.4]], [3.3, [-1.2, 1.6, 2.6]], [3.7, [-.2, 1.6, -2]], [4, [0, 1.58, 0]], [4.4, [0, 1.58, 0]], [5, [.1, .9, -5]], [5.4, [.1, .9, -5]], [6, [.1, 1.70, .1]], [6.4, [.1, 1.70, .1]], [6.75, [1.6, .8, -8]], [7.35, [1.9, .7, -8]], [8, [-1.5, .8, 5]], [8.4, [-1.5, .8, 5]], [9, [0, 1.2, 0]], [9.5, [0, 1.3, 6]]]);
const BEAM = track([[3, [0, 0, 2]], [4.4, [0, 0, -1.4]], [5, [.05, 0, -1.7]], [6.4, [.05, 0, -1.4]], [7, [2.1, .5, -7.3]], [7.4, [2.1, .5, -7.3]], [8, [0, 0, .3]], [9, [0, 0, -.8]]]);
const WALK = track([[.45, 1], [.85, 0], [4.55, 0], [4.85, 1], [5.45, 1], [5.75, 0], [6.45, 0], [6.65, 1], [6.95, 1], [7.1, 0], [10.35, 0], [10.6, 1]]);
const DOOR = track([[1.55, 0], [2.05, 1], [3.05, 1], [3.45, 0], [9.0, 0], [9.35, 1], [9.95, 1], [10.25, 0]]);
const OUT = track([[2.2, 0], [2.6, 1], [9.68, 1], [9.95, 0]]), OPEN = track([[2.55, 0], [2.95, 1], [9.35, 1], [9.62, 0]]);
const LIGHT = track([[3.3, 0], [3.6, .35], [4.4, .35], [4.8, 1], [7.4, 1], [7.7, .3], [9.4, .3], [9.6, 0]]);
const SCAN = track([[3.55, 0], [3.8, 1], [4.4, 1], [4.65, 0]]), LOUD = track([[7.6, 0], [7.85, 1], [8.4, 1], [8.65, 0]]), CAR = track([[6.35, 0], [6.7, 1], [9.4, 1], [9.7, 0]]), HOME = track([[8.45, 0], [8.8, 1], [9.4, 1], [9.65, 0]]);
/* how many metres have to fit across a narrow screen */
const NEED = track([[0, 1.0], [1, .75], [2, 1.15], [3, 1.6], [4, 1.75], [5, 2.75], [6, 1.55], [7, 3], [8, 1.9], [9, 16.4], [10, 1.15]]), SHIFT = track([[3.3, [0, 0, 0]], [4, [0, 0, -.28]], [4.35, [0, 0, -.28]], [5, [.30, .22, .75]], [5.4, [.30, .22, .75]], [6, [0, 0, 0]], [6.5, [0, 0, 0]], [7, [.32, 0, 0]], [7.4, [.32, 0, 0]], [7.8, [0, 0, 0]], [8.5, [0, 0, 0]], [9, [1.2, 0, .2]], [9.4, [1.2, 0, .2]], [10, [0, 0, 0]]]), CITY = track([[8.35, 1], [8.75, 0], [9.4, 0], [9.75, 1]]);
const HEAD = track([[3.7, 0], [4, .10], [4.4, .10], [4.7, 0], [5.7, 0], [6, .66], [6.4, .66], [6.7, -.12], [7.3, -.12], [8, .1], [9, 0]]);

/* "Swarm capable" (caption 9) was added between two older moments. The keys above are in the old numbering, so this maps to it,
   and swarm() says how much of the two-drone scene is showing */
const old = n => n <= 8.36 ? n : n < 9.3 ? 8.36 + .04 * clamp((n - 8.36) / .5) : n < 10 ? mix(8.40, 9, (n - 9.3) / .7) : n - 1;
const swarm = n => sm(8.42, 8.86, n) * (1 - sm(9.34, 9.74, n));

const NOISE = `
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
/* the night sky: lighter down the two ends of the street, so everything in front of it reads as a shape */
const SKY = `uniform vec3 hz,zen;
vec3 skyAt(vec3 v){float e=v.y,a2=v.x*v.x/(v.x*v.x+v.z*v.z+.0001);vec3 c=mix(hz,zen,pow(clamp(e*2.2,0.,1.),.5));return c+vec3(.070,.050,.036)*exp(-e*e*60.)*exp(-a2*5.)*.5;}`;

/* A wet street. The whole road has a film of water on it, so every lamp is pulled into a long streak toward you and breaks
   up on the grit. Water stands in the low places, and there the reflections are clean */
const GROUND = `
uniform float t,dist,scanR,scanA,loud,light,map,city,thin;uniform vec3 eye,lampC[LN],lampP[LN],beamP,beamT,drone,sky;varying vec3 w;
${NOISE}
const mat2 TW=mat2(.8,-.6,.6,.8);
float nf(vec2 p,float fr,float px){return mix(.5,n(p*fr),clamp(1.6-px*fr,0.,1.));}   // detail fades out before it gets smaller than a pixel, so nothing crawls
float streak(vec3 P,vec3 R,vec3 V,float wet){
  vec3 L=P-w;float tt=max(0.,dot(L,R));
  vec3 q=L-R*tt;float k=mix(.021,.010,wet)*(tt+1.);vec2 sd=normalize(vec2(-V.z,V.x));float side=dot(q.xz,sd),up=length(q-vec3(sd.x,0.,sd.y)*side);
  return exp(-side*side/(k*k*mix(5.,1.,wet)+.012)-up*up/(k*k*mix(300.,24.,wet)+.2));
}
void main(){
  vec2 g=w.xz+vec2(0.,dist),fw=fwidth(w.xz);float px=max(fw.x,fw.y);vec3 V=w-eye;float d=length(V);V/=d;
  float close=1.-smoothstep(3.,24.,d),ax=abs(w.x),walk=smoothstep(4.62,4.62+fw.x*1.5+.01,ax)*city;
  float low=n(g*.42)*.62+n(g*1.3+7.)*.38,pud=smoothstep(.565,.580+fw.y*.25,low)*(1.-walk),damp=smoothstep(.36,.56,low);
  vec2 g2=TW*g,g3=TW*g2;float fine=nf(g,52.,px),fine2=nf(g+.37,52.,px),grit=nf(g2,170.,px),micro=nf(g3,610.,px),mid=n(g*9.),rg=1.-pud;
  vec3 N=normalize(vec3((fine-.5)*.16*rg+(grit-.5)*.10*rg+(mid-.5)*.03*rg,1.,(fine2-.5)*.16*rg+(micro-.5)*.10*rg+(n(g*9.+31.)-.5)*.03*rg));
  vec3 R=reflect(V,N);float F=.04+.96*pow(1.-max(0.,-V.y),5.);
  // paint, worn: a broken line down the road. Then the kerb, and the pavement past it
  float fz=fract(g.y/5.2),dash=smoothstep(0.,fw.y/5.2+.002,fz)*smoothstep(.46+fw.y/5.2+.002,.46,fz);
  float paint=smoothstep(.062+fw.x,.062-fw.x,abs(w.x-2.05))*dash*(.35+.65*smoothstep(.2,.62,n(g*vec2(9.,3.))))*(1.-pud*.8)/(1.+fw.y*3.)*city;
  float kerb=walk*smoothstep(4.78+fw.x,4.76,ax),gutter=smoothstep(4.36,4.62,ax)*(1.-walk)*city;
  vec3 alb=mix(vec3(.026,.028,.033),vec3(.058,.057,.056),walk)*mix(1.,.6,damp*(1.-walk))*(.62+.40*fine+.36*grit);
  alb=mix(alb,vec3(.105,.103,.100),kerb);alb=mix(alb,vec3(.30,.30,.29),paint);alb*=1.-.55*gutter;
  float wetk=mix(1.-.5*walk,1.,pud),glit=.16+2.3*smoothstep(.12,.50,grit*micro)*(.35+.65*fine);   // wet grit catches the light a grain at a time
  vec3 dif=sky*.9,spec=sky*mix(.3,1.,1.-abs(R.y))*F*mix(.40,1.15,pud);
  for(int i=0;i<LN;i++){vec3 L=lampP[i]-w;float l2=dot(L,L);dif+=lampC[i]*L.y/(l2*sqrt(l2)+4.)*11.;
    spec+=lampC[i]*streak(lampP[i],R,V,pud)*mix(.25*glit,.30,pud)*wetk*(.3+F*2.2);}
  // the drone's own lamp, and the shadow the walker leaves in it
  vec3 B=w-beamP,axs=normalize(beamT-beamP);float bd=length(B),cs=dot(B/bd,axs),pool=smoothstep(.80,.955,cs)*light/(1.+bd*bd*.11);
  vec2 a=beamP.xz,b=w.xz,ab=b-a;float s1=clamp(dot(-a,ab)/dot(ab,ab),0.,1.);float hgt=mix(beamP.y,0.,s1),dd=length(a+ab*s1);float sh=(hgt<1.75)?smoothstep(.10,.30,dd):1.;sh=mix(1.,sh,smoothstep(0.,.05,s1)*step(s1,.999));
  vec3 lit=vec3(.80,.90,1.)*pool*sh*10.;spec+=vec3(.80,.90,1.)*pool*sh*(.09*glit+.05*pud);
  vec3 col=alb*(dif*(1.-.8*pud)+lit*(1.-.45*pud))+spec;
  col*=1.-.55*exp(-dot(w.xz,w.xz)*7.);
  // rings of points, the way it measures a place
  float r=length(w.xz-drone.xz),az=atan(w.z-drone.z,w.x-drone.x);vec2 p=vec2(az*44.,log(max(r,.05))*19.);vec2 pw=fwidth(p);vec2 c=abs(fract(p)-.5);float dot_=1.-smoothstep(.16,.16+max(pw.x,pw.y)*1.2+.06,length(c));dot_*=1.-smoothstep(.35,.9,max(pw.x,pw.y));
  float k=scanR-r;col+=vec3(.10,.36,1.)*dot_*scanA*(k>0.?exp(-k*.55):0.)*1.6+vec3(.5,.75,1.)*scanA*exp(-pow(k*7.,2.))*.35;
  // sound: rings going out from the alarm
  float q=fract(r*.42-t*1.5);col+=mix(vec3(1.,.10,.07),vec3(.75,.86,1.),step(.5,fract(t*1.5)))*loud*(smoothstep(.86,1.,q)*.5+.10)*exp(-r*.24);
  if(map>0.){vec2 m=abs(fract(w.xz*2.)-.5),mf=fwidth(w.xz*2.);float md=1.-smoothstep(.10,.10+max(mf.x,mf.y)+.05,length(m));float near_=0.;vec2 P3[3];P3[0]=vec2(-7.2,-4.2);P3[1]=vec2(0.);P3[2]=vec2(2.35,-7.4);for(int i=0;i<3;i++){float e=length(w.xz-P3[i]);near_+=exp(-e*e*.035)*(.7+.9*pow(.5+.5*sin(e*1.6-t*3.),6.));}col+=map*md*vec3(.10,.34,1.)*(.10+near_*.8);}
  float fog=exp(-pow(d*.030*thin,2.));gl_FragColor=vec4(col,smoothstep(.0,.55,fog));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const start = async (cv, opt = {}) => {
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .04, 160); scene.fog = new T.FogExp2(0x0c1626, .026);
  const sky = studio(r, [[2, 3, 3, 3, 3, [.8, .9, 1], 5], [-4, -2, 2, 3, 1, [.45, .64, 1], 20], [4, 2.5, 1.4, 2.6, 1, [1, .72, .45], 16], [0, 0, 6, 5, 3, [.6, .75, 1], 2]], .02); scene.environmentIntensity = .55;
  const [D, person, car] = await Promise.all([dress({ pack: true }), model("person"), model("car")]); scene.environment = await sky;

  /* light */
  const moon = new T.DirectionalLight(new T.Color(.55, .72, 1), 3.1), street = new T.DirectionalLight(new T.Color(1, .66, .38), 2.7), fill = new T.DirectionalLight(new T.Color(.75, .85, 1), .55); moon.position.set(-4, 3.2, -3.4); street.position.set(4.6, 3, -1.2); fill.position.set(1, 2.4, 5); scene.add(moon, street, fill);
  const torch = new T.SpotLight(new T.Color(.88, .94, 1), 0, 14, .42, .7, 1.5); scene.add(torch, torch.target);
  const near = new T.PointLight(new T.Color(.35, .58, 1), 0, 2.6, 1.6); scene.add(near);
  const alarm = new T.PointLight(0xffffff, 0, 9, 1.4); scene.add(alarm);

  /* the walker */
  const dots = (m, res = 52) => { m.uniforms_ = { band: { value: 9 }, amt: { value: 0 } }; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uBand: m.uniforms_.band, uAmt: m.uniforms_.amt });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform float uBand,uAmt;").replace("#include <opaque_fragment>", `{vec3 q=vW*${res}.;vec3 a=abs(normalize(cross(dFdx(vW),dFdy(vW))));vec2 p=a.x>a.y&&a.x>a.z?q.zy:a.z>a.y?q.xy:q.xz;vec2 f=fwidth(p);float d=1.-smoothstep(.20,.20+max(f.x,f.y)+.08,length(fract(p)-.5));d*=1.-smoothstep(.4,1.,max(f.x,f.y));float k=vW.y-uBand;float on=k>0.?1.:0.;outgoingLight=mix(outgoingLight,outgoingLight*.35,uAmt*on);outgoingLight+=uAmt*(vec3(.12,.42,1.)*d*on*1.9+vec3(.6,.82,1.)*exp(-pow(k*26.,2.))*1.6);}
#include <opaque_fragment>`); }; return m; };
  let skin; const bones = {}; const rest = {}, wr = {};
  person.traverse(o => { if (o.isSkinnedMesh) { skin = o; o.frustumCulled = false; } if (o.isBone) bones[o.name] = o; });
  skin.material = dots(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .82, sheen: .6, sheenRoughness: .6, sheenColor: new T.Color(.12, .16, .24) }));
  person.updateWorldMatrix(true, true); for (const n in bones) { rest[n] = bones[n].quaternion.clone(); wr[n] = bones[n].getWorldQuaternion(new T.Quaternion()); }
  const walker = new T.Group(); walker.add(person); scene.add(walker);
  const e = new T.Euler(), Q = new T.Quaternion(), Q2 = new T.Quaternion(); const turn = (n, x, y = 0, z = 0) => { e.set(x, y, z, "YXZ"); Q.setFromEuler(e); Q2.copy(wr[n]).invert(); bones[n].quaternion.copy(rest[n]).multiply(Q2.multiply(Q).multiply(wr[n])); };

  /* pack on the back, drone in the pack */
  const PS = .205, pack = D.g.getObjectByName("pack"), carry = new T.Group(); carry.scale.setScalar(PS); carry.position.set(0, 1.205, .232); walker.add(carry); carry.add(pack);
  const body = D.body, fly = new T.Group(); scene.add(fly); fly.add(body); body.scale.setScalar(1); fly.scale.setScalar(.9 * PS);
  const bay = new T.PointLight(new T.Color(.42, .64, 1), 0, 1.1, 1.2); bay.position.set(0, .2, .1); carry.add(bay);
  const coneM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: "varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}", fragmentShader: "uniform float a;varying vec2 u;varying float f;void main(){float k=pow(u.y,2.2)*pow(f,1.6);gl_FragColor=vec4(vec3(.62,.78,1.)*k*a,k*a);}" });
  const cone = new T.Mesh(new T.CylinderGeometry(.05, 1, 1, 40, 1, true).translate(0, -.5, 0), coneM); scene.add(cone);
  const flash = glow(new T.Color(1, 1, 1), 1); flash.material.opacity = 0; scene.add(flash);

  const SU = { hz: { value: new T.Color(.024, .039, .078) }, zen: { value: new T.Color(.0028, .0052, .0135) } };
  const dome = new T.Mesh(new T.CylinderGeometry(120, 120, 220, 40, 1, true), new T.ShaderMaterial({ uniforms: SU, side: T.DoubleSide, depthWrite: false, depthTest: false, fog: false, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: `varying vec3 w;${SKY}
void main(){vec3 v=normalize(w-cameraPosition);vec3 col=skyAt(v);col*=v.y<0.?exp(v.y*26.):1.;gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const shaft = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: c } }, vertexShader: "varying vec2 u;varying float f,d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=length(p.xyz);f=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}",
    fragmentShader: "uniform float a;uniform vec3 c;varying vec2 u;varying float f,d;void main(){float k=pow(u.y,1.5)*pow(f,1.7)*a*exp(-pow(d*.036,2.))*smoothstep(.5,3.,d);gl_FragColor=vec4(c*k,k);}" });
  const shaftG = new T.CylinderGeometry(.10, 2.5, 5.1, 28, 1, true).translate(0, -2.55, 0);

  /* the street: lamps, dark buildings with a few lit windows. It slides past as the person walks */
  const LOOP = 54, lamps = [], road = new T.Group(); scene.add(road);
  const warm = new T.Color(1, .60, .30), cold = new T.Color(.72, .84, 1);
  const pole = new T.MeshStandardMaterial({ color: 0x0b0e14, roughness: .6, metalness: .6 });
  for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, z = -i * LOOP / 12, g = new T.Group(), c = i % 5 === 3 ? cold : warm; g.position.set(side * 5.4, 0, z);
    const p = new T.Mesh(new T.CylinderGeometry(.045, .07, 5.2, 10), pole); p.position.y = 2.6; const arm = new T.Mesh(new T.BoxGeometry(1.1, .05, .09), pole); arm.position.set(-side * .5, 5.2, 0); const s = glow(c, 2.6), s2 = glow(new T.Color(1, .95, .88), .55); s.position.set(-side * .95, 5.12, 0); s2.position.copy(s.position); s.material.opacity = .5; s.material.fog = s2.material.fog = true; const cone = new T.Mesh(shaftG, shaft(c)); cone.position.copy(s.position); g.add(p, arm, s, s2, cone); road.add(g); lamps.push({ g, x: side * 4.45, y: 5.1, c, s, s2, cone }); }
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const face = new T.ShaderMaterial({ fog: false, uniforms: SU, vertexShader: "varying vec3 w,n;varying vec4 s;void main(){vec4 p=instanceMatrix*vec4(position,1.);vec3 k=vec3(length(instanceMatrix[0]),length(instanceMatrix[1]),length(instanceMatrix[2]));s=vec4((position+.5)*k,instanceMatrix[3].x*3.1+k.y*7.7+k.z*13.);n=normal;w=(modelMatrix*p).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader: `varying vec3 w,n;varying vec4 s;float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
${SKY}
void main(){vec2 u=abs(n.x)>.5?s.zy:s.xy;float id=floor(s.w);vec2 g=vec2(u.x/1.15,(u.y-.9)/1.55),c=floor(g),f=fract(g)-.5;vec2 fw=fwidth(g)*.7;vec2 a=smoothstep(vec2(.27,.31)+fw,vec2(.27,.31)-fw,abs(f));float win=a.x*a.y*step(0.,g.y)*step(abs(n.y),.5);win*=1.-.75*smoothstep(.035,.0,abs(f.x))*step(h(vec2(id,3.)),.7);
  float r=h(c+id),on=step(.86,r),q=h(c*1.7+id+9.);vec3 lit=mix(vec3(1.,.58,.27),mix(vec3(1.,.74,.45),vec3(.62,.78,1.),step(.7,q)),step(.45,q))*(.12+.55*q*q)*(.65+.5*smoothstep(-.3,.3,f.y));
  vec3 wall=vec3(.0060,.0078,.0120)*(.8+.4*h(vec2(id)))*(1.+.9*smoothstep(4.,0.,w.y)*vec3(1.4,1.,.7));vec3 col=mix(wall,mix(vec3(.004,.006,.011),lit,on),win);
  vec3 v=w-cameraPosition;float d=length(v),k=1.-exp(-pow(d*.027,2.));col=mix(col,skyAt(v/d),k);gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const bm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), face, 22), o = new T.Object3D(), blocks = []; bm.frustumCulled = false; road.add(bm);
  for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1; blocks.push({ x: side * (13.6 + rnd() * 2.2), z: -(i >> 1) * LOOP / 11, w: 3.6 + rnd() * 1.3, H: 5.5 + rnd() * 10 }); }
  /* far lights, out of focus */
  const far = []; for (let i = 0; i < 26; i++) { const s = glow(rnd() < .7 ? warm : cold, .5 + rnd() * 1.3); s.position.set((rnd() - .5) * 34, .8 + rnd() * 5, -34 - rnd() * 26); s.material.opacity = .14 + rnd() * .25; s.material.fog = false; scene.add(s); far.push(s); }
  const LN = 12, gm = new T.ShaderMaterial({ transparent: true, defines: { LN }, uniforms: { sky: { value: new T.Color(.024, .039, .078) }, city: { value: 1 }, t: { value: 0 }, dist: { value: 0 }, scanR: { value: 0 }, scanA: { value: 0 }, map: { value: 0 }, thin: { value: 1 }, loud: { value: 0 }, light: { value: 0 }, eye: { value: v3(0, 0, 0) }, drone: { value: v3(0, 0, 0) }, beamP: { value: v3(0, 2, 0) }, beamT: { value: v3(0, 0, 0) }, lampC: { value: lamps.map(l => l.c.clone().multiplyScalar(1.25)) }, lampP: { value: lamps.map(() => v3(0, 0, 0)) } }, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: GROUND });
  const ground = new T.Mesh(new T.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), gm); ground.renderOrder = -5; scene.add(ground); const G = gm.uniforms;

  /* the parked car */
  const cg = new T.Group(); cg.add(car); cg.position.set(2.35, 0, -7.4); cg.rotation.y = Math.PI + .16; scene.add(cg);
  const cm = { paint: { color: [.045, .055, .075], roughness: .25, metalness: .6, clearcoat: 1 }, carglass: { color: [.004, .005, .008], roughness: .06, clearcoat: 1 }, tire: { color: [.012, .012, .013], roughness: .85 }, rim: { color: [.35, .36, .38], roughness: .3, metalness: 1 } }; let tail, heads; const seen = [];
  car.traverse(m => { if (!m.isMesh) return; const n = m.material.name; if (cm[n]) seen.push(m.material = dots(new T.MeshPhysicalMaterial({ ...cm[n], color: new T.Color(...cm[n].color), side: T.DoubleSide }), 26)); else { m.material = new T.MeshStandardMaterial({ color: 0, emissive: n === "tail" ? new T.Color(1, .05, .03) : new T.Color(.85, .93, 1), emissiveIntensity: 1, side: T.DoubleSide }); if (n === "tail") tail = m.material; else heads = m.material; } });
  const tg = glow(new T.Color(1, .10, .06), 2.6, .8); tg.position.set(0, .8, -2.25); cg.add(tg);

  /* home, for the hand-off */
  const home = new T.Group(); home.position.set(-7.2, 0, -4.2); home.rotation.y = .3; scene.add(home); // the house
  const wall = dots(new T.MeshStandardMaterial({ color: 0x121a28, roughness: .85 }), 6), top = dots(new T.MeshStandardMaterial({ color: 0x0c121c, roughness: .8, flatShading: true }), 6), lit = new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.0, .5) });
  { const w = new T.Mesh(new T.BoxGeometry(6, 2.8, 4.6), wall); w.position.y = 1.4; const roof = new T.Mesh(new T.CylinderGeometry(3.0, 3.0, 6.7, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), top); roof.scale.set(1, .42, .98); roof.position.y = 3.42; home.add(w, roof); for (const [x, z, ry, ww, hh] of [[3.01, .9, Math.PI / 2, 1.1, 1.1], [3.01, -1.1, Math.PI / 2, .85, 2], [-1.4, 2.31, 0, 1.5, 1.1], [1.3, 2.31, 0, 1.2, 1.1]]) { const p = new T.Mesh(new T.PlaneGeometry(ww, hh), lit); p.position.set(x, hh > 1.5 ? 1 : 1.45, z); p.rotation.y = ry; home.add(p); } const pg = glow(warm, 5); pg.position.set(3.6, 1.4, .4); pg.material.opacity = .35; home.add(pg); }
  const mates = [0, 1].map(() => { const g = new T.Group(); g.add(body.clone(true)); g.scale.setScalar(.9 * PS * 3.2); scene.add(g); return g; });
  const arcs = [[v3(-7.2, 5.6, -4.2), v3(0, 2.4, .6)], [v3(0, 2.4, .6), v3(2.35, 1.75, -7.2)]].map(([a, b], i) => { const m = a.clone().lerp(b, .5); m.y += 2.4; const pts = []; for (let k = 0; k < 46; k++) { const t = k / 45; pts.push(v3(0, 0, 0).addScaledVector(a, (1 - t) ** 2).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(b, t * t)); } return pts.map((p, k) => { const s = glow(new T.Color(.42, .66, 1), .52); s.position.copy(p); s.userData = { k: k / 45, i }; scene.add(s); return s; }); }).flat();

  /* the second drone, and the line of light that passes the watch across */
  const wing = new T.Group(); wing.add(body.clone(true)); wing.scale.setScalar(.9 * PS); wing.visible = false; scene.add(wing); const pos2 = v3(-3.4, 3.6, -2.5), vel2 = v3(0, 0, 0), e3 = v3(0, 0, 0);
  const relay = [...Array(22)].map(() => { const s = glow(new T.Color(.42, .68, 1), .10); s.visible = false; scene.add(s); return s; });

  /* ---------- time ---------- */
  let want = opt.beat ?? 0, raw = want, began = -1, clock = 0, dist = 0, phase = 0, spin = 0, amt = 1, q = 1, slow = 0, frames = 0, last = 0, raf = 0, dead = false, W = 0, Hh = 0;
  const pos = v3(0, 1.2, .3), vel = v3(0, 0, 0), look = v3(0, 1, 3), tmp = v3(0, 0, 0), tmp2 = v3(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), camP = v3(0, 0, 0), camT = v3(0, 0, 0), ptr = [0, 0], pt = [0, 0];
  const q0 = new T.Quaternion(Math.SQRT1_2, 0, 0, Math.SQRT1_2); // folded flat against the wearer's back
  const onMove = ev => { if (ev.pointerType !== "touch") { pt[0] = ev.clientX / innerWidth - .5; pt[1] = ev.clientY / innerHeight - .5; } }; addEventListener("pointermove", onMove, { passive: true });
  const tune = pace(v => { q = v; size(); }, .45);
  const size = () => { W = cv.clientWidth; Hh = cv.clientHeight; r.setPixelRatio(opt.ratio || Math.min(devicePixelRatio, W < 800 ? 2 : 1.75) * q); r.setSize(W, Hh, false); };
  const frame = (dt, quiet) => {
    raw += (want - raw) * (1 - Math.exp(-dt * 5.2)); if (Math.abs(want - raw) < .0004) raw = want; clock += dt;
    const b = old(raw), sw = swarm(raw); if (sw < .01) began = clock; const u9 = (clock - began) % 10, pass = sm(3.2, 4.9, u9) * (1 - sm(8.2, 9.6, u9)); // two drones: side by side, then one takes over
    const wa = mix(WALK(b), 1, sw); amt += (wa - amt) * (1 - Math.exp(-dt * 6)); const sp = 1.15 * amt; dist += sp * dt; phase += sp * dt * 2 * Math.PI / 1.36;
    /* walk cycle, melting into a quiet stand */
    const leg = (n, f) => { const h = .44 * S(f) + .04, k = .10 + .95 * Math.pow(Math.max(0, C(f + .30)), 1.6); turn("thigh" + n, h * amt + .015 * S(clock * .8), 0, 0); turn("shin" + n, -k * amt - .02, 0, 0); turn("foot" + n, (k * .35 - h * .45 + .08) * amt, 0, 0); };
    leg("L", phase); leg("R", phase + Math.PI);
    const breathe = S(clock * 1.5) * .012, tw = .07 * S(phase) * amt; turn("hips", -.02 * amt, -tw, 0); turn("spine", -.035 * amt + breathe, tw * 1.2, 0); turn("chest", breathe, tw * .8, 0);
    const hd = HEAD(b); turn("neck", .02, hd * .35, 0); turn("head", .03 - .10 * Math.abs(hd), hd * .65, 0);
    for (const [n, f, sx] of [["L", phase + Math.PI, 1], ["R", phase, -1]]) { turn("uparm" + n, .46 * S(f) * amt + .02, 0, -.05 * sx); turn("foarm" + n, (.34 + .22 * S(f)) * amt + .16, 0, 0); turn("hand" + n, .1, 0, 0); }
    const bob = .020 * C(phase * 2) * amt; person.position.y = bob - .012 * amt; carry.position.y = 1.205 + bob * .9 + breathe * .3; carry.rotation.set(-.035 * amt, tw * .5, .012 * S(phase) * amt);
    /* pack */
    const od = DOOR(b), da = od * 118 * rad; D.door[0].rotation.y = da; D.door[1].rotation.y = -da; bay.intensity = od * .5;
    /* drone */
    const out = OUT(b), op = OPEN(b), air = sm(.75, 1, op) * out, loud = LOUD(b) * (1 - sm(8.40, 8.66, raw)); carry.updateWorldMatrix(true, false);
    tmp.set(0, 0, -.10).applyMatrix4(carry.matrixWorld); const F = FLY(b), k = clock;
    if (sw > 0) { const weave = 1 - pass; const A = [mix(.62 * C(k * .9) , 1.75, pass), mix(2.34 + .12 * S(k * .9), 3.05, pass), mix(-.45 + .34 * S(k * .9), -1.5, pass)]; for (let i = 0; i < 3; i++) F[i] = mix(F[i], A[i], sw);
      const Z = [mix(-.62 * C(k * .9), .10, pass), mix(2.40 - .12 * S(k * .9), 2.12, pass), mix(-.45 - .34 * S(k * .9), -.55, pass)]; tmp2.set(mix(-3.4, Z[0], sw), mix(3.6, Z[1], sw), mix(-2.5, Z[2], sw)); if (!wing.visible) pos2.copy(tmp2);
      const m = 1 - Math.exp(-dt * 4.5); vel2.copy(tmp2).sub(pos2).multiplyScalar(m / Math.max(dt, .001)); pos2.addScaledVector(tmp2.sub(pos2), m); wing.position.copy(pos2); const yaw = Math.atan2(-pos2.x, .7 - pos2.z), g = vel2; e.set(clamp(.22 + g.z * .2, -.4, .5), yaw, clamp(-g.x * .24, -.5, .5), "YXZ"); wing.quaternion.setFromEuler(e); }
    wing.visible = sw > .01;
    tmp2.set(F[0] + air * (.045 * S(k * .9) + .02 * S(k * 2.3)), F[1] + air * (.035 * S(k * 1.35) + .012 * S(k * 3.1)), F[2] + air * .035 * C(k * .77)); tmp.lerp(tmp2, out);
    const stick = mix(40, 5.5, sm(.5, 1, out)), a = 1 - Math.exp(-dt * stick); vel.copy(tmp).sub(pos).multiplyScalar(a / Math.max(dt, .001)); pos.addScaledVector(tmp.sub(pos), a);
    const L = LOOK(b).map((n, i) => mix(n, [0, 1.62, .7][i], sw)); tmp.set(L[0] + pt[0] * air * 1.2, L[1] - pt[1] * air * .6, L[2]); look.lerp(tmp, 1 - Math.exp(-dt * 4.5));
    fly.position.copy(pos); tmp.copy(look).sub(pos); const yaw = Math.atan2(tmp.x, tmp.z), pit = Math.atan2(-tmp.y, Math.hypot(tmp.x, tmp.z)) * .75; e.set(clamp(pit, -.5, .7), yaw, 0, "YXZ"); qa.setFromEuler(e);
    /* leaning into the direction of travel, in the drone's own frame */
    tmp.copy(vel).applyQuaternion(qb.copy(qa).invert()); e.set(clamp(tmp.z * .20, -.4, .4) + .02 * S(k * 1.7), 0, clamp(-tmp.x * .22, -.45, .45) + .02 * S(k * 1.1), "YXZ"); qa.multiply(qb.setFromEuler(e));
    carry.getWorldQuaternion(qc); qc.multiply(q0); fly.quaternion.copy(qc).slerp(qa, sm(.15, 1, out) * sm(0, .7, Math.max(op, out * .6)));
    D.hinge.forEach((h, i) => { const sx = i < 2 ? 1 : -1, f = clamp((1 - op) * 1.35 - (sx > 0 ? 0 : .35)), c = f * f * (3 - 2 * f); h.rotation.z = -(-6 * (1 - c) - c * 180) * rad * sx; });
    const sv = sm(.7, 1, op) * out; spin += dt * 26 * sv; D.prop.forEach((p, i) => { p.rotation.y = spin * (i % 2 ^ (i > 1) ? -1 : 1); }); D.spinning(sv);
    const talk = sm(5.7, 6, b) * (1 - sm(6.4, 6.6, b)), pulse = talk * (.5 + .5 * S(k * 9) * S(k * 3.7)); D.led.emissiveIntensity = mix(2.2, 6.5, out) * (1 + pulse * .9); D.eye.material.opacity = (.05 + .45 * out) * (1 + pulse); near.position.copy(pos); near.intensity = .22 * out * (1 + pulse * 2);
    /* lights */
    const Bt = BEAM(b).map((n, i) => mix(n, [0, 0, -.25][i], sw)), li = mix(LIGHT(b), .95 * (1 - .75 * S(Math.PI * pass)), sw); D.lamp.emissiveIntensity = 14 * li; tmp.set(0, -.262, .55).multiplyScalar(1).applyMatrix4(fly.matrixWorld.compose(fly.position, fly.quaternion, fly.scale)); tmp2.set(Bt[0], Bt[1], Bt[2]); if (sw > 0) tmp.lerp(e3.copy(wing.position).setY(wing.position.y - .06), sm(.35, .65, pass) * sw);
    torch.position.copy(tmp); torch.target.position.copy(tmp2); torch.intensity = li * 26; G.beamP.value.copy(tmp); G.beamT.value.copy(tmp2); G.light.value = li;
    const bl = Math.max(.6, tmp.distanceTo(tmp2)); cone.position.copy(tmp); cone.quaternion.setFromUnitVectors(v3(0, -1, 0), tmp2.clone().sub(tmp).normalize()); cone.scale.set(bl * .33, bl, bl * .33); coneM.uniforms.a.value = li * .42; cone.visible = li > .01;
    const beatOn = loud * (sm(-.2, .5, S(k * 9))), red = S(k * 4.5) > 0; alarm.position.copy(pos).y -= .15; alarm.color.setRGB(red ? 1 : .8, red ? .12 : .9, red ? .08 : 1); alarm.intensity = beatOn * 16; flash.position.copy(pos); flash.scale.setScalar(1.1 + 2.6 * beatOn); flash.material.color.copy(alarm.color); flash.material.opacity = beatOn * .85;
    /* being seen: a line of light runs down the body and leaves its measurements */
    const sc = SCAN(b), u = skin.material.uniforms_; u.amt.value = sc; u.band.value = 1.9 - 2.0 * clamp((b - 3.72) / .42); G.scanA.value = Math.max(sc * .9, air * .10); G.scanR.value = (k * 2.6) % 9; G.drone.value.copy(pos);
    /* street */
    G.t.value = k; G.dist.value = -dist % 1000; G.loud.value = loud;
    const city = CITY(b); G.city.value = city; lamps.forEach((l, i) => { let z = -i * LOOP / 12 + dist; z = ((z - 14) % LOOP + LOOP) % LOOP - LOOP + 14; l.g.position.z = z; G.lampP.value[i].set(l.x, l.y, z); const fade = clamp((z + LOOP - 14) / 9); G.lampC.value[i].copy(l.c).multiplyScalar(1.25 * fade); l.s.material.opacity = .5 * fade; l.s2.material.opacity = fade; l.cone.material.uniforms.a.value = .17 * fade; l.g.scale.y = Math.max(.001, city); l.g.visible = city > .02; G.lampC.value[i].multiplyScalar(.35 + .65 * city); });
    bm.visible = city > .01; blocks.forEach((B, i) => { let z = B.z + dist; z = ((z - 14) % LOOP + LOOP) % LOOP - LOOP + 14; o.position.set(B.x, B.H * city / 2, z); o.scale.set(6, B.H * Math.max(.001, city), B.w); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); }); bm.instanceMatrix.needsUpdate = true;
    /* car, home, the others */
    relay.forEach((s, i) => { const w = sw * S(Math.PI * clamp((u9 - 2.9) / 2.2)), t = i / 21, q9 = Math.abs(t - ((k * .7) % 1.3)); s.visible = w > .01; if (s.visible) { s.position.copy(pos).lerp(pos2, t); s.position.y += .16 * S(Math.PI * t); s.material.opacity = w * (.25 + .75 * Math.exp(-q9 * q9 * 120)); } });
    const ca = CAR(b) * (1 - sw); cg.visible = ca > .01; cg.position.z = mix(-15, -7.4, sm(0, 1, ca)); const blink = b > 6.85 && b < 7.6 ? (S(k * 6) > .55 ? 1 : 0) : 0; tail.emissiveIntensity = .5 + 7 * blink; heads.emissiveIntensity = .5 + 8 * blink; tg.material.opacity = .12 + .6 * blink;
    const ho = HOME(b); home.visible = ho > .01; home.scale.setScalar(Math.max(.001, ho)); mates[0].visible = mates[1].visible = ho > .01; mates[0].position.set(-6.4 + .25 * S(k * .6), 5.7 + .12 * S(k * 1.2), -3.2 + .3 * C(k * .5)); mates[0].rotation.y = .7 + .3 * S(k * .3); mates[1].position.set(2.3, 1.62, -7.2); mates[1].rotation.y = .16; for (const m of seen) { m.uniforms_.amt.value = Math.max(ho * .55, sm(6.7, 6.95, b) * (1 - sm(7.35, 7.6, b)) * .8); m.uniforms_.band.value = -1; } for (const m of [wall, top]) { m.uniforms_.amt.value = ho * .42; m.uniforms_.band.value = -1; } G.map.value = ho; for (const m of mates) m.scale.setScalar(.9 * PS * 3.2 * Math.max(.001, ho)); fly.scale.setScalar(.9 * PS * (1 + 2.2 * ho));
    for (const s of arcs) { const w = (k * .32 - s.userData.i * .5) % 1.5, dd = Math.abs(s.userData.k - w); s.visible = ho > .02; s.material.opacity = ho * (.30 + .70 * Math.exp(-dd * dd * 260)); }
    /* camera */
    ptr[0] += (pt[0] - ptr[0]) * (1 - Math.exp(-dt * 3)); ptr[1] += (pt[1] - ptr[1]) * (1 - Math.exp(-dt * 3));
    const P = CAM(b).map((n, i) => mix(n, [-2.5, 1.25, 2.9][i], sw)), E = EYE(b).map((n, i) => mix(n, [.05, 1.62, -.25][i], sw)), tall = W / Hh < .85; camT.set(...E); if (tall) camT.add(tmp.set(...SHIFT(b))); camP.set(...P).sub(tmp.set(...E)); const rr = camP.length(); const far = tall ? Math.max(1.1, mix(NEED(b), 2.15, sw) / (.87 * W / Hh) / rr) : 1; camP.multiplyScalar(far); G.thin.value = mix(1, 1 / far, G.map.value); /* on a tall screen the map is seen from further off, so the haze thins to match */ camP.applyAxisAngle(v3(0, 1, 0), -ptr[0] * .22 + .018 * S(k * .4)); camP.y += ptr[1] * .12 * rr + .008 * S(k * .7); cam.position.copy(camP.add(camT)); if (tall) cam.position.x -= 1.75 * sm(6.5, 7, b) * (1 - sm(7.35, 7.8, b)); cam.position.y = Math.max(.25, cam.position.y); cam.lookAt(camT); G.eye.value.copy(cam.position); dome.position.set(cam.position.x, 0, cam.position.z);
    cam.fov = tall ? 47 : 36; cam.aspect = W / Hh; if (tall) cam.setViewOffset(W, Hh, 0, Hh * .13, W, Hh); else cam.setViewOffset(W, Hh, -W * .15, 0, W, Hh); cam.updateProjectionMatrix();
    if (!quiet) r.render(scene, cam);
  };
  const loop = now => {
    raf = 0; if (dead) return; if (!cv.clientWidth) { last = 0; return; } raf = requestAnimationFrame(loop);
    const R = cv.getBoundingClientRect(); if (R.bottom < 0 || R.top > innerHeight) { last = 0; return; }
    if (cv.clientWidth !== W || cv.clientHeight !== Hh) size();
    const real = last ? now - last : 0, dt = last ? Math.min(.05, real / 1000) : .016; last = now; frame(dt); opt.said?.(raw); cv.classList.add("live");
    if (tune(real) === "dead") { dead = true; opt.fail?.(); }
  };
  const api = { opt, set beat(x) { want = x; }, get beat() { return raw; }, jump(x, n = 60) { want = raw = x; for (let i = 0; i < n; i++) frame(.05, i < n - 1); opt.said?.(raw); }, step(dt, quiet) { frame(dt, quiet); opt.said?.(raw); }, stop() { cancelAnimationFrame(raf); raf = 0; dead = true; }, wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }, frame, size,
    free() { api.stop(); removeEventListener("pointermove", onMove); release(r); } };
  size(); await ready(r, scene, cam); api.wake(); return api;
};
