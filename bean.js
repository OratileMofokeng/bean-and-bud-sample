// The bean and the bud, drawn in particles. One object that follows the page from section to section.
import * as THREE from 'three';

const BB = window.BB, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, SMALL = innerWidth < 760;
const cv = document.getElementById('gl'), halo = document.getElementById('halo'), root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t), span = (x, a, b) => ease(clamp((x - a) / (b - a)));

const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.75 : 2));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60); cam.position.z = 12;
/* ---------- textures ---------- */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = ease(x - i), g = ease(y - j); return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
/* ---------- bean: two halves split along the S crease ---------- */
const LEN = 1.16, seam = y => .085 * Math.sin(y * 2.7) * Math.sqrt(Math.max(0, 1 - (y / LEN) ** 2));
const C = h => new THREE.Color(h), tmp = new THREE.Color();
function grid(nu, nv, fn) {
  const pos = [], col = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = fn(i / nu, j / nv); pos.push(p.x, p.y, p.z); col.push(p.c.r, p.c.g, p.c.b); uv.push(j / nv, i / nu); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const roast = C('#b0622c'), dark = C('#4a2110'), chaff = C('#ffdba6');
function surf(t, v, sgn) {
  const th = Math.PI * t, y = Math.cos(th) * LEN, s = Math.sin(th), ph = Math.PI * v;
  const lip = Math.exp(-((ph / .2) ** 2)), front = Math.cos(ph) > 0;
  const wob = 1 + (vnoise(t * 5 + sgn * 9, v * 4) - .5) * .05;
  return { x: seam(y) + sgn * Math.sin(ph) * s * .86 * wob, y, z: Math.cos(ph) * s * (front ? .5 : .66) * wob - lip * .2 * s, lip };
}
const shell = sgn => grid(150, 110, (t, v) => { const p = surf(t, v, sgn); p.c = tmp.clone().copy(roast).lerp(dark, vnoise(t * 9, v * 7 + sgn * 5) * .75).lerp(chaff, clamp((p.lip - .5) / .35) * .95); return p; });
/* ---------- leaf: seven serrated leaflets that unfold ---------- */
const g1 = C('#2e6a22'), g2 = C('#83bd45'), g3 = C('#efffb4');
function leaflet(L) {
  const teeth = Math.round(8 + L * 6);
  return grid(140, 14, (t, j) => {
    const s = j * 2 - 1, a = Math.abs(s), saw = (t * teeth) % 1;
    const w = L * .135 * Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .85) * (1 + (a > .8 ? .24 : .05) * (saw - .4)) + .006;
    const y = t * L + a * w * .42 - (a > .8 ? .02 * saw : 0);
    const vein = Math.pow(Math.abs(Math.sin((t * teeth - a * .55) * Math.PI)), 18) * (1 - a * .5);
    return { x: s * w, y, z: a * w * .5 - .2 * t * t * L + vein * .008, c: tmp.clone().copy(g1).lerp(g2, .25 + .55 * a + .2 * t).lerp(g3, clamp(Math.exp(-((a / .09) ** 2)) * .85 + vein * .35)) };
  });
}
const leaves = [[0, 1.62], [-.56, 1.4], [.56, 1.4], [-1.12, 1.06], [1.12, 1.06], [-1.82, .62], [1.82, .62]].map(([a, L], i) => leaflet(L).rotateZ(-a).translate(0, -.46, .03 * (3 - i)));
const stem = new THREE.CylinderGeometry(.022, .036, .72, 24, 40).translate(0, -.8, 0); { const n = stem.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) g2.toArray(c, i * 3); stem.setAttribute('color', new THREE.BufferAttribute(c, 3)); }

/* ---------- particles: even cover over both surfaces, matched top to top so one pours into the other ---------- */
const N = SMALL ? 70000 : 190000;
function sample(geos) {
  const tris = []; let tot = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  geos.forEach(g => { const P = g.attributes.position, I = g.index.array; for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); tot += b.cross(c).length(); tris.push([g, I[i], I[i + 1], I[i + 2], tot]); } });
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3); let k = 0;
  for (let i = 0; i < N; i++) { const w = (i + Math.random()) / N * tot; while (k < tris.length - 1 && tris[k][4] < w) k++; const [g, x, y, z] = tris[k]; let r = Math.random(), s = Math.random(); if (r + s > 1) { r = 1 - r; s = 1 - s; } const q = 1 - r - s;
    for (const [src, out] of [['position', pos], ['normal', nor], ['color', col]]) { const A = g.attributes[src].array; for (let m = 0; m < 3; m++) out[i * 3 + m] = A[x * 3 + m] * q + A[y * 3 + m] * r + A[z * 3 + m] * s; } }
  const order = Array.from({ length: N }, (_, i) => i), key = Float32Array.from(order, i => pos[i * 3 + 1] + Math.random() * .12); order.sort((i, j) => key[j] - key[i]);
  const sorted = A => { const o = new Float32Array(N * 3); order.forEach((s, d) => { o[d * 3] = A[s * 3]; o[d * 3 + 1] = A[s * 3 + 1]; o[d * 3 + 2] = A[s * 3 + 2]; }); return o; };
  return [sorted(pos), sorted(nor), sorted(col)];
}
const [p1, n1, k1] = sample([shell(-1), shell(1)]), [p2, n2, k2] = sample([...leaves, stem]);
for (let i = 0; i < N * 3; i += 3) if (p1[i] * n1[i] + p1[i + 1] * n1[i + 1] + p1[i + 2] * n1[i + 2] < 0) { n1[i] *= -1; n1[i + 1] *= -1; n1[i + 2] *= -1; } // bean faces all point outwards
const geo = new THREE.BufferGeometry(), at = (n, a, s = 3) => geo.setAttribute(n, new THREE.BufferAttribute(a, s));
at('position', p1); at('n1', n1); at('k1', k1); at('p2', p2); at('n2', n2); at('k2', k2);
const rnd = new Float32Array(N * 2); for (let i = 0; i < N; i++) { rnd[i * 2] = Math.random(); rnd[i * 2 + 1] = i / N; } at('aR', rnd, 2);
const U = { uO: { value: 0 }, uT: { value: 0 }, uForm: { value: CALM ? 1 : 0 }, uPx: { value: 2 }, uTrail: { value: 0 }, uRim: { value: new THREE.Color() } };
const cloud = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true,
  vertexShader: `attribute vec3 n1,k1,p2,n2,k2; attribute vec2 aR; uniform float uO,uT,uForm,uPx,uTrail; uniform vec3 uRim; varying vec3 vC; varying float vA;
  vec3 flow(vec3 p){ return vec3(sin(p.y*3.1+uT*.7)+cos(p.z*4.3-uT*.5), sin(p.z*2.7+uT*.6)+cos(p.x*3.7+uT*.4), sin(p.x*3.3-uT*.6)+cos(p.y*2.9+uT*.5))*.5; }
  vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
  void main(){
    float r=aR.x, r2=fract(r*91.7), d=aR.y*.52+r2*.1;             // the top leaves first, the foot last
    float e=smoothstep(d,d+.38,uO), fly=sin(e*3.14159);
    vec3 p=mix(position,p2,e), n=normalize(mix(n1,n2,e)+.0001);
    p.xz=rot(p.xz,fly*(1.1+r*1.5)); p.xz*=1.+fly*(.18+r*.5); p+=flow(p*1.3+r*2.)*fly*.2;
    float loose=step(.94,r2);                                     // a little dust that never quite settles
    p+=n*(.006*sin(uT*1.4+r*40.)+loose*(.03+.26*pow(fract(r*17.),2.))*(1.+.4*sin(uT*.8+r*30.)))+flow(p*2.+r*6.)*loose*.06;
    float f=smoothstep(r*.45,r*.45+.55,uForm); vec3 away=normalize(position+vec3(r-.5,r2-.5,fract(r*37.)-.5)*1.6)*(2.4+r*2.2); away.xz=rot(away.xz,(1.-f)*2.2);
    p=mix(away,p,f); p.xz=rot(p.xz,-uTrail*r*r);
    vec4 w=modelMatrix*vec4(p,1.); vec3 N=normalize(mat3(modelMatrix)*n), V=normalize(cameraPosition-w.xyz);
    float face=dot(N,V), leafy=e; N*=mix(1.,sign(face),leafy); float fc=mix(face,abs(face),leafy);
    vec3 L=normalize(vec3(-.5,.65,.75)), L2=normalize(vec3(.85,.25,-.35)), H=normalize(L+V);
    float dif=max(dot(N,L),0.), spec=pow(max(dot(N,H),0.),26.)*mix(.5,.28,leafy), rim=pow(1.-clamp(fc,0.,1.),2.6)*max(dot(N,L2)+.45,0.);
    vec3 c=mix(k1,k2,e)*(.2+mix(2.1,1.25,leafy)*dif)*(.4+r*r*1.5); c+=vec3(1.,.78,.52)*spec*(.5+r*.8)+uRim*rim*.85;
    c+=uRim*(fly*.55+loose*.5)+vec3(1.,.92,.75)*step(.992,fract(r*53.))*.45*(.6+.4*sin(uT*2.+r*60.));
    float front=max(smoothstep(-.12,.16,fc),max(fly,loose)); vC=c; vA=mix(.0,1.,front)*mix(.0,1.,smoothstep(0.,.25,f));
    vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; gl_PointSize=uPx*(.62+r*.75+step(.992,fract(r*53.))*.9)*(12./-mv.z)*mix(1.,.8,fly); if(vA<.02)gl_Position=vec4(9.);
  }`,
  fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.32,d)*vA; if(a<.25)discard; gl_FragColor=vec4(vC,a);
  #include <colorspace_fragment>
  }` }));
cloud.frustumCulled = false; const obj = new THREE.Group(); obj.add(cloud); scene.add(obj);
/* ---------- follow the page ---------- */
const A = Object.fromEntries([...document.querySelectorAll('[data-obj]')].map(e => [e.dataset.obj, e]));
let W = 0, H = 0, vh = 0;
function size() { if (cv.clientWidth === W && cv.clientHeight === H) return; W = cv.clientWidth; H = cv.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); vh = 2 * 12 * Math.tan(cam.fov * Math.PI / 360); }
const box = k => { const r = A[k].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width, k }; };
function where() {
  const f = box('foot'); if (f.y - f.s < H) return { ...f, o: BB.foot };
  const h = box('hero'), a = box('about'), m = box('mood'), mid = H / 2, seg = (p, q) => {
    const start = Math.min(mid, p.y + scrollY), t = clamp((start - p.y) / Math.max(1, q.y - p.y - (mid - start))), e = ease(t);
    return { x: mix(p.x, q.x, ease(clamp(t * 1.7))), y: mix(p.y, q.y, e), s: mix(p.s, q.s, e), o: mix(BB[p.k], BB[q.k], e), k: e < .5 ? p.k : q.k };
  };
  let r;
  if (innerWidth <= 980) { // one column: sit in its own space and hand over by shrinking, never crossing the text
    const l = [h, a, m].map(q => ({ ...q, d: Math.abs(q.y - mid) })).sort((p, q) => p.d - q.d); r = l[0]; r.o = BB[r.k]; r.s *= span(l[1].d - l[0].d, 0, H * .3);
  } else r = a.y > mid ? seg(h, a) : seg(a, m);
  if (m.y < m.s * .1) r.o = BB.mood >= .5 ? 1 : 0; // past the dial, the page settles into the mood you chose
  return r;
}

/* drag to spin, tap to open */
let spin = 0, tilt = 0, vs = 0, vt = 0, drag = null, mx = 0, my = 0;
Object.entries(A).forEach(([k, el]) => {
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0, t: performance.now() }; el.setPointerCapture(e.pointerId); if (k === 'hero') BB.auto = false; });
  el.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); vs = dx * .011; vt = dy * .006; spin += vs; tilt = clamp(tilt + vt, -.8, .8); });
  const up = e => { if (!drag) return; const tap = e.type === 'pointerup' && drag.m < 8 && performance.now() - drag.t < 400; drag = null; if (!tap) return;
    if (k === 'hero') document.querySelector(`[data-open="${BB.hero ? 0 : 1}"]`).click(); else if (k === 'foot') BB.foot = BB.foot ? 0 : 1; else if (k === 'mood') document.querySelector(`#stops button:nth-child(${BB.mood > .5 ? 1 : 4})`).click(); else vs = .16; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });

const beanRim = C('#ff9a4a'), budRim = C('#cfe86a'), c1 = [240, 168, 104], c2 = [185, 214, 118];
let hx = innerWidth * .7, hyy = innerHeight / 2, o = 0, lastO = -1, lastA = '', shown = true, wild = 0, ly = scrollY; const clock = new THREE.Timer();
function frame() {
  requestAnimationFrame(frame); if (document.hidden) return; clock.update(); const t = clock.getElapsed(), dt = Math.min(.05, clock.getDelta());
  size(); const p = where();
  o += (p.o - o) * (1 - Math.exp(-dt * (p.k === 'mood' ? 9 : 3.4))); if (Math.abs(p.o - o) < .0008) o = p.o;
  if (o !== lastO) { // the whole page changes colour with it
    if (Math.abs(o - lastO) > .004 || o === p.o) { lastO = o; root.style.setProperty('--open', span(o, .15, .75).toFixed(3)); }
    const a = `rgb(${c1.map((c, i) => Math.round(mix(c, c2[i], Math.round(o * 12) / 12))).join(',')})`; if (a !== lastA) { lastA = a; root.style.setProperty('--acc', a); }
  }
  const on = p.y > -Math.max(200, p.s) && p.y < H + Math.max(200, p.s); if (!on) { if (shown) { R.clear(); shown = false; } return; } shown = true;
  hx += (p.x - hx) * .2; hyy += (p.y - hyy) * .2; halo.style.transform = `translate3d(${hx.toFixed(1)}px,${hyy.toFixed(1)}px,0)`;
  if (!drag) { spin += vs; vs *= Math.exp(-dt * 2.6); tilt += vt; vt *= .9; tilt *= Math.exp(-dt * 1.6); if (Math.abs(vs) < .004) { const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2; spin += (home - spin) * (1 - Math.exp(-dt * 1.6)); } }
  wild += (clamp((scrollY - ly) * .012, -.5, .5) - wild) * .08; ly = scrollY;
  const sway = CALM ? 0 : 1, u = Math.max(1, p.s) / H * vh / 2.75;
  obj.position.set((p.x / W - .5) * vh * cam.aspect, (.5 - p.y / H) * vh + Math.sin(t * .9) * .03 * sway * u, 0); obj.scale.setScalar(u); U.uPx.value = R.getPixelRatio() * clamp(p.s / 560, .62, 1.15) * (SMALL ? 1.8 : 1.42);
  obj.rotation.set(mix(-.16, .08, o) + tilt + my * .16 * sway + wild, mix(.42, 0, o) + Math.sin(t * .5) * .2 * sway + spin + mx * .35 * sway, mix(.42, 0, o) + Math.sin(t * .37) * .03 * sway);
  U.uRim.value.copy(beanRim).lerp(budRim, o); U.uO.value = o; U.uT.value = CALM ? 0 : t; if (window.__entered) U.uForm.value += (1.02 - U.uForm.value) * (1 - Math.exp(-dt * 1.5)); U.uTrail.value += (clamp(vs * 5, -.9, .9) - U.uTrail.value) * .12; R.render(scene, cam);
}
frame();
Object.assign(window, { __bean: { renderer: R, scene, U, N } });
