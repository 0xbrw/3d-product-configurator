# What was tested before publishing (30 December 2026)

Everything here was run in a cloud container with no graphics card, in headless Chromium.

| Test | Result |
|---|---|
| Starter page, untouched, through the checker | Passes. 11 choices clicked, prices add up, share link reopens the same build, phone view fits |
| Starter page shrunk to watch size (36 mm) and grown to sofa size (2.7 m) | Passes at both. Light, shadow and camera follow the size |
| Photo line-up mode | A tightly cropped flat picture lands on the model to within a pixel edge, at a different window shape |
| Plugin and marketplace files | `claude plugin validate` passes |
| A fresh agent, given only the skill, builds a keyboard from a written spec | Worked first time. About 15 minutes. In `examples/keyboard/` |
| A fresh agent, given only the skill, builds a watch from a written spec | Worked first time. About 15 minutes. In `examples/watch/` |
| Two fresh agents on two different Claude models, given only the skill, each build a real product (a bike bell) from three shop photos taken at an angle | Both worked first time, in 13 and 20 minutes. Both are recognisable at once next to the photo and still clearly renders. The closer one worked out the photo's camera before modelling. Not published here: it is someone else's product |
| Unknown prices, per-combination prices, and line-up from an angled photo | Each tried on a copy of the starter. All work |

## What the test builds found, and what changed

Every tester was asked to report everything that was wrong or unclear. All of it is fixed in this version:

- The line-up mode did not line up: the frame was measured loosely. Now it measures every corner.
- Glass drew as a solid white disc. The reference now gives a recipe that works on this page.
- See-through parts cast solid shadows. They no longer cast any.
- Small raised details (watch hands) cast no visible shadow. The shadow now covers just the product.
- Parts pulled downward in "Take apart" sank through the floor. The floor now drops with them.
- The triangle count ignored repeated parts (a keyboard's keys). It now counts them.
- The checker gave a false "still the sample" warning when a note said prices were samples.
- The checker warned about every part that stays put in "Take apart". One anchor part is now allowed.
- A choice you can only see inside the product (keyboard switches) showed the shopper nothing. A group can now say
  `apart: true`, and picking it opens the product.
- The skill had no path for a concept with no photos. It has one now.
- The studio light washed out pale colours. It is a little dimmer, and the reference says how to pick colours for it.
- A price that could not be found still showed a total. `price: null` now shows "Price not listed", and makers who price
  each combination are covered by `priceFor`.
- Tracing needed flat photos, and most shop photos are taken at an angle. The page can now lay a photo over any camera
  spot, and the reference says how to find the photo's angle.
- Bare metal looked flat. The reference now says how to give a metal part its own studio reflections.
- The checker left the previous run's pictures behind. It now clears its own.
- The page's lens made edges converge more than studio photos do. A camera spot can now set its own lens.

## Honest limits

- The results are clean product renders, not photographs. No surface grain on metal or leather unless you ask for it.
- Both examples were built from a spec with no photos, so shapes beyond the spec are the agent's guesses.
- Soft and organic products were not tested, and the skill tells Claude to say so.
- Tested in Chromium only. Not tested in Safari or Firefox, or on a real phone.
- The checker cannot judge looks. The skill makes Claude open the pictures, and you should too.
