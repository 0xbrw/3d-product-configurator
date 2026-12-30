# Sculpting a product from photos, in three.js

No downloaded models. Everything is built from outlines and sizes you read off photos. That keeps the page small,
lets every colour and option change live, and means you can say where every shape came from.

## Measure before you build

1. Find one size you can trust: the maker's spec sheet (overall height, width, wheel size, screen diagonal...).
2. Open the flat photo. Measure that same size in pixels. That gives you millimetres per pixel.
3. Read off the points of the outline in pixels, convert to millimetres, and write them into the code as numbers.
   Put a comment above them saying which photo and which known size you used.
4. A photo taken at an angle or with a wide lens lies. Prefer the maker's straight-on studio shots and drawings.

### Only angled photos

Most shop pictures are three-quarter views. You can still match them:

1. Find something in the photo whose true shape you know: a round part (it shows as an ellipse; how squashed it is
   tells you how far the camera is tilted), a box, or two parallel edges. Use it to estimate where the camera stood.
2. Add a camera spot called `match` to `SPOTS` with that direction, and build the first rough shape. Give it
   `fov: 20` or so: studio photos are taken with a long lens, and the page's normal lens (32 degrees) makes edges
   converge more than the photo does. Check which side the camera is on before you build; it is easy to mirror.
3. Open `?spot=match&trace=ref/photo.jpg`. The photo is laid over the whole stage. Adjust the spot's `dir`, `target`
   and `zoom` (and nudge the photo with `ts`, `tx`, `ty`) until the big outlines meet, then leave the camera alone and
   fix the model instead.
4. Everything the photo does not show (the far side, the underside) is your guess. Say so at hand-over, and say the
   sizes are approximate unless you had a real measurement.

## Pick the right way to make each shape

| The part is... | Use | Notes |
|---|---|---|
| Round and turned (knob, lens, wheel, vase, leg) | `LatheGeometry` | Trace half the side outline as `Vector2` points, **from the bottom up**; 48 to 96 segments. Listed top-down, the faces point inward and a solid part looks see-through |
| Flat with an outline (plate, bracket, case side, logo plaque) | `ExtrudeGeometry` from a `Shape` | Turn on `bevelEnabled` with a small bevel (0.3 to 2 mm) |
| A box with soft edges (speaker, phone, drawer, cushion block) | `RoundedBoxGeometry` (three/addons) | Real products almost never have razor edges. Its faces are flat: for a dished or domed top (a keycap, a seat) place the points yourself |
| A tube or cable that bends | `TubeGeometry` along a `CatmullRomCurve3` | 8 to 16 radial segments is enough for thin tubes |
| A straight bar between two points | `CylinderGeometry`, placed and turned | The sample `rod()` helper does this |
| A curved panel (car door, helmet, shell) | A grid of points you place yourself in a `BufferGeometry`, then `computeVertexNormals()` | Slowest to get right. Do it last |
| Repeated many times (keys, spokes, screws, slats) | `InstancedMesh` | One geometry, one draw call |

Holes: put a `Path` in `shape.holes` before extruding. Avoid boolean (CSG) libraries; they are slow and fragile.

Two things three.js does that catch people out:

- **`LatheGeometry` rounds every corner** of the outline, so a crisp edge looks soft. Where you want a hard edge, put
  the same point in twice.
- **`ExtrudeGeometry` looks faceted** on curved outlines. Pass the result through `toCreasedNormals(geometry, 0.5)`
  from `three/addons/utils/BufferGeometryUtils.js` to smooth the curves and keep the real edges.

See-through parts (glass, clear plastic) cast no shadow on this page. To stop any other mesh casting one, set
`mesh.userData.noShadow = true`.

Small things that make it look real:

- **Bevel every edge** a little. Sharp edges catch no light and read as computer graphics.
- **Gaps and seams.** Leave a 0.3 to 1 mm gap, or a thin dark inset, where two real parts meet.
- **Thickness.** A lampshade or a shell has an inside. Give it one (a second surface with `BackSide`).
- **Feet, screws, ports, stitching.** A few correct small details sell the whole thing.

## Materials

Use `MeshPhysicalMaterial` (or `MeshStandardMaterial` when you need nothing extra). The page already has studio
lighting and reflections, so these settings are usually enough:

| Finish | Settings |
|---|---|
| Gloss paint, lacquer | `metalness 0, roughness 0.35 to 0.5, clearcoat 0.6 to 1, clearcoatRoughness 0.1 to 0.3` |
| Matt paint, powder coat | `metalness 0, roughness 0.6 to 0.8` |
| Polished metal | `metalness 1, roughness 0.15 to 0.25`. Below about 0.12 the studio reflections show steps |
| Brushed or anodised metal | `metalness 1, roughness 0.3 to 0.5` |
| Cast iron, raw steel | `metalness 0.5 to 0.7, roughness 0.55 to 0.7` |
| Plastic | `metalness 0, roughness 0.4 to 0.6` |
| Rubber | `metalness 0, roughness 0.8 to 0.95`, colour not pure black (`#1b1b1d`) |
| Wood | `metalness 0, roughness 0.6 to 0.75`; a grain texture helps a lot (draw one on a canvas) |
| Glass, clear plastic | `transparent true, opacity 0.1 to 0.2, roughness 0.05, metalness 0, depthWrite false`. Not `transmission`: on this page's see-through background it draws as a solid white disc |
| Fabric, leather | `roughness 0.8 to 1`, plus `sheen 0.5 to 1` for cloth |
| Something that lights up | `emissive` set to the light's colour, `emissiveIntensity 1 to 2` |

- Take colours from the maker's own swatches or a straight-on photo, then compare your render with the photo and
  adjust. The studio light is bright: pale colours wash out toward white (go a little darker and less saturated than the
  swatch), and metals and dark paints come out darker than their code (go lighter). Always judge on a screenshot.
- Make one material per finish and reuse it. `build()` runs again on every choice, so read colours from `pick`.
- **Metal that looks flat:** bare metal shows whatever it reflects, and the stock studio is plain. For a hero metal
  part, draw your own reflection picture on a canvas (a dark field with two or three soft white strips, like studio
  light boxes), turn it into a texture with `mapping = THREE.EquirectangularReflectionMapping`, and set it as that
  material's `envMap`. For brushed metal, a canvas of fine streaks as `roughnessMap` gives the grain.
- Lettering and simple marks: draw text on a `<canvas>`, use it as a `CanvasTexture` on a thin plane or as the
  material map. Set `texture.colorSpace = THREE.SRGBColorSpace`. Do not ship a brand's logo file unless the user has
  the right to it.

## Keep it light

- Aim for under about 500,000 triangles in total. The checker prints the count.
- Lathe and tube segments are the usual waste. 64 round the lathe is plenty for most parts.
- Textures no larger than 2048 px, and only where a flat colour will not do.

## Know when to stop

Compare with the photo at the size a shopper will see it. If you cannot tell them apart at a glance from the front and
the side, move on to the next part. If a part still looks wrong after three passes, tell the user which one and why
(usually: no straight-on photo of it).
