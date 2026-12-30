# 3D Product Configurator: a free Claude skill

Give Claude one product, and it builds a 3D configurator for it as a plain web page: the shopper picks colours and
options, the product changes in 3D, and the price adds up. No 3D model files, no build step, no server.

It is the method I used to build 3D bike configurators with Claude, turned into a skill anyone can run on their own
product. From the [Brian FDE](https://www.youtube.com/@BrianFDE) channel.

![A keyboard built with the skill from a written spec](examples/keyboard.png)
![A watch built with the skill from a written spec](examples/watch.png)

Both were built by Claude from a short written spec, with no photos, in about 15 minutes each. They are in
[`examples/`](examples/).

## What you get

- **A skill** that walks Claude through the job: agree the scope, write the options and prices, sculpt the product one
  part at a time from photos, check it, hand it over.
- **A working starter page** (three.js): studio lighting, camera, option panel, price and weight, "Take apart",
  "Play build", save a picture, and a link that reopens the same build.
- **A checker** that opens the page in a real browser, clicks every choice, checks the price adds up, warns when a
  choice changes nothing, and saves pictures for Claude (and you) to look at.
- **A line-up mode** that lays a product photo over the 3D model, so shapes are measured, not guessed.

## Install

In Claude Code:

```
/plugin marketplace add 0xbrw/3d-product-configurator
/plugin install 3d-product-configurator@brianfde
```

Then ask for what you want:

> Build a 3D configurator for [my product]. Here is the product page: [link]. Photos are in ./ref.

Not on Claude Code? Download this repo and copy `skills/3d-product-configurator/` into `~/.claude/skills/`, or zip that
folder and upload it wherever your Claude app accepts skills.

The checker needs [Node](https://nodejs.org) and Playwright: `npm install playwright && npx playwright install chromium`.

## What it is good at, and what it is not

- **Good:** hard, manufactured products. Furniture, lamps, watches, speakers, luggage, appliances, tools, keyboards, bikes.
- **Not good:** soft or organic things. Clothes, shoes, food, plants. Use photos or a scanned model for those.
- **How real it looks depends on your reference photos** and on how many look-and-fix rounds Claude does. Straight-on
  studio photos and a spec sheet give the best result. With no photos you get a clean concept model, not a twin.
- It makes a front-end demo. Taking payment, stock and orders are up to your shop.

## Someone else's product?

You can build a demo of a product you don't own to show its maker what is possible. Keep "Unofficial demo" on the
page, use the maker's real options and prices, and don't publish their logos or artwork without permission.

## Tested

See [`TESTING.md`](TESTING.md) for what was run before this was published, and what was found.

## Licence

MIT. Use it for your own shop or your clients'.
