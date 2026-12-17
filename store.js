// A small architectural model of the store. The time slider moves the sun and switches the lights.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ST = window.ST, stage = document.getElementById('stage'), cv = document.getElementById('model'), pins = [...document.querySelectorAll('.pin')];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, SMALL = innerWidth < 760;
let started = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !started) { started = true; ob.disconnect(); build(); } }, { rootMargin: '700px' }).observe(stage);

function build() {
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.6 : 2));
  R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.5; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 1, 120);
  const M = (c, r = .85, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
  const mat = { base: M('#d9b68d'), plaster: M('#f0dcc0'), floor: M('#b98558', .6), wood: M('#7a4526', .6), dark: M('#2d1a12', .6), road: M('#4a3d38', .95), line: M('#f0dcc0'), green: M('#7d9160'), green2: M('#5f774a'), clay: M('#b56a3f'), cream: M('#f6ead6', .6), metal: M('#cfc6bb', .28, { metalness: .9 }), glass: M('#ffd9a0', .2, { transparent: true, opacity: .28 }) };
  const glow = (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .5 });
  const lamp = glow('#ffc37a', 1), hatch = glow('#ffcf8f', 2), strip = glow('#d9ef9a', 1);
  const add = (g, m, x, y, z, p = S) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const box = (w, h, d, m, x, y, z, r = .05, p = S) => add(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, p);
  const cyl = (r1, r2, h, m, x, y, z, p = S, n = 28) => add(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y + h / 2, z, p);

  // ground, road
  box(13.4, .5, 9.6, mat.base, .4, -.5, 0, .22); box(2.3, .04, 9.6, mat.road, 4.75, 0, 0, 0);
  for (let i = 0; i < 6; i++) box(.07, .015, .7, mat.line, 5.75, .04, -4 + i * 1.6, 0);
  // shell: floor, back wall, left wall, right wall with the window
  box(7.2, .12, 5.6, mat.floor, -.4, 0, -.5, .03); box(7.2, 2.7, .18, mat.plaster, -.4, .12, -3.3, .02); box(.18, 2.7, 5.6, mat.plaster, -4, .12, -.5, .02);
  box(.18, 1.05, 5.6, mat.plaster, 3.2, .12, -.5, .02); box(.18, .5, 5.6, mat.plaster, 3.2, 2.32, -.5, .02); box(.18, 1.2, 2.4, mat.plaster, 3.2, 1.15, -2.1, 0); box(.18, 1.2, 1.15, mat.plaster, 3.2, 1.15, 1.72, 0);
  box(.5, .08, 2.1, mat.wood, 3.3, 1.12, .12, .03); box(.04, 1.1, 1.95, hatch, 3.12, 1.2, .12, 0); const aw = box(1.15, .07, 2.4, mat.clay, 3.75, 2.36, .12, .03); aw.rotation.z = -.16;
  for (let i = 0; i < 9; i++) box(.02, 2.5, .05, mat.wood, -3.88, .15, -2.9 + i * .55, 0); // wall slats
  // coffee bar
  box(2.9, .95, .75, mat.wood, -2.2, .12, -1.55, .05); box(3.05, .08, .9, mat.cream, -2.2, 1.07, -1.55, .03);
  box(.95, .5, .5, mat.metal, -2.7, 1.15, -1.6, .08); box(.8, .12, .45, mat.dark, -2.7, 1.65, -1.6, .04); [-.22, .22].forEach(x => cyl(.05, .05, .16, mat.dark, -2.7 + x, 1.22, -1.3));
  cyl(.16, .1, .34, mat.glass, -1.85, 1.35, -1.65); box(.22, .22, .24, mat.dark, -1.85, 1.15, -1.65, .04); [0, 1, 2].forEach(i => cyl(.075, .055, .1, mat.cream, -1.45 + i * .2, 1.15, -1.45));
  box(2.7, .05, .28, mat.wood, -2.2, 1.75, -3.08, .01); [0, 1, 2, 3, 4, 5].forEach(i => cyl(.08, .06, .14, i % 2 ? mat.cream : mat.clay, -3.3 + i * .42, 1.8, -3.06));
  [-3, -2.2, -1.4].forEach(x => { cyl(.01, .01, .9, mat.dark, x, 2.35, -1.5); add(new THREE.SphereGeometry(.13, 20, 14), lamp, x, 2.28, -1.5).castShadow = false; });
  // wellness shelf
  const jar = new THREE.CylinderGeometry(.095, .095, .24, 18), jm = [mat.green, mat.clay, mat.cream, mat.green2];
  box(2.7, 2.2, .1, mat.dark, 1.35, .25, -3.16, .03); for (let r = 0; r < 4; r++) { box(2.6, .05, .34, mat.wood, 1.35, .42 + r * .52, -2.98, .01); box(2.5, .02, .02, strip, 1.35, .4 + r * .52, -2.8, 0).castShadow = false; for (let i = 0; i < 9; i++) if ((i * 7 + r * 5) % 6) add(jar, jm[(i + r * 2) % 4], .25 + i * .275, .59 + r * .52, -2.98); }
  // social space
  const table = (x, z, r) => { cyl(r, r, .06, mat.cream, x, .84, z); cyl(.04, .04, .72, mat.dark, x, .12, z); cyl(.22, .24, .04, mat.dark, x, .12, z); cyl(.06, .045, .09, mat.clay, x + .1, .9, z); };
  const stool = (x, z) => { cyl(.2, .18, .1, mat.clay, x, .52, z); cyl(.03, .03, .4, mat.dark, x, .12, z); };
  table(-.4, .7, .46); stool(-1.1, .55); stool(.3, .95); stool(-.45, 1.45); table(1.9, -.5, .4); stool(1.3, -.75); stool(2.2, .15);
  box(1.9, .34, .75, mat.green2, -2.75, .2, 1.35, .12); box(1.9, .75, .22, mat.green2, -2.75, .2, 1.72, .1); box(.2, .55, .75, mat.green2, -3.6, .2, 1.35, .08); box(.2, .55, .75, mat.green2, -1.9, .2, 1.35, .08); box(.9, .07, .5, mat.wood, -2.75, .45, .55, .03); box(.7, .33, .3, mat.dark, -2.75, .12, .55, .03);
  const plant = (x, z, s) => { cyl(.2 * s, .15 * s, .32 * s, mat.clay, x, .12, z); for (let i = 0; i < 9; i++) { const l = add(new THREE.SphereGeometry(.12 * s, 12, 8), i % 2 ? mat.green : mat.green2, 0, 0, 0); l.scale.set(.45, 2.6, .18); const a = i / 9 * 6.28; l.position.set(x + Math.cos(a) * .14 * s, .12 + .62 * s, z + Math.sin(a) * .14 * s); l.rotation.set(Math.sin(a) * .5, -a, -Math.cos(a) * .5); } }; plant(2.7, 1.75, 1); plant(-3.55, -.4, 1.1);
  // trees
  [[-5.4, -3.3, 1.1], [-5.5, 1.6, .9], [-4.9, 3.9, .75], [6.5, -3.4, .9], [6.5, 1.1, .7]].forEach(([x, z, s]) => { cyl(.07, .1, .9 * s, mat.wood, x, 0, z); [[0, 1.5, 0, .62], [.35, 1.25, .1, .42], [-.3, 1.3, -.15, .45]].forEach(([a, b, c, r], i) => add(new THREE.IcosahedronGeometry(r * s, 4), i % 2 ? mat.green : mat.green2, x + a * s, b * s, z + c * s)); });
  // roadside sign with their logo
  cyl(.05, .05, .9, mat.dark, 2.5, 0, 4.1); box(1.55, 1.2, .14, mat.dark, 2.5, .75, 4.1, .08);
  const lt = new THREE.TextureLoader().load('photos/bb-logo-wht-stacked.png'); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 4; const logo = new THREE.MeshBasicMaterial({ map: lt, transparent: true, color: '#fff' });
  add(new THREE.PlaneGeometry(1.25, .885), logo, 2.5, 1.35, 4.18).castShadow = false;
  // car
  const car = new THREE.Group(); S.add(car); box(1.02, .36, 2.1, mat.clay, 0, .18, 0, .15, car); box(.88, .36, 1.1, mat.dark, 0, .5, .08, .16, car); box(.8, .05, .85, mat.clay, 0, .84, .08, .02, car);
  [[-.48, -.65], [.48, -.65], [-.48, .65], [.48, .65]].forEach(([x, z]) => { const w = cyl(.2, .2, .14, mat.dark, x, .13, z, car); w.rotation.z = Math.PI / 2; w.position.y = .2; });
  const head = glow('#fff0cf', 1), tail = glow('#e2492f', 1); [-.32, .32].forEach(x => { box(.2, .09, .04, head, x, .34, -1.04, .02, car); box(.2, .08, .04, tail, x, .36, 1.04, .02, car); });
  const beam = new THREE.SpotLight('#ffe2b0', 0, 6, .5, .7, 1.2); beam.position.set(0, .4, -1.1); beam.target.position.set(0, 0, -4); car.add(beam, beam.target);

  // lights
  const hemi = new THREE.HemisphereLight('#fff', '#a0673c', 1), sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(SMALL ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 7, bottom: -7, near: 2, far: 40 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
  const bar = new THREE.PointLight('#ffb566', 0, 7, 1.4), room = new THREE.PointLight('#ffc98a', 0, 8, 1.4), shelf = new THREE.PointLight('#dff0a0', 0, 4, 1.6), win = new THREE.PointLight('#ffb35c', 0, 6, 1.5);
  bar.position.set(-2.2, 2, -.9); room.position.set(.2, 2.3, .6); shelf.position.set(1.35, 1.6, -2.2); win.position.set(4, 1.8, .12); S.add(hemi, sun, sun.target, bar, room, shelf, win);

  // sky, sun and fill by hour
  const K = [[0, '#171a2c', '#2b2438', '#8fa4e0', .9, .5], [5, '#1d1f33', '#4a3040', '#8fa4e0', .5, .35], [6.2, '#7a4a52', '#e0966a', '#ffb078', 1.6, .6], [8, '#d9a77d', '#f4d7ab', '#ffdcae', 2.9, 1.1], [12, '#e6bf92', '#f8e6c8', '#fff2dc', 3.4, 1.35], [16, '#e0ac78', '#f6d9ab', '#ffdba8', 3, 1.15], [18.3, '#8e4a45', '#ee9c63', '#ff9c5c', 2, .7], [19.6, '#33264a', '#7d4452', '#a08bd0', .6, .4], [21, '#171a2c', '#2b2438', '#8fa4e0', .9, .5], [24, '#171a2c', '#2b2438', '#8fa4e0', .9, .5]].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], k[5]]);
  const s1 = new THREE.Color(), s2 = new THREE.Color(); let h = ST.min / 60, inside = h >= 8 && h < 22 ? 1 : 0, lastSky = '';
  const spots = [[-2.2, 1.95, -1.5], [1.35, 2.75, -3], [-.4, 1.35, .9], [3.7, 2.75, .12]].map(p => new THREE.Vector3(...p)), look = new THREE.Vector3(.5, .9, 0), want = new THREE.Vector3(), home = new THREE.Vector3(.5, .9, 0), v = new THREE.Vector3();
  let yaw = .5, yawT = .5, zoom = 1, drag = null, W = 0, H = 0, vis = false, ct = 0;
  cv.addEventListener('pointerdown', e => { drag = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (drag === null) return; yawT = clamp(yawT - (e.clientX - drag) * .004, -.15, 1.15); drag = e.clientX; }); ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => drag = null));
  new IntersectionObserver(es => vis = es[0].isIntersecting).observe(stage);

  const T = new THREE.Timer();
  (function loop() {
    requestAnimationFrame(loop); T.update(); if (!vis || document.hidden) return; const dt = Math.min(.05, T.getDelta()), k = 1 - Math.exp(-dt * 5);
    if (cv.clientWidth !== W || cv.clientHeight !== H) { W = cv.clientWidth; H = cv.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; }
    h += (ST.min / 60 - h) * k; let i = 0; while (i < K.length - 2 && K[i + 1][0] < h) i++; const a = K[i], b = K[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]));
    s1.copy(a[1]).lerp(b[1], t); s2.copy(a[2]).lerp(b[2], t); const sky = s1.getStyle() + s2.getStyle(); if (sky !== lastSky) { lastSky = sky; stage.style.setProperty('--s1', s1.getStyle()); stage.style.setProperty('--s2', s2.getStyle()); }
    const day = h > 5.6 && h < 19, ang = day ? (h - 5.6) / 13.4 * Math.PI : 1.9; sun.position.set(Math.cos(ang) * 12 * (day ? -1 : 1), 3.5 + Math.sin(ang) * 10, 9); sun.color.copy(a[3]).lerp(b[3], t); sun.intensity = mix(a[4], b[4], t); hemi.intensity = mix(a[5], b[5], t);
    const night = 1 - clamp((hemi.intensity - .5) / .6), op = h >= 8 && h < 22 ? 1 : 0; inside += (op - inside) * k;
    bar.intensity = inside * mix(3, 13, night); room.intensity = inside * mix(2, 12, night); shelf.intensity = inside * mix(1, 5, night); lamp.emissiveIntensity = .05 + inside * mix(.9, 2.6, night); strip.emissiveIntensity = .05 + inside * mix(.6, 1.8, night);
    win.intensity = mix(2, 16, night); hatch.emissiveIntensity = mix(.7, 2, night); logo.color.setScalar(mix(.95, 1.6, night)); head.emissiveIntensity = mix(.2, 3, night); tail.emissiveIntensity = mix(.2, 2, night); beam.intensity = night * 14;
    // car: arrive, wait at the window, leave
    ct = CALM ? 5 : (ct + dt) % 14; const e = x => x * x * (3 - 2 * x), z = ct < 4 ? mix(3.6, .2, e(ct / 4)) : ct < 9 ? .2 : ct < 13 ? mix(.2, -3.6, e((ct - 9) / 4)) : -3.6, sc = ct < .6 ? e(ct / .6) : ct > 12.4 ? 1 - e(clamp((ct - 12.4) / .6)) : 1; car.position.set(4.6, .04, z); car.scale.setScalar(Math.max(.001, sc));
    // camera
    const on = ST.spot >= 0, wide = W > 900; yaw += (yawT - yaw) * k; want.copy(home); if (on) want.lerp(spots[ST.spot], .62); if (wide) want.x -= on ? .6 : 1; look.lerp(want, k * .6); zoom += ((on ? .66 : 1) - zoom) * k * .6;
    const dist = Math.max(27, 40 / Math.max(.6, cam.aspect)) * zoom; cam.position.set(look.x + Math.sin(yaw) * dist * .84, look.y + dist * .52, look.z + Math.cos(yaw) * dist * .84); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // keep pins inside the stage and off each other
    const P = pins.map((p, n) => { v.copy(spots[n]).project(cam); const w = p.offsetWidth, ht = p.offsetHeight; return { p, w, ht, x: clamp((v.x + 1) / 2 * W - w / 2, 10, W - w - 10), y: clamp((1 - v.y) / 2 * H - ht, 58, H - ht - 10) }; });
    for (let r = 0; r < 3; r++) for (let m = 0; m < 4; m++) for (let n = m + 1; n < 4; n++) { const A = P[m], B = P[n], oy = A.ht + 6 - Math.abs(A.y - B.y); if (Math.abs(A.x + A.w / 2 - B.x - B.w / 2) < (A.w + B.w) / 2 + 6 && oy > 0) { const s = A.y <= B.y ? 1 : -1; A.y -= s * oy / 2; B.y += s * oy / 2; } }
    P.forEach(q => q.p.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`);
    R.render(S, cam);
  })();
  Object.assign(window, { __store: { renderer: R, scene: S } });
}
