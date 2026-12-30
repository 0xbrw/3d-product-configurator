// The product itself, drawn from code. No downloaded 3D models.
//
// Rules the page relies on:
//   - Units are millimetres. +z is the front, +x is to the right in a front photo. The floor goes under the lowest point,
//     so stand the product the way a shop shows it.
//   - build() returns one THREE.Group. It is called again every time a choice changes, so read every colour and
//     shape from `pick` (pick.<group id> is the chosen entry from data.js).
//   - Anything a shopper would call a part gets userData = { part: 'Name', explode: [x, y, z], order: n }.
//     explode is how far (mm) it moves in "Take apart"; order is when it arrives in "Play build". One part can stay put.
//   - SPOTS are camera positions. `whole` is required. Others are named by `look` in data.js.
//     A spot is { dir, zoom, target, fov }. Only dir is needed. fov is the lens in degrees (32 if left out).
//     zoom 1 always fits the whole product; smaller is closer. Zoom is measured against the whole product,
//     so an add-on that makes the product bigger moves every close-up. Check close-ups with the biggest build.
//
// SAMPLE: a made-up desk lamp. Replace it with your product, one part at a time.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const SPOTS = {
  whole: { dir: [0.85, 0.38, 1.25], zoom: 1 },
  shade: { target: [128, 368, 0], dir: [0.5, -0.3, 1.2], zoom: 0.5 },
  arm: { target: [10, 300, 0], dir: [0.3, 0.3, 1.3], zoom: 0.8 },
  base: { target: [-40, 24, 0], dir: [0.7, 0.75, 1.2], zoom: 0.48 },
};

export function build(THREE, pick) {
  const g = new THREE.Group();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const part = (name, obj, explode, order, parent = g) => { obj.userData = { part: name, explode, order }; parent.add(obj); return obj; };
  // a straight round bar between two points
  const rod = (a, b, r, mat) => {
    const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 28), mat);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
  };

  /* materials: one per finish, reused by every mesh that has it */
  const metal = new THREE.MeshPhysicalMaterial({ color: pick.arm.colour, metalness: 1, roughness: pick.arm.rough });
  const paint = new THREE.MeshPhysicalMaterial({ color: pick.shade.colour, metalness: 0, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
  const inside = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.8, side: THREE.BackSide, emissive: pick.bulb.colour, emissiveIntensity: 0.55 });
  const glow = new THREE.MeshStandardMaterial({ color: pick.bulb.colour, emissive: pick.bulb.colour, emissiveIntensity: 0.75, roughness: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#1b1b1d', roughness: 0.85 });

  /* base: a turned iron disc, or an oak block */
  let top;
  if (pick.base.shape === 'block') {
    const oak = new THREE.MeshStandardMaterial({ color: '#b18a58', roughness: 0.68 });
    const b = new THREE.Mesh(new RoundedBoxGeometry(190, 36, 124, 5, 6), oak); b.position.set(-12, 18, 0); top = 36;
    part('Base', b, [0, -70, 0], 0);
  } else {
    const iron = new THREE.MeshStandardMaterial({ color: '#2b2c2f', metalness: 0.55, roughness: 0.62 });
    // the outline of half the disc, spun round the y axis
    const outline = [[0, 0], [88, 0], [92, 3], [92, 15], [86, 21], [30, 24], [0, 24]].map(([x, y]) => new THREE.Vector2(x, y));
    const b = new THREE.Mesh(new THREE.LatheGeometry(outline, 72), iron); b.position.set(-40, 0, 0); top = 24;
    part('Base', b, [0, -70, 0], 0);
  }

  /* arm: an upright, an elbow and a sloping bar */
  const foot = V(-60, top, 0), elbow = V(-60, 338, 0), tip = V(118, 428, 0);
  const arm = new THREE.Group();
  arm.add(rod(foot, elbow, 7, metal), rod(elbow, tip, 6, metal));
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 14, 32), metal); collar.position.set(-60, top + 7, 0); arm.add(collar);
  const knuckle = new THREE.Mesh(new THREE.SphereGeometry(11, 32, 20), metal); knuckle.position.copy(elbow); arm.add(knuckle);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 30, 24), rubber); knob.position.copy(elbow); knob.rotation.x = Math.PI / 2; arm.add(knob);
  part('Arm', arm, [-90, 40, 0], 1);

  /* head: the shade and the bulb hang from the tip, tilted forward and toward the front */
  const head = new THREE.Group(); head.position.copy(tip); head.rotation.set(-0.55, 0, -0.32); g.add(head);
  const cone = [[16, 6], [20, 0], [26, -14], [84, -104], [87, -106]].map(([x, y]) => new THREE.Vector2(x, y));
  const shade = new THREE.Group();
  shade.add(new THREE.Mesh(new THREE.LatheGeometry(cone, 72), paint));
  shade.add(new THREE.Mesh(new THREE.LatheGeometry(cone.map(p => new THREE.Vector2(Math.max(0, p.x - 1.2), p.y)), 72), inside));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 10, 32), metal); cap.position.y = 9; shade.add(cap);
  part('Shade', shade, [70, 80, 0], 3, head);
  const bulb = new THREE.Group();
  const globe = new THREE.Mesh(new THREE.SphereGeometry(26, 32, 20), glow); globe.position.y = -80; bulb.add(globe);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 44, 24), rubber); socket.position.y = -32; bulb.add(socket);
  part('Bulb', bulb, [0, -150, 0], 2, head);

  /* cable: a soft tube out of the back of the base */
  const path = new THREE.CatmullRomCurve3([V(-60, top - 6, -20), V(-66, 9, -70), V(-90, 4, -130), V(-150, 4, -190), V(-240, 4, -210)]);
  part('Cable', new THREE.Mesh(new THREE.TubeGeometry(path, 60, 3, 10), rubber), [0, 0, -90], 4);

  return g;
}
