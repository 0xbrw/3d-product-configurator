---
name: 3d-product-configurator
description: Build a 3D product configurator as a plain web page - a shopper picks colours and options, sees the real product change in 3D, and the price adds up. Use when the user asks for a 3D configurator, a "build your own" or customizer page, a 3D product viewer with options, or wants to show how a product could be sold like a car configurator. Works best for hard-surface products (furniture, lamps, watches, speakers, luggage, appliances, tools, bikes, keyboards). Includes a working starter page and a browser checker.
---

# 3D product configurator

You are going to build one product, drawn from code, on a page with no build step. The starter in `template/` already
has the stage, camera, option panel, price, "Take apart", "Play build", picture and share link. Your work is the
product itself and its data. Paths below are relative to the folder this file is in.

**What it is good at:** hard, manufactured shapes. **What it is bad at:** soft or organic things (clothes, shoes, food,
plants, faces). For those, tell the user a photo set or a scanned model will look better, and offer the configurator
for the options only.

## 0. Agree the scope first

Ask, or read from what the user gave you:

1. **Which one product.** One product done well beats a catalogue. Say so if they ask for many.
2. **What can be chosen.** Only options the maker really sells, unless the user says it is a concept.
3. **Whose product it is.** If it is not the user's own, the page says "Unofficial demo. Not made with or approved by
   <brand>." Use the maker's names for things, but do not copy logo files or artwork without the user saying they have
   the right to. Lettering you need can be drawn as plain text.
4. **Reference pictures, or a spec.** For a product that exists you need flat, straight-on photos (front and side at
   least) and one or two known sizes. If you cannot fetch them, ask the user to drop them in a `ref/` folder. Do not
   sculpt from memory and call it accurate. For a **concept with no photos**, go by the user's written spec: build to
   its sizes, mark everything the spec does not say as your guess in a comment, and list those guesses at hand-over.

## 1. Start from the template and prove it runs

```bash
mkdir -p <project> && cp -r template/. <project>/      # the user's project folder
node <skill folder>/scripts/check.cjs <project>
```

The checker needs Node and Playwright (`npm install playwright && npx playwright install chromium`). It serves the
folder itself, opens the page in a real browser, clicks every choice, checks the price adds up, prints the size as
drawn, and saves pictures to `<project>/check/`. Run it now, on the untouched sample lamp, so you know the tools work
before you change anything. Without a graphics card it takes a minute or two.

For the user to look at it: `cd <project> && python3 -m http.server 8000`, then http://localhost:8000. That command
keeps running, so start it in the background or leave it to the user.

## 2. Write the data before any 3D (`data.js`)

- One group per decision, in the order a shopper decides. The first choice of each group is the starting build.
- Prices: the maker's own, read today. Put the source and the date in a comment beside them. **Never guess a price or
  a weight.** A price you cannot find is `price: null`; the page then says "Price not listed" instead of a wrong total.
  Tell the user which ones are missing. If the maker prices each combination (Small in Brass, Large in Black...)
  instead of adding options up, use `PRODUCT.priceFor` (see the comments in `data.js`).
- If the product is a concept or the user asked for sample numbers, say so in `PRODUCT.note`.
- Extra fields on a choice (colour, shape, size, finish) are yours. `product.js` reads them.

## 3. Sculpt the product one part at a time (`product.js`)

Read `references/sculpting.md` before you start. The rules the page relies on are at the top of `product.js`:
millimetres, +z is the front, parts carry `userData.part`, `explode` and `order`. The floor is put under the lowest
point, so stand the product the way it is shown in a shop: a chair on its legs, a watch upright with the strap open
behind it, a bag standing. Say in a comment why you chose that pose.

Work in passes. **One part per pass**, biggest silhouette first:

1. Measure it on the reference photo (see the reference file for how).
2. Build it.
3. Lay it over the photo: `http://localhost:8000/?view=side&trace=ref/side.jpg`. Screenshot it and look. Edges should
   meet. `view` is `front`, `back`, `side`, `left` or `top`; nudge the photo with `ts` (scale), `tx`, `ty` (pixels),
   `op` (opacity) or `blend=difference`. Crop the photo tight to the product first.
4. Look at a close-up in the normal page. Fix what is wrong. Only then start the next part.

With **only angled photos** (most shop pictures), read "Only angled photos" in the reference file: you add a camera
spot at the photo's angle and lay the photo over that (`?spot=match&trace=ref/photo.jpg`).

With no photos (a concept), steps 1 and 3 become: take the sizes from the spec, then run the checker and compare the
"Size as drawn" line and the flat views (`?view=front`, `side`, `top`) with the spec.

Do not write the whole product in one go and hope. Each pass you skip shows up as a part that looks "roughly right",
and a product that is roughly right looks cheap next to the real photos.

Then:

- **Wire every choice.** Each one must change something you can see. If it only shows inside the product (the
  switches under a keyboard's keys, a watch movement), give its group `apart: true` so picking it opens the product.
- **Camera spots.** Add one per group to `SPOTS` so the camera goes to what just changed. Keep `whole`.
- **Take apart.** Give each part an `explode` direction that pulls it away the way it really comes off, and an `order`
  for the build film. One part, the one the others come off, can stay put.

## 4. Check, look, fix

```bash
node <skill folder>/scripts/check.cjs <project>
```

Fix every FAIL. Read every warning and either fix it or be able to say why it is fine. Then **open the pictures in
`check/` and look at them yourself**: first view, each choice, taken apart, phone. The script cannot tell whether the
product looks right. Compare against the reference photos side by side. Repeat until you would show it to the maker.

## 5. Hand over

Tell the user, plainly:

- How to open it (`python3 -m http.server 8000`) and how to put it online (any static host: Vercel, Netlify,
  GitHub Pages. No build step, no keys).
- Where every price came from and when it was read, and which ones you could not find.
- What you sculpted from photos, and what you could not see in them and guessed.
- What the checker said on the last run.

Do not say it "works for any product" or that it matches the real thing unless you checked that.

## Things that go wrong

| What you see | Usual cause |
|---|---|
| Blank stage, or the checker says the product fills under 2% | Units are not millimetres, or the product is not near y = 0 |
| A choice changes nothing | `build()` did not read `pick.<group>`, or a material is shared and set once |
| Looks like plastic | Wrong material settings. See the materials table in the reference file |
| Glass is a solid white disc | `transmission` does not work on this page's see-through background. Use the glass row of the materials table |
| Small raised details look flat | They are too thin to catch a shadow. Give them real height (0.3 mm or more on a watch dial) and a bevel |
| Looks cartoonish next to photos | Too few passes. Edges too sharp (add small bevels), proportions off (use the overlay) |
| Slow on a phone | Too many triangles (the checker counts them) or textures over 2048 px |
| Page error about `three` | No internet. three.js loads from a CDN |
