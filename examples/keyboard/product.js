// The product itself, drawn from code. No downloaded 3D models.
//
// Rules the page relies on:
//   - Units are millimetres. y = 0 is the floor. +z is the front, +x is the product's right-hand side in a front photo.
//   - build() returns one THREE.Group. It is called again every time a choice changes.
//   - Parts carry userData = { part, explode, order }.
//
// A concept 75% keyboard. There are no photos: every size is from the owner's spec.
//   case 320 x 140 mm, 30 mm tall at the back, 18 mm at the front, 19.05 mm key pitch, knob top right.
//   NOT in the spec, so chosen by me (ordinary MX-style sizes): keycap 18 mm base and 8 mm tall, switch 14 mm square,
//   knob 17 mm across, wrist rest 78 mm deep, corner radii, the case seam, the USB-C port, the legends.
//   The spec says a 6 degree typing angle, but 30 mm back / 18 mm front over 140 mm is 4.9 degrees. Sizes win here.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const U = 19.05;
const CASE = { w: 320, d: 140, back: 30, front: 18, r: 9 };
const SLOPE = (CASE.back - CASE.front) / CASE.d, TILT = Math.atan(SLOPE);
const topAt = z => (CASE.back + CASE.front) / 2 - z * SLOPE;   // height of the case top at depth z
const SEAM = 0.42;                                             // bottom case is this share of the height

/* layout: the common 75% with a knob (82 keys + knob). Numbers are gaps in key units. */
const K = (label, w = 1, cls = 'a') => ({ label, w, cls });
const run = (s, cls = 'a') => s.split(' ').map(l => K(l, 1, cls));
const ROWS = [
  [K('Esc', 1, 'x'), 0.25, ...run('F1 F2 F3 F4'), 0.25, ...run('F5 F6 F7 F8', 'm'), 0.25, ...run('F9 F10 F11 F12'), 0.25, K('Del', 1, 'm')],
  [...run('` 1 2 3 4 5 6 7 8 9 0 - ='), K('Backspace', 2, 'm'), 0.25, K('PgUp', 1, 'm')],
  [K('Tab', 1.5, 'm'), ...run('Q W E R T Y U I O P [ ]'), K('\\', 1.5), 0.25, K('PgDn', 1, 'm')],
  [K('Caps', 1.75, 'm'), ...run('A S D F G H J K L ; \''), K('Enter', 2.25, 'x'), 0.25, K('Home', 1, 'm')],
  [K('Shift', 2.25, 'm'), ...run('Z X C V B N M , . /'), K('Shift', 1.75, 'm'), 0.25, K('up', 1, 'x'), K('End', 1, 'm')],
  [K('Ctrl', 1.25, 'm'), K('Mod', 1.25, 'm'), K('Alt', 1.25, 'm'), K('', 6.25), K('Alt', 1, 'm'), K('Fn', 1, 'm'), K('Ctrl', 1, 'm'), 0.25, K('left', 1, 'x'), K('down', 1, 'x'), K('right', 1, 'x')],
];
const W = 16.25 * U, D = 6.25 * U;                             // the block of keys
const rowZ = r => -D / 2 + (r ? 1.25 * U + (r - 1) * U : 0) + U / 2;
const KEYS = [];
ROWS.forEach((row, r) => { let x = 0; for (const k of row) { if (typeof k === 'number') { x += k; continue; } KEYS.push({ ...k, x: (x + k.w / 2) * U - W / 2, z: rowZ(r) }); x += k.w; } });
const KNOB = { x: 15.75 * U - W / 2, z: rowZ(0) };

// heights inside the tilted group, where y = 0 is the top face of the case
const PLATE = -7, CAP0 = -1.5, CAPH = 8, CAPIN = { x: 5.6, z: 4.6, back: 0.8 };

export const SPOTS = {
  whole: { dir: [0.28, 0.8, 1], zoom: 0.93 },
  case: { target: [-118, 14, 52], dir: [-0.75, 0.42, 1], zoom: 0.36 },
  caps: { target: [88, 30, 22], dir: [0.35, 0.8, 0.9], zoom: 0.4 },
  switch: { target: [-70, 28, 10], dir: [-0.2, 1, 0.75], zoom: 0.4 },
  rest: { dir: [0.55, 0.5, 1], zoom: 0.95 },
};

// a small repeatable random, so the wood grain is the same on every build
const rand = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export function build(THREE, pick) {
  const g = new THREE.Group();
  const part = (name, obj, explode, order, parent = g) => { obj.userData = { part: name, explode, order }; parent.add(obj); return obj; };

  /* materials: one per finish */
  const alu = new THREE.MeshPhysicalMaterial({ color: pick.case.colour, metalness: 1, roughness: 0.5 });   // bead-blasted, anodised
  const plateM = new THREE.MeshStandardMaterial({ color: '#35363a', metalness: 1, roughness: 0.5 });
  const pcbM = new THREE.MeshStandardMaterial({ color: '#173b2b', metalness: 0.1, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: '#17181a', metalness: 0, roughness: 0.45 });
  const stemM = new THREE.MeshStandardMaterial({ color: pick.switch.stem, metalness: 0, roughness: 0.4 });
  const capM = { a: pick.caps.alpha, m: pick.caps.mod, x: pick.caps.accent };
  for (const k in capM) capM[k] = new THREE.MeshPhysicalMaterial({ color: capM[k], metalness: 0, roughness: 0.58 });   // PBT plastic
  const knobM = new THREE.MeshPhysicalMaterial({ color: pick.case.colour, metalness: 1, roughness: 0.3 });

  /* a rounded rectangle outline, for extruding seen from above */
  const rr = (ctx, w, d, r) => {
    const x = -w / 2, y = -d / 2, q = Math.PI / 2;
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.absarc(x + w - r, y + r, r, -q, 0, false);
    ctx.lineTo(x + w, y + d - r); ctx.absarc(x + w - r, y + d - r, r, 0, q, false);
    ctx.lineTo(x + r, y + d); ctx.absarc(x + r, y + d - r, r, q, 2 * q, false);
    ctx.lineTo(x, y + r); ctx.absarc(x + r, y + r, r, 2 * q, 3 * q, false); return ctx;
  };
  // a slab with bevelled edges and an optional hole, whose bottom and top follow lo(z) and hi(z)
  const slab = (w, d, r, hole, lo, hi, bevel = 1) => {
    const s = rr(new THREE.Shape(), w - 2 * bevel, d - 2 * bevel, r - bevel);
    if (hole) s.holes.push(rr(new THREE.Path(), hole.w + 2 * bevel, hole.d + 2 * bevel, hole.r + bevel));
    const h = hi(0) - lo(0), geo = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
    geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = (p.getY(i) + bevel) / h; p.setY(i, lo(z) + t * (hi(z) - lo(z))); }
    geo.computeVertexNormals(); return geo;
  };
  const well = { w: W + 1.4, d: D + 1.4, r: 2.6 };

  /* bottom case: a tray, with the USB-C port in the back wall */
  const bottom = new THREE.Group();
  bottom.add(new THREE.Mesh(slab(CASE.w, CASE.d, CASE.r, well, () => 0, z => SEAM * topAt(z) - 0.3), alu));
  const floorM = new THREE.Mesh(slab(well.w + 3, well.d + 3, 3, null, () => 0.2, () => 3, 0.4), alu); bottom.add(floorM);
  // a dark lip inside the seam, so you cannot see through the gap between the two halves
  bottom.add(new THREE.Mesh(slab(CASE.w - 3, CASE.d - 3, CASE.r - 1.5, well, z => SEAM * topAt(z) - 2.5, z => SEAM * topAt(z) + 2.5, 0.3), dark));
  const usb = new THREE.Mesh(new RoundedBoxGeometry(9.2, 3.4, 1.2, 3, 1.5), dark); usb.position.set(-96, 6.6, -CASE.d / 2 + 0.35); bottom.add(usb);
  part('Bottom case', bottom, [0, -26, 0], 0);

  /* top case: the frame round the keys */
  part('Top case', new THREE.Mesh(slab(CASE.w, CASE.d, CASE.r, well, z => SEAM * topAt(z) + 0.3, topAt), alu), [0, 78, 0], 3);

  /* everything on the sloping top lives in a tilted group; y = 0 is the case top */
  const deck = new THREE.Group(); deck.position.set(0, topAt(0), 0); deck.rotation.x = TILT; g.add(deck);
  const at = (mesh, i, x, y, z) => { mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)); };

  /* circuit board */
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(W - 2, 1.6, D - 2), pcbM); pcb.position.y = PLATE - 4.6;
  part('Circuit board', pcb, [0, 6, 0], 1, deck);

  /* plate and switches. The stem colour is the switch choice: it is hidden under the keycaps until "Take apart". */
  const plate = new THREE.Group();
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 1.5, D + 1), plateM); sheet.position.y = PLATE - 0.75; plate.add(sheet);
  const taper = (geo, h, shrink) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h, k = 1 - shrink * Math.max(0, t - 0.35) / 0.65; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
  const n = KEYS.length;
  const housing = new THREE.InstancedMesh(taper(new THREE.BoxGeometry(14, 6.2, 14, 1, 4, 1).toNonIndexed(), 6.2, 0.2), dark, n);
  const collar = new THREE.InstancedMesh(new THREE.BoxGeometry(7, 1.2, 5.4), stemM, n);
  const crossA = new THREE.InstancedMesh(new THREE.BoxGeometry(4.1, 3.6, 1.3), stemM, n), crossB = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 3.6, 4.1), stemM, n);
  KEYS.forEach((k, i) => { at(housing, i, k.x, PLATE + 3.1, k.z); at(collar, i, k.x, PLATE + 6.6, k.z); at(crossA, i, k.x, PLATE + 8.8, k.z); at(crossB, i, k.x, PLATE + 8.8, k.z); });
  plate.add(housing, collar, crossA, crossB);
  part('Plate and switches', plate, [0, 40, 0], 2, deck);

  /* keycaps: a soft-edged, tapered shell with a shallow round dish on top, one shape per width, drawn many times.
     Built from stacked outlines (RoundedBoxGeometry has a single flat quad on top, so it cannot take a dish). */
  const DISH = 0.55, TOPIN = 0.9, NC = 4;
  const ringPts = (hw, hd, r) => { const o = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], c) => { for (let i = 0; i <= NC; i++) { const an = (c + i / NC) * Math.PI / 2; o.push([sx * (hw - r) + Math.cos(an) * r, sz * (hd - r) + Math.sin(an) * r]); } }); return o; };
  const capGeo = wu => {
    const w = wu * U - 1.05, d = U - 1.05, dish = wu >= 6 ? 0 : DISH, rings = [];
    const lv = (t, inset, y, s = 1) => { const k = 0.75 * t + 0.25 * t * t; rings.push(ringPts(w / 2 - k * CAPIN.x / 2 - inset, d / 2 - k * CAPIN.z / 2 - inset, 2.2 - inset).map(([x, z]) => [x * s, y, z * s - k * CAPIN.back])); };
    lv(0, 0, 0); lv(0.5, 0, CAPH * 0.5); lv(0.9, 0, CAPH * 0.9); lv(0.97, 0.2, CAPH * 0.97); lv(1, 0.6, CAPH - 0.1); lv(1, TOPIN, CAPH);
    for (const s of [0.8, 0.4]) lv(1, TOPIN, CAPH - dish * (1 - s * s), s);
    const pos = rings.flat(2), N = rings[0].length, C = rings.length * N, idx = []; pos.push(0, CAPH - dish, -CAPIN.back);
    for (let j = 0; j < rings.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, a1 = j * N + (i + 1) % N; if (j < rings.length - 1) idx.push(a, a + N, a1, a1, a + N, a1 + N); else idx.push(a, C, a1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  };
  const caps = new THREE.Group(), sets = new Map();
  for (const k of KEYS) { const id = k.w + k.cls; if (!sets.has(id)) sets.set(id, []); sets.get(id).push(k); }
  for (const list of sets.values()) {
    const m = new THREE.InstancedMesh(capGeo(list[0].w), capM[list[0].cls], list.length);
    list.forEach((k, i) => at(m, i, k.x, CAP0, k.z)); caps.add(m);
  }

  /* legends: plain text drawn on one canvas the size of the key block, shown on a small flat patch on each cap */
  const S = 6, cv = document.createElement('canvas'); cv.width = Math.ceil(W * S); cv.height = Math.ceil(D * S);
  const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
  const ink = { a: pick.caps.inkAlpha, m: pick.caps.inkMod, x: pick.caps.inkAccent };
  const pos = [], uv = [], idx = [];
  KEYS.forEach((k, i) => {
    const cx = k.x, cz = k.z - CAPIN.back, px = (cx + W / 2) * S, pz = (cz + D / 2) * S;
    c.fillStyle = ink[k.cls];
    const arrow = { up: 0, right: 1, down: 2, left: 3 }[k.label];
    if (arrow !== undefined) { c.save(); c.translate(px, pz); c.rotate(arrow * Math.PI / 2); c.beginPath(); c.moveTo(0, -2 * S); c.lineTo(1.9 * S, 1.3 * S); c.lineTo(-1.9 * S, 1.3 * S); c.fill(); c.restore(); }
    else if (k.label) { const mm = k.label.length === 1 ? 5.2 : k.label.length <= 3 && k.label[0] === 'F' ? 3.2 : 2.6; c.font = `600 ${mm * S}px "Helvetica Neue", Helvetica, Arial, sans-serif`; c.fillText(k.label, px, pz + 0.3 * S); }
    // the patch follows the dish: two rings and a centre point
    const top = ringPts((k.w * U - 1.05 - CAPIN.x) / 2 - TOPIN, (U - 1.05 - CAPIN.z) / 2 - TOPIN, 2.2 - TOPIN), dish = k.w >= 6 ? 0 : DISH, N = top.length, b = pos.length / 3;
    const put = (x, y, z) => { pos.push(x, y, z); uv.push((x + W / 2) * S / cv.width, 1 - (z + D / 2) * S / cv.height); };
    for (const s of [0.8, 0.4]) for (const [x, z] of top) put(cx + x * s, CAP0 + CAPH - dish * (1 - s * s) + 0.05, cz + z * s);
    put(cx, CAP0 + CAPH - dish + 0.05, cz);
    for (let j = 0; j < N; j++) { const a = b + j, a1 = b + (j + 1) % N; idx.push(a, a + N, a1, a1, a + N, a1 + N, a + N, b + 2 * N, a1 + N); }
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lg.setIndex(idx); lg.computeVertexNormals();
  // alphaTest keeps the clear part of each legend patch from showing or casting a shadow
  caps.add(new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.06, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  part('Keycaps', caps, [0, 120, 0], 4, deck);

  /* volume knob: turned aluminium with a ridged grip */
  const knob = new THREE.Group();
  const outline = [[0, -5], [7.6, -5], [7.6, -0.8], [8.4, -0.4], [9, 0.3], [9, 9.4], [8.6, 10.2], [7.8, 10.6], [6, 10.6], [5.6, 10.1], [0, 10.1]].map(([x, y]) => new THREE.Vector2(x, y));
  knob.add(new THREE.Mesh(new THREE.LatheGeometry(outline, 64), knobM));
  const ridges = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 8.2, 0.75), knobM, 40);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; ridges.setMatrixAt(i, new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 9, 4.9, Math.sin(a) * 9)); }
  knob.add(ridges); knob.position.set(KNOB.x, 0, KNOB.z);
  part('Volume knob', knob, [0, 150, 0], 5, deck);

  /* wrist rest: a walnut block, lower at the front, with a drawn grain */
  if (pick.rest.wood) {
    const wc = document.createElement('canvas'); wc.width = 1024; wc.height = 256; const x = wc.getContext('2d'), r = rand(7);
    x.fillStyle = pick.rest.wood; x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 170; i++) {
      const y0 = r() * 256, amp = 2 + r() * 7, f = 0.004 + r() * 0.008, ph = r() * 6.3, darker = r() < 0.72;
      x.strokeStyle = darker ? `rgba(30,18,10,${0.06 + r() * 0.16})` : `rgba(170,125,90,${0.04 + r() * 0.08})`; x.lineWidth = 0.6 + r() * 2.4; x.beginPath();
      for (let px = 0; px <= 1024; px += 16) { const y = y0 + Math.sin(px * f + ph) * amp + Math.sin(px * f * 3.1 + ph) * amp * 0.25; px ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke();
    }
    const wood = new THREE.CanvasTexture(wc); wood.colorSpace = THREE.SRGBColorSpace; wood.anisotropy = 8;
    const RD = 78, RH = 17, geo = new RoundedBoxGeometry(CASE.w, RH, RD, 4, 5), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + RH / 2) * (1 - 0.38 * (p.getZ(i) + RD / 2) / RD));
    geo.computeVertexNormals();
    const rest = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: wood, metalness: 0, roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5 })); rest.position.set(0, 0, CASE.d / 2 + 5 + RD / 2);
    part('Wrist rest', rest, [0, 0, 70], 6);
  }

  return g;
}
