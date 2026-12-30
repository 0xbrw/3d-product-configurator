// The page: stage, camera, panel, price, take apart, build film, picture, share link.
// You should rarely need to change this file. The product is in product.js, the choices are in data.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PRODUCT, GROUPS } from './data.js';
import { build, SPOTS } from './product.js';

const $ = s => document.querySelector(s);
const ask = new URLSearchParams(location.search);
const calm = ask.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const flat = ask.get('view') || (ask.has('trace') && !ask.has('spot') ? 'side' : '');   // line-up mode: front, back, side, left or top
const angled = !flat && ask.has('trace');   // line-up from a camera spot, for photos taken at an angle
const ease = t => t * t * (3 - 2 * t);

/* ---------- your choices ---------- */
const first = Object.fromEntries(GROUPS.map(g => [g.id, g.choices[0].id]));
const valid = (g, id) => g.choices.some(c => c.id === id);
function fromLink() { const s = { ...first }, h = new URLSearchParams(location.hash.slice(1)); for (const g of GROUPS) if (valid(g, h.get(g.id))) s[g.id] = h.get(g.id); return s; }
let state = fromLink();
const chosen = g => g.choices.find(c => c.id === state[g.id]);
const picks = () => Object.fromEntries(GROUPS.map(g => [g.id, chosen(g)]));
// price: null means "not known". PRODUCT.priceFor(pick) replaces adding up, for makers who price each combination
const table = typeof PRODUCT.priceFor === 'function';
const total = () => table ? PRODUCT.priceFor(picks()) ?? null : PRODUCT.base.price === null || GROUPS.some(g => chosen(g).price === null) ? null : GROUPS.reduce((n, g) => n + (chosen(g).price || 0), PRODUCT.base.price || 0);
const grams = () => GROUPS.reduce((n, g) => n + (chosen(g).grams || 0), PRODUCT.base.grams || 0);
const money = n => new Intl.NumberFormat(PRODUCT.locale || 'en-US', { style: 'currency', currency: PRODUCT.currency || 'USD', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

/* ---------- stage ---------- */
const canvas = $('#gl'), stage = $('#stage');
let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) { stage.insertAdjacentHTML('beforeend', '<p style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center">This page needs 3D graphics (WebGL). Turn on hardware acceleration, or try another browser.</p>'); throw e; }
gl.setClearColor(0x000000, 0); gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75;
const sun = new THREE.DirectionalLight('#ffffff', 1.7), fill = new THREE.DirectionalLight('#ffffff', 0.4); scene.add(sun, sun.target, fill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const persp = new THREE.PerspectiveCamera(32, 1, 1, 1e5),   // 32 = LENS, below
      ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1e6);
const camera = flat ? ortho : persp;
const controls = new OrbitControls(persp, canvas); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.maxPolarAngle = Math.PI * 0.6; controls.enabled = !flat;
let W = 1, H = 1, dirty = true;

/* ---------- the product ---------- */
let model = null, parts = [], apart = 0, filming = false;
const box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3(); let R = 1;
function scrap(o) { o.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); for (const x of [].concat(m.material)) { for (const v of Object.values(x)) if (v && v.isTexture) v.dispose(); x.dispose(); } }); }
function rebuild() {
  if (model) { scene.remove(model); scrap(model); }
  model = build(THREE, picks()); parts = [];
  model.traverse(o => { if (o.isMesh) { const m = [].concat(o.material); o.castShadow = !o.userData.noShadow && !m.some(x => x.transparent || x.transmission > 0); o.receiveShadow = true; } if (o.userData.part) { o.userData.home = o.position.clone(); o.userData.explode ||= [0, 0, 0]; parts.push(o); } });
  parts.sort((a, b) => (a.userData.order ?? 0) - (b.userData.order ?? 0));
  scene.add(model); box.setFromObject(model, !!flat); box.getCenter(mid); box.getSize(size); R = size.length() / 2 || 1;   // in line-up mode every corner is measured, so a photo cropped tight fits exactly
  // light and shadow follow the size of the product, so a watch and a sofa both work
  sun.position.set(mid.x + R * 1.1, box.max.y + R * 2.2, mid.z + R * 1.4); sun.target.position.copy(mid); fill.position.set(mid.x - R * 2, mid.y + R, mid.z - R * 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0003; sun.shadow.normalBias = R * 0.0015;
  floor.position.set(mid.x, box.min.y - R * 0.001, mid.z); floor.scale.setScalar(R * 40); floor.visible = !flat;
  controls.minDistance = R * 0.5; controls.maxDistance = R * 7;
  spread(apart); dirty = true;
}
const loose = new THREE.Box3();
function spread(k) {
  apart = k; for (const p of parts) { const e = p.userData.explode; p.position.copy(p.userData.home).add(new THREE.Vector3(e[0], e[1], e[2]).multiplyScalar(k)); }
  // the shadow covers just the product, and grows with it when it is taken apart; the floor drops so nothing sinks through it
  const a = R * (1.3 + 1.5 * k); Object.assign(sun.shadow.camera, { left: -a, right: a, top: a, bottom: -a, near: R * 0.1, far: R * 9 }); sun.shadow.camera.updateProjectionMatrix();
  if (model && !flat) { loose.setFromObject(model); floor.position.y = Math.min(box.min.y, loose.min.y) - R * 0.001; }
  dirty = true;
}

/* ---------- camera ---------- */
const reach = zoom => { const v = THREE.MathUtils.degToRad(persp.fov) / 2, h = Math.atan(Math.tan(v) * persp.aspect); return R / Math.sin(Math.min(v, h)) * 1.02 * zoom * (1 + apart * 0.45); };
const LENS = 32;   // degrees, top to bottom. A spot can set its own `fov`: studio photos are usually 15 to 25
function spot(name) {
  const s = SPOTS[name] || SPOTS.whole, t = s.target ? new THREE.Vector3(...s.target) : mid.clone(), was = persp.fov, fov = s.fov || LENS;
  persp.fov = fov; const d = reach(s.zoom || 1); persp.fov = was;   // the distance that fits, for this spot's lens
  return { t, fov, p: t.clone().add(new THREE.Vector3(...(s.dir || [1, 0.4, 1.2])).normalize().multiplyScalar(d)) };
}
const lens = f => { if (persp.fov !== f) { persp.fov = f; persp.updateProjectionMatrix(); } };
let looking = 'whole';
function look(name, ms = 800) {
  if (flat) return Promise.resolve(); looking = SPOTS[name] ? name : 'whole';
  const to = spot(looking), p0 = persp.position.clone(), t0 = controls.target.clone(), f0 = persp.fov;
  return tween('cam', ms, k => { persp.position.lerpVectors(p0, to.p, k); controls.target.lerpVectors(t0, to.t, k); lens(f0 + (to.fov - f0) * k); });
}
function frameFlat() {
  const m = 0.08, [w, h] = flat === 'top' ? [size.x, size.z] : flat === 'side' || flat === 'left' ? [size.z, size.y] : [size.x, size.y];
  const upp = Math.max(w / (W * (1 - 2 * m)), h / (H * (1 - 2 * m)));
  Object.assign(ortho, { left: -W * upp / 2, right: W * upp / 2, top: H * upp / 2, bottom: -H * upp / 2 }); ortho.updateProjectionMatrix();
  const d = { front: [0, 0, 1], back: [0, 0, -1], side: [1, 0, 0], left: [-1, 0, 0], top: [0, 1, 0] }[flat] || [0, 0, 1];
  ortho.up.set(0, flat === 'top' ? 0 : 1, flat === 'top' ? -1 : 0); ortho.position.copy(mid).add(new THREE.Vector3(...d).multiplyScalar(R * 10)); ortho.lookAt(mid);
  const img = $('#trace'); Object.assign(img.style, { left: W * m + 'px', top: H * m + 'px', width: W * (1 - 2 * m) + 'px', height: H * (1 - 2 * m) + 'px' });
}

/* ---------- motion ---------- */
const tweens = new Map();
function tween(key, ms, fn, e = ease) { return new Promise(done => { tweens.get(key)?.done(); if (calm || ms <= 0) { tweens.delete(key); fn(1); dirty = true; return done(); } tweens.set(key, { t: 0, ms, fn, e, done }); }); }
let last = performance.now(), frames = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(50, now - last); last = now;
  for (const [k, w] of tweens) { w.t += dt; const u = Math.min(1, w.t / w.ms); w.fn(w.e(u)); dirty = true; if (u >= 1) { tweens.delete(k); w.done(); } }
  if (!flat && controls.update()) dirty = true;
  if (dirty) { dirty = false; gl.render(scene, camera); frames++; }
}
function resize() {
  W = stage.clientWidth || 1; H = stage.clientHeight || 1; gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(W, H, false);
  persp.aspect = W / H; persp.updateProjectionMatrix(); if (flat) frameFlat(); dirty = true;
}

/* ---------- panel ---------- */
function say(text) { const el = $('#say'); el.textContent = text; el.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 2200); }
function draw() {
  $('#brand').textContent = PRODUCT.brand || ''; $('#name').textContent = PRODUCT.name || ''; document.title = [PRODUCT.brand, PRODUCT.name].filter(Boolean).join(' ') + ' in 3D'; $('#note').textContent = PRODUCT.note || '';
  const host = $('#groups'); host.textContent = '';
  for (const g of GROUPS) {
    const sec = document.createElement('section'), h = document.createElement('h2'), now = document.createElement('span'), row = document.createElement('div');
    h.append(g.label, now); row.className = 'choices' + (g.kind === 'colour' ? ' colour' : ''); row.setAttribute('role', 'group'); row.setAttribute('aria-label', g.label);
    for (const c of g.choices) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.group = g.id; b.dataset.choice = c.id;
      const extra = c.price && !table ? ` (${c.price > 0 ? '+' : '−'}${money(Math.abs(c.price))})` : '';
      if (g.kind === 'colour') { b.style.background = c.swatch || c.colour; b.title = c.label + extra; b.setAttribute('aria-label', c.label + extra); }
      else { b.append(c.label); if (c.price) { const s = document.createElement('small'); s.textContent = extra.slice(2, -1); b.append(s); } }
      b.onclick = () => set(g.id, c.id); row.append(b);
    }
    sec.append(h, row); host.append(sec);
  }
  if (PRODUCT.orderUrl) { const a = $('#order'); a.hidden = false; a.href = PRODUCT.orderUrl; a.textContent = 'Order at ' + (PRODUCT.brand || 'the maker'); }
  sync();
}
function sync() {
  for (const b of document.querySelectorAll('#groups button')) b.setAttribute('aria-pressed', state[b.dataset.group] === b.dataset.choice);
  GROUPS.forEach((g, i) => { const c = chosen(g); document.querySelectorAll('#groups h2 span')[i].textContent = c.label + (c.price && !table ? ` · ${c.price > 0 ? '+' : '−'}${money(Math.abs(c.price))}` : ''); });
  const sum = total(); $('#price').textContent = sum == null ? 'Price not listed' : money(sum); const w = grams(); $('#weight').textContent = w ? (w >= 1000 ? (w / 1000).toFixed(2) + ' kg' : Math.round(w) + ' g') : '';
  const lines = $('#lines'); lines.textContent = '';
  for (const [label, price] of [[PRODUCT.base.label || PRODUCT.name, PRODUCT.base.price], ...GROUPS.map(g => [g.label + ': ' + chosen(g).label, chosen(g).price])]) {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = label; b.textContent = table ? '' : price === null ? 'not listed' : price ? money(price) : 'included'; li.append(a, b); lines.append(li);
  }
  if (!flat) history.replaceState(null, '', '#' + new URLSearchParams(state));
}
function set(group, choice) {
  const g = GROUPS.find(x => x.id === group); if (!g || !valid(g, choice)) return Promise.resolve(false);
  if (filming) stopFilm(); state = { ...state, [group]: choice }; rebuild(); sync();
  if (g.apart && apart < 0.5) return takeApart(true).then(() => true);   // a choice you can only see inside opens the product
  return look(apart ? 'whole' : g.look || 'whole').then(() => true);
}

/* ---------- take apart, build film, spin, picture, link ---------- */
function takeApart(on, ms = 900) { $('#apart').setAttribute('aria-pressed', on); const a = apart, b = on ? 1 : 0, p0 = persp.position.clone(), t0 = controls.target.clone(); return tween('apart', ms, k => { spread(a + (b - a) * k); if (!flat) { const to = spot('whole'); persp.position.lerpVectors(p0, to.p, k); controls.target.lerpVectors(t0, to.t, k); lens(to.fov); } }); }
function stopFilm() { filming = false; for (const k of [...tweens.keys()]) if (k.startsWith('film')) tweens.get(k).done(), tweens.delete(k); for (const p of parts) p.visible = true; spread(0); $('#apart').setAttribute('aria-pressed', false); }
async function film() {
  if (filming) return stopFilm(); filming = true; spread(0); $('#apart').setAttribute('aria-pressed', false); await look('whole', 500);
  for (const p of parts) p.visible = false; dirty = true;
  for (const [i, p] of parts.entries()) {
    if (!filming) return; p.visible = true; const home = p.userData.home, e = new THREE.Vector3(...p.userData.explode), from = home.clone().addScaledVector(e.lengthSq() ? e : new THREE.Vector3(0, R * 0.4, 0), 1.8);
    await tween('film' + i, 650, k => p.position.lerpVectors(from, home, k), t => 1 - (1 - t) ** 3);
  }
  filming = false;
}
function picture() {
  gl.render(scene, camera); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const x = c.getContext('2d');
  x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0);
  const a = document.createElement('a'); a.download = (PRODUCT.name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png'; a.href = c.toDataURL('image/png'); a.click();
}
$('#apart').onclick = () => { if (filming) stopFilm(); takeApart(apart < 0.5); };
$('#film').onclick = film;
$('#spin').onclick = e => { controls.autoRotate = !controls.autoRotate; controls.autoRotateSpeed = 1.6; e.currentTarget.setAttribute('aria-pressed', controls.autoRotate); spinning(); };
function spinning() { if (!controls.autoRotate) return; dirty = true; requestAnimationFrame(spinning); }
$('#shot').onclick = picture;
$('#share').onclick = async () => { try { await navigator.clipboard.writeText(location.href); say('Link to this build copied'); } catch { say('Copy the address bar to share this build'); } };
addEventListener('hashchange', () => { const s = fromLink(); if (JSON.stringify(s) !== JSON.stringify(state)) { state = s; rebuild(); sync(); } });

/* ---------- start ---------- */
draw(); new ResizeObserver(resize).observe(stage); resize(); rebuild();
function photo() { const img = $('#trace'); img.src = ask.get('trace'); img.hidden = false; img.style.opacity = ask.get('op') || 0.5; if (ask.get('blend')) img.style.mixBlendMode = ask.get('blend');
  img.style.transform = `translate(${+ask.get('tx') || 0}px, ${+ask.get('ty') || 0}px) scale(${+ask.get('ts') || 1})`; }
if (flat) { document.body.classList.add('tracing'); resize(); frameFlat(); if (ask.get('trace')) photo(); }
else {
  if (angled) { document.body.classList.add('tracing'); resize(); Object.assign($('#trace').style, { left: 0, top: 0, width: '100%', height: '100%' }); photo(); }
  const s = spot(angled ? ask.get('spot') : 'whole'); persp.position.copy(s.p); controls.target.copy(s.t); lens(s.fov);
}
requestAnimationFrame(tick);

/* ---------- for the checker (scripts/check.cjs) and for you in the console ---------- */
const idle = () => new Promise(done => { const f0 = frames; (function wait() { if (!tweens.size && frames > f0 && !dirty) return done(); dirty = true; requestAnimationFrame(wait); })(); });
window.configurator = {
  ready: false, product: PRODUCT, groups: GROUPS, spots: Object.keys(SPOTS), priced: table ? 'table' : 'sum',
  get state() { return { ...state }; }, total, grams, idle,
  set: (g, c) => set(g, c).then(idle), look: n => look(n, 0).then(idle), apart: k => { spread(k); if (!flat) { const s = spot('whole'); persp.position.copy(s.p); controls.target.copy(s.t); lens(s.fov); } return idle(); },
  parts: () => parts.map(p => ({ name: p.userData.part, explode: p.userData.explode, order: p.userData.order ?? 0 })),
  size: () => ({ width: +size.x.toFixed(1), height: +size.y.toFixed(1), depth: +size.z.toFixed(1) }),   // millimetres, put together
  triangles: () => { let n = 0; model.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return Math.round(n); },
  // a small copy of the picture as numbers, so a script can tell whether a choice changed anything
  pixels(w = 160) { const h = Math.max(1, Math.round(w * H / W)), rt = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(w * h * 4); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, camera); gl.readRenderTargetPixels(rt, 0, 0, w, h, buf); gl.setRenderTarget(null); rt.dispose(); dirty = true; return { w, h, data: Array.from(buf) }; },
};
idle().then(() => { window.configurator.ready = true; });
