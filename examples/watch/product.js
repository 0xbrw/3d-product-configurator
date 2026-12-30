// The product itself, drawn from code. No downloaded 3D models.
//
// A 39 mm round steel field watch. CONCEPT: there are no photos. Every size marked SPEC comes from the user's
// written spec; every other size is a guess at a normal field watch and is marked GUESS.
//   SPEC: case 39 mm across, 11 mm thick, 20 mm between the lugs, 47 mm lug to lug, flat sapphire crystal,
//         crown at 3 o'clock, hour markers at all twelve positions, hour, minute and seconds hands.
//
// Rules the page relies on:
//   - Units are millimetres. +z is the front (the dial faces +z), +x is 3 o'clock.
//   - The watch stands upright on its lower strap, straps curled back and open, so the case back can be seen.
//   - Parts carry userData = { part, explode, order }.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---- sizes (mm). z = 0 is the middle of the 11 mm thickness ---- */
const CASE_R = 19.5;            // SPEC 39 mm
const Z_BACK = -5.5, Z_TOP = 5.5;   // SPEC 11 mm thick, crystal to case back
const LUG_IN = 10;              // SPEC 20 mm between the lugs
const LUG_TIP = 23.5;           // SPEC 47 mm lug to lug
const BAR_Y = 21.5, BAR_Z = -2.4;   // GUESS spring bar position
const Z_MID0 = -4.0, Z_MID1 = 2.6;  // GUESS mid-case
const Z_DIAL = 2.4, DIAL_R = 16.8;  // GUESS
const Z_GLASS0 = 4.0;               // GUESS underside of the crystal
const STRAP_W = 19.6;
const TH0 = 28 * Math.PI / 180;     // the strap leaves the lugs pointing 28 degrees down from the case plane
const UP = { sign: 1, L: 75, th1: 112 * Math.PI / 180 };     // 12 o'clock half (buckle side)
const DOWN = { sign: -1, L: 115, th1: 135 * Math.PI / 180 }; // 6 o'clock half (hole side)

// the centre line of a strap half in the y-z plane, at distance s from the spring bar
function along(h, s) {
  const k = (h.th1 - TH0) / h.L, th = TH0 + k * s;
  // integral of (cos th, -sin th) ds
  const y = (Math.sin(th) - Math.sin(TH0)) / k, z = (Math.cos(th) - Math.cos(TH0)) / k;
  return { y: h.sign * (BAR_Y + y), z: BAR_Z + z, d: [h.sign * Math.cos(th), -Math.sin(th)], n: [h.sign * Math.sin(th), Math.cos(th)] };
}
// how far the centre of the case is above the floor: the lowest point of the lower strap
let low = 0; for (let s = 0; s <= DOWN.L; s += 1) low = Math.min(low, along(DOWN, s).y);
export const CY = -low + 1.8;

export const SPOTS = {
  whole: { dir: [0.5, 0.2, 1.25], zoom: 1 },
  dial: { target: [0, CY, 3], dir: [0.22, 0.16, 1], zoom: 0.36 },
  case: { target: [4, CY, 0], dir: [1, 0.32, 0.8], zoom: 0.4 },
  strap: { target: [0, CY - 6, -22], dir: [1.1, 0.25, 0.75], zoom: 0.92 },
  back: { target: [0, CY, -5], dir: [-0.3, 0.12, -1], zoom: 0.42 },
};

export function build(THREE, pick) {
  const g = new THREE.Group(), w = new THREE.Group(); w.position.y = CY; g.add(w);
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const part = (name, obj, explode, order) => { obj.userData = { part: name, explode, order }; w.add(obj); return obj; };
  // a turned shape about the z axis. Every corner of the outline stays crisp (points are doubled).
  const turned = (pts, mat, seg = 96) => {
    const p = []; for (const [r, z] of pts) { p.push(new THREE.Vector2(r, z), new THREE.Vector2(r, z)); }
    const geo = new THREE.LatheGeometry(p, seg); geo.rotateX(Math.PI / 2); return new THREE.Mesh(geo, mat);
  };
  // a flat outline drawn in (y, z) and pushed out along x
  const SIDE = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0));
  const slab = (shape, width, bevel, mat, crease = 0.7) => {
    let geo = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 24 });
    geo.translate(0, 0, -(width - 2 * bevel) / 2); geo.applyMatrix4(SIDE); geo = toCreasedNormals(geo, crease); return new THREE.Mesh(geo, mat);
  };
  // put an object on a strap: its x stays x, its y runs along the strap, its z points out of the strap
  const onStrap = (obj, h, s, lift = 0, x = 0) => {
    const a = along(h, s); obj.position.set(x, a.y + a.n[0] * lift, a.z + a.n[1] * lift);
    const yAxis = V(0, a.d[0], a.d[1]), zAxis = V(0, a.n[0], a.n[1]), xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis)); return obj;
  };
  const canvasTex = (px, draw) => { const c = document.createElement('canvas'); c.width = c.height = px; draw(c.getContext('2d'), px); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* ---- materials: one per finish ---- */
  const F = pick.finish;
  const caseMat = new THREE.MeshPhysicalMaterial({ color: F.colour, metalness: F.metal, roughness: F.rough });
  const bezelMat = new THREE.MeshPhysicalMaterial({ color: F.colour, metalness: F.metal, roughness: F.bezelRough });
  const steel = new THREE.MeshPhysicalMaterial({ color: '#cfd1d5', metalness: 1, roughness: 0.25 });
  // Glass is plain see-through material, not `transmission`, which draws as a white disc on this page's see-through stage.
  // The crystal must not cast a shadow on the dial under it.
  const glass = () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.13, depthWrite: false });
  const noShadow = m => { Object.defineProperty(m, 'castShadow', { get: () => false, set() {} }); return m; };
  const dark = new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.9 });

  /* ---- 1. case: a turned ring with four lugs and two spring bars ---- */
  const caseG = new THREE.Group();
  caseG.add(turned([[15.6, Z_MID0], [18.7, Z_MID0], [19.35, -3.3], [CASE_R, -2.2], [CASE_R, 1.5], [19.2, 2.3], [18.9, Z_MID1], [15.6, Z_MID1], [15.6, Z_MID0]], caseMat));
  for (const sy of [1, -1]) for (const sx of [1, -1]) {
    const sh = new THREE.Shape(); sh.moveTo(sy * 11, 1.75); sh.lineTo(sy * 16, 1.65); sh.bezierCurveTo(sy * 20, 1.45, sy * 22.8, 0.3, sy * LUG_TIP, -2.3);
    sh.lineTo(sy * LUG_TIP, -3.3); sh.quadraticCurveTo(sy * LUG_TIP, Z_MID0, sy * 22.8, Z_MID0); sh.lineTo(sy * 11, Z_MID0); sh.closePath();
    const lug = slab(sh, 2.7, 0.35, caseMat, 0.5); lug.position.x = sx * (LUG_IN + 1.35); caseG.add(lug);
  }
  for (const sy of [1, -1]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2 * LUG_IN + 0.4, 16), steel); bar.rotation.z = Math.PI / 2; bar.position.set(0, sy * BAR_Y, BAR_Z); caseG.add(bar); }
  part('Case', caseG, [0, 0, 0], 0);

  /* ---- 2. movement: sits inside the case, seen through the glass back ---- */
  const mov = new THREE.Group();
  const plateTex = canvasTex(512, (x, n) => {
    x.fillStyle = '#c4c6ca'; x.fillRect(0, 0, n, n);
    x.save(); x.translate(n / 2, n / 2); x.rotate(-0.5); // striped finish
    for (let i = -n; i < n; i += 34) { const gr = x.createLinearGradient(i, 0, i + 34, 0); gr.addColorStop(0, '#e6e7ea'); gr.addColorStop(0.5, '#a9abb0'); gr.addColorStop(1, '#d6d7da'); x.fillStyle = gr; x.fillRect(i, -n, 34, 2 * n); }
    x.restore(); x.strokeStyle = '#5c5e63'; x.lineWidth = 3; // the lines between the bridges
    x.beginPath(); x.arc(n * 0.5, n * 0.5, n * 0.3, 0.3, 2.6); x.stroke(); x.beginPath(); x.moveTo(n * 0.1, n * 0.62); x.quadraticCurveTo(n * 0.5, n * 0.45, n * 0.92, n * 0.7); x.stroke();
    x.beginPath(); x.arc(n * 0.72, n * 0.72, n * 0.17, 0, 7); x.fillStyle = '#3c3d41'; x.fill();
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(14.9, 14.9, 4.8, 64), new THREE.MeshStandardMaterial({ color: '#8d9096', metalness: 0.9, roughness: 0.45 })); body.rotation.x = Math.PI / 2; body.position.z = -0.2; mov.add(body);
  const plate = new THREE.Mesh(new THREE.CircleGeometry(14.9, 64), new THREE.MeshPhysicalMaterial({ map: plateTex, metalness: 1, roughness: 0.3 })); plate.rotation.y = Math.PI; plate.position.z = -2.62; mov.add(plate);
  const gold = new THREE.MeshPhysicalMaterial({ color: '#d2ae62', metalness: 1, roughness: 0.22 });
  const blue = new THREE.MeshPhysicalMaterial({ color: '#2a3f9c', metalness: 1, roughness: 0.2 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: '#b3123b', metalness: 0, roughness: 0.15, clearcoat: 1 });
  // balance wheel (plate is mirrored: seen from behind, +x is on the left)
  const bal = new THREE.Group(); bal.position.set(-6.4, -6.4, -2.9);
  bal.add(new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.32, 10, 48), gold));
  for (const a of [0.4, 0.4 + Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(7, 0.4, 0.25), gold); sp.rotation.z = a; bal.add(sp); }
  const balJ = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 20), ruby); balJ.rotation.x = Math.PI / 2; balJ.position.z = -0.25; bal.add(balJ); mov.add(bal);
  for (const [x, y, m, r] of [[9, 7, blue, 0.7], [-10, 4, blue, 0.7], [3, -11, blue, 0.7], [-3, 11.5, blue, 0.7], [11.5, -5, blue, 0.7], [5, 4, ruby, 0.55], [-4, 2, ruby, 0.55], [1, -5, ruby, 0.55], [8, -2, ruby, 0.5]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 20), m); c.rotation.x = Math.PI / 2; c.position.set(x, y, -2.72); mov.add(c);
    if (m === ruby) { const ch = new THREE.Mesh(new THREE.TorusGeometry(r + 0.18, 0.14, 8, 24), gold); ch.position.set(x, y, -2.68); mov.add(ch); }
  }
  // winding rotor: a thin half disc with a heavy rim
  const half = (r0, r1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI, false); s.absarc(0, 0, r0, Math.PI, 0, true); s.closePath(); return s; };
  const rotorMat = new THREE.MeshPhysicalMaterial({ color: '#d8dade', metalness: 1, roughness: 0.2 });
  const rotor = new THREE.Group(); rotor.rotation.z = 0.5;
  const webS = half(1.2, 12); for (const hx of [-6.3, 6.3]) { const o = new THREE.Path(); o.absarc(hx, 5.0, 3.0, 0, Math.PI * 2, true); webS.holes.push(o); }
  const web = new THREE.Mesh(new THREE.ExtrudeGeometry(webS, { depth: 0.3, bevelEnabled: false, curveSegments: 48 }), rotorMat); web.position.z = -3.5; rotor.add(web);
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(half(11.2, 14.4), { depth: 0.8, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelOffset: -0.15, curveSegments: 48 }), rotorMat); rim.position.z = -4.1; rotor.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.9, 32), rotorMat); hub.rotation.x = Math.PI / 2; hub.position.z = -3.6; rotor.add(hub);
  const hubS = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 20), blue); hubS.rotation.x = Math.PI / 2; hubS.position.z = -3.7; rotor.add(hubS);
  mov.add(rotor);
  part('Movement', mov, [0, 0, -14], 1);

  /* ---- 3. dial: printed face plus twelve raised hour markers ---- */
  const D = pick.dial, dial = new THREE.Group();
  const dialTex = canvasTex(1024, (x, n) => {
    const c = n / 2, R = n / 2; x.fillStyle = D.colour; x.fillRect(0, 0, n, n);
    const gr = x.createRadialGradient(c, c, R * 0.2, c, c, R); gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.16)'); x.fillStyle = gr; x.fillRect(0, 0, n, n);
    x.strokeStyle = x.fillStyle = D.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, five = i % 5 === 0; x.lineWidth = five ? 7 : 3; x.beginPath(); x.moveTo(c + Math.sin(a) * R * (five ? 0.915 : 0.935), c - Math.cos(a) * R * (five ? 0.915 : 0.935)); x.lineTo(c + Math.sin(a) * R * 0.975, c - Math.cos(a) * R * 0.975); x.stroke(); }
    x.font = `700 ${R * 0.17}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    for (let h = 1; h <= 12; h++) { const a = h * Math.PI / 6; x.fillText(String(h), c + Math.sin(a) * R * 0.665, c - Math.cos(a) * R * 0.665 + R * 0.008); }
    x.font = `600 ${R * 0.07}px "Helvetica Neue", Helvetica, Arial, sans-serif`; x.globalAlpha = 0.85;
    for (let h = 1; h <= 12; h++) { const a = h * Math.PI / 6; x.fillText(String(h + 12), c + Math.sin(a) * R * 0.43, c - Math.cos(a) * R * 0.43); }
    x.globalAlpha = 1; x.font = `600 ${R * 0.062}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    if ('letterSpacing' in x) x.letterSpacing = R * 0.02 + 'px'; x.fillText('FIELD', c, c - R * 0.26); x.font = `500 ${R * 0.042}px "Helvetica Neue", Helvetica, Arial, sans-serif`; x.fillText('39 MM', c, c + R * 0.25);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(DIAL_R, 96), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.72, metalness: 0 })); face.position.z = Z_DIAL; dial.add(face);
  const lume = new THREE.MeshStandardMaterial({ color: '#e9efd6', roughness: 0.6, emissive: '#cfe8b0', emissiveIntensity: 0.12 });
  const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.6, 0.16, 20).rotateX(Math.PI / 2), lume, 11), m4 = new THREE.Matrix4();
  for (let h = 1; h <= 11; h++) { const a = h * Math.PI / 6; dots.setMatrixAt(h - 1, m4.makeTranslation(Math.sin(a) * 14.0, Math.cos(a) * 14.0, Z_DIAL + 0.08)); }
  dial.add(dots);
  const tri = new THREE.Shape(); tri.moveTo(-1.0, 14.75); tri.lineTo(1.0, 14.75); tri.lineTo(0, 13.1); tri.closePath();
  const t12 = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.16, bevelEnabled: false }), lume); t12.position.z = Z_DIAL; dial.add(t12);
  part('Dial', dial, [0, 0, 7], 2);

  /* ---- 4. hands, set to 10:08 and 37 seconds ---- */
  const hands = new THREE.Group(), handMat = new THREE.MeshPhysicalMaterial({ color: D.hand, metalness: 0.6, roughness: 0.3 });
  const hand = (pts, lumePts, deg, z, mat = handMat) => {
    const grp = new THREE.Group(); grp.rotation.z = -deg * Math.PI / 180; grp.position.z = z;
    grp.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: 0.14, bevelEnabled: false }), mat));
    if (lumePts) { const l = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(lumePts.map(p => new THREE.Vector2(...p)))), lume); l.position.z = 0.15; grp.add(l); }
    hands.add(grp); return grp;
  };
  hand([[-0.7, -2.2], [0.7, -2.2], [1.0, 7.0], [0, 9.6], [-1.0, 7.0]], [[-0.4, 1.8], [0.4, 1.8], [0.58, 6.8], [0, 8.4], [-0.58, 6.8]], 10 * 30 + 8 * 0.5, Z_DIAL + 0.45);
  hand([[-0.55, -2.6], [0.55, -2.6], [0.8, 12.2], [0, 14.4], [-0.8, 12.2]], [[-0.3, 2.2], [0.3, 2.2], [0.44, 12.0], [0, 13.3], [-0.44, 12.0]], 8 * 6 + 3.7, Z_DIAL + 0.72);
  const red = new THREE.MeshStandardMaterial({ color: '#c8402a', roughness: 0.45 });   // GUESS: red seconds hand
  const sec = hand([[-0.2, -4.4], [0.2, -4.4], [0.11, 15.2], [-0.11, 15.2]], null, 37 * 6, Z_DIAL + 0.98, red);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 20), red); cw.rotation.x = Math.PI / 2; cw.position.set(0, -3.7, 0.07); sec.add(cw);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.25, 28), handMat); cap.rotation.x = Math.PI / 2; cap.position.z = Z_DIAL + 0.62; hands.add(cap);
  part('Hands', hands, [0, 0, 14], 3);

  /* ---- 5. bezel, 6. crystal ---- */
  part('Bezel', turned([[18.95, Z_MID1 + 0.05], [18.95, 3.5], [18.3, 4.75], [17.7, 5.0], [17.32, 5.0], [17.32, Z_GLASS0], [17.0, Z_GLASS0], [DIAL_R, Z_DIAL], [15.6, Z_DIAL]], bezelMat), [0, 0, 22], 4);
  part('Crystal', noShadow(turned([[0, Z_TOP], [16.95, Z_TOP], [17.28, Z_TOP - 0.3], [17.28, Z_GLASS0], [0, Z_GLASS0]], glass())), [0, 0, 32], 5);

  /* ---- 7. crown at 3 o'clock: a knurled knob on a short tube ---- */
  const crown = new THREE.Group(), teeth = 34, gear = new THREE.Shape();
  for (let i = 0; i < teeth * 2; i++) { const a = i * Math.PI / teeth, r = i % 2 ? 3.25 : 2.95; gear[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } gear.closePath();
  const knobGeo = new THREE.ExtrudeGeometry(gear, { depth: 2.5, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelOffset: -0.35, bevelSegments: 2 }); knobGeo.rotateY(Math.PI / 2);
  const knob = new THREE.Mesh(knobGeo, bezelMat); knob.position.set(20.45, 0, -0.7); crown.add(knob);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.4, 24), caseMat); tube.rotation.z = Math.PI / 2; tube.position.set(19.7, 0, -0.7); crown.add(tube);
  part('Crown', crown, [13, 0, 0], 6);

  /* ---- 8. case back: solid and engraved, or a steel ring with a glass window ---- */
  const back = new THREE.Group(), glassBack = pick.back.type === 'glass';
  const light = F.id === 'black' ? '#8b8d92' : '#6a6c71';
  const backTex = canvasTex(1024, (x, n) => {
    const c = n / 2, R = n / 2; x.fillStyle = F.colour; x.fillRect(0, 0, n, n); x.fillStyle = x.strokeStyle = light; x.textAlign = 'center'; x.textBaseline = 'middle';
    const ring = (text, rad, size) => { x.font = `600 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`; const step = 2 * Math.PI / text.length; for (let i = 0; i < text.length; i++) { x.save(); x.translate(c, c); x.rotate(i * step); x.fillText(text[i], 0, -rad); x.restore(); } };
    ring('STAINLESS STEEL  \u2022  SAPPHIRE CRYSTAL  \u2022  39 MM  \u2022  ', R * (glassBack ? 0.915 : 0.84), R * 0.062);
    if (!glassBack) { x.lineWidth = 2; for (const r of [0.7, 0.68, 0.36]) { x.beginPath(); x.arc(c, c, R * r, 0, 7); x.stroke(); }
      x.font = `700 ${R * 0.12}px "Helvetica Neue", Helvetica, Arial, sans-serif`; x.fillText('FIELD 39', c, c - R * 0.03); x.font = `500 ${R * 0.055}px "Helvetica Neue", Helvetica, Arial, sans-serif`; x.fillText('CONCEPT', c, c + R * 0.12); }
  });
  const backMat = new THREE.MeshPhysicalMaterial({ map: backTex, metalness: F.metal, roughness: Math.max(0.25, F.rough) });
  const OUT = 16.2;
  if (glassBack) {
    back.add(turned([[17.7, Z_MID0 - 0.05], [17.7, -4.9], [OUT, Z_BACK], [13.0, Z_BACK], [13.0, Z_MID0 - 0.05]], caseMat));
    const ringFace = new THREE.Mesh(new THREE.RingGeometry(13.0, OUT, 96), backMat); ringFace.rotation.y = Math.PI; ringFace.position.z = Z_BACK - 0.01; back.add(ringFace);
    back.add(noShadow(turned([[0, Z_BACK + 0.1], [12.7, Z_BACK + 0.1], [12.98, Z_BACK + 0.3], [12.98, -4.5], [0, -4.5]], glass())));
  } else {
    back.add(turned([[17.7, Z_MID0 - 0.05], [17.7, -4.9], [OUT, Z_BACK], [0, Z_BACK]], caseMat));
    const plateFace = new THREE.Mesh(new THREE.CircleGeometry(OUT, 96), backMat); plateFace.rotation.y = Math.PI; plateFace.position.z = Z_BACK - 0.01; back.add(plateFace);
  }
  // the ring texture is drawn for a disc of radius OUT; six slots for the case back tool
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.26, s = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 0.5), dark); s.position.set(Math.cos(a) * 16.95, Math.sin(a) * 16.95, -5.1); s.rotation.z = a + Math.PI / 2; s.rotation.order = 'ZYX'; back.add(s); }
  part('Case back', back, [0, 0, -28], 7);

  /* ---- 9. strap: two halves hung from the spring bars ---- */
  const S = pick.strap;
  const band = (h, t0, t1, mat) => {   // side outline of a strap half, pushed out to the strap width
    const N = 72, th = s => t1 + (t0 - t1) * Math.max(0, 1 - s / 34), outer = [], inner = [], pts = [];
    for (let i = 0; i <= N; i++) { const s = h.L * i / N, a = along(h, s), t = th(s) / 2; outer.push([a.y + a.n[0] * t, a.z + a.n[1] * t]); inner.push([a.y - a.n[0] * t, a.z - a.n[1] * t]); }
    const a0 = along(h, 0), a1 = along(h, h.L), r0 = th(0) / 2, r1 = th(h.L) / 2;
    pts.push(...outer); for (let k = 1; k < 8; k++) { const q = k * Math.PI / 8; pts.push([a1.y + r1 * (Math.cos(q) * a1.n[0] + Math.sin(q) * a1.d[0]), a1.z + r1 * (Math.cos(q) * a1.n[1] + Math.sin(q) * a1.d[1])]); }
    pts.push(...inner.reverse()); for (let k = 1; k < 8; k++) { const q = k * Math.PI / 8; pts.push([a0.y - r0 * (Math.cos(q) * a0.n[0] + Math.sin(q) * a0.d[0]), a0.z - r0 * (Math.cos(q) * a0.n[1] + Math.sin(q) * a0.d[1])]); }
    return { mesh: slab(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), STRAP_W, 0.55, mat, 0.9), th };
  };
  const buckle = (grp, h, th, mat) => {   // a frame buckle with a tongue, at the end of the short half
    const o = new THREE.Shape(), rr = (sh, w2, h2, r) => { sh.moveTo(-w2 + r, -h2); sh.lineTo(w2 - r, -h2); sh.quadraticCurveTo(w2, -h2, w2, -h2 + r); sh.lineTo(w2, h2 - r); sh.quadraticCurveTo(w2, h2, w2 - r, h2); sh.lineTo(-w2 + r, h2); sh.quadraticCurveTo(-w2, h2, -w2, h2 - r); sh.lineTo(-w2, -h2 + r); sh.quadraticCurveTo(-w2, -h2, -w2 + r, -h2); };
    rr(o, 12.6, 7, 2.5); const hole = new THREE.Path(); rr(hole, 10.2, 4.8, 1.2); o.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(o, { depth: 1.6, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelOffset: -0.4, bevelSegments: 3 }); geo.translate(0, 0, -0.8);
    grp.add(onStrap(new THREE.Mesh(geo, mat), h, h.L + 3.6, 0.4));
    const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 9.5, 14), mat); grp.add(onStrap(tongue, h, h.L + 4.2, 1.5));
    for (const s of [h.L - 9, h.L - 20]) { const t = th(s); grp.add(onStrap(new THREE.Mesh(new RoundedBoxGeometry(STRAP_W + 1.8, 4.6, t + 1.5, 3, 0.7), grp.userData.keeper), h, s)); }
  };
  const upper = new THREE.Group(), lower = new THREE.Group();
  if (S.type === 'bracelet') {
    // three-link steel bracelet. GUESS: it takes the same finish as the case (so black coated gives a black bracelet)
    const pitch = 7, links = (h, grp) => {
      const n = Math.floor((h.L - 8) / pitch), sideG = new RoundedBoxGeometry(4.7, pitch - 0.35, 3.3, 3, 1.2), midG = new RoundedBoxGeometry(10.0, pitch - 0.35, 3.5, 3, 1.2);
      const sides = new THREE.InstancedMesh(sideG, caseMat, n * 2), mids = new THREE.InstancedMesh(midG, bezelMat, n), o = new THREE.Object3D();
      for (let i = 0; i < n; i++) { for (const [k, sx] of [[0, -1], [1, 1]]) { onStrap(o, h, 4.5 + i * pitch, 0, sx * 7.45); o.updateMatrix(); sides.setMatrixAt(i * 2 + k, o.matrix); } onStrap(o, h, 4.5 + (i + 0.5) * pitch, 0, 0); o.updateMatrix(); mids.setMatrixAt(i, o.matrix); }
      grp.add(sides, mids); grp.add(onStrap(new THREE.Mesh(new RoundedBoxGeometry(STRAP_W, 4.6, 3.2, 3, 1.3), caseMat), h, 1.0));
      return 4.5 + n * pitch;
    };
    const b1 = { ...UP, L: 78 }, b2 = { ...DOWN, L: 92 };
    links(b1, upper); const end = links(b2, lower);
    lower.add(onStrap(new THREE.Mesh(new RoundedBoxGeometry(STRAP_W - 0.4, 9, 3.5, 3, 1.4), caseMat), b2, end + 2.6));   // folding clasp
  } else {
    const leather = S.type === 'leather';
    const mat = leather ? new THREE.MeshPhysicalMaterial({ color: S.colour, roughness: 0.82, metalness: 0, sheen: 0.15, sheenRoughness: 0.7, sheenColor: '#8a6240' })
      : new THREE.MeshPhysicalMaterial({ color: S.colour, roughness: 0.88, metalness: 0 });
    const t0 = leather ? 3.6 : 3.2, t1 = leather ? 2.3 : 2.6;
    const u = band(UP, t0, t1, mat), l = band(DOWN, t0, t1, mat); upper.add(u.mesh); lower.add(l.mesh);
    upper.userData.keeper = mat; buckle(upper, UP, u.th, steel);
    // seven adjustment holes in the long half
    for (let i = 0; i < 7; i++) { const s = DOWN.L - 22 - i * 6.5, hole = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.12, 20).rotateX(Math.PI / 2), dark); lower.add(onStrap(hole, DOWN, s, l.th(s) / 2 + 0.02)); }
    if (leather) {   // two rows of stitches along each half
      const thread = new THREE.MeshStandardMaterial({ color: S.stitch, roughness: 0.9 }), stGeo = new THREE.CapsuleGeometry(0.2, 1.5, 3, 8);
      for (const [h, bnd, grp] of [[UP, u, upper], [DOWN, l, lower]]) {
        const n = Math.floor((h.L - 6) / 2.7), st = new THREE.InstancedMesh(stGeo, thread, n * 2), o = new THREE.Object3D();
        for (let i = 0; i < n; i++) for (const [k, sx] of [[0, -1], [1, 1]]) { const s = 3 + i * 2.7; onStrap(o, h, s, bnd.th(s) / 2 + 0.03, sx * (STRAP_W / 2 - 1.7)); o.updateMatrix(); st.setMatrixAt(i * 2 + k, o.matrix); }
        grp.add(st);
      }
    } else {     // rubber: five ribs across each half, next to the case
      for (const [h, bnd, grp] of [[UP, u, upper], [DOWN, l, lower]]) for (let i = 0; i < 5; i++) { const s = 6 + i * 3.2; grp.add(onStrap(new THREE.Mesh(new RoundedBoxGeometry(STRAP_W - 3.4, 1.5, 0.9, 2, 0.4), mat), h, s, bnd.th(s) / 2)); }
    }
  }
  part('Strap, 12 o\u2019clock half', upper, [0, 20, -6], 8);
  part('Strap, 6 o\u2019clock half', lower, [0, -20, -6], 9);

  return g;
}
