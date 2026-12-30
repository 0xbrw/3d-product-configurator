// Everything a shopper can choose, and what it costs. No 3D in this file.
//
// SAMPLE DATA: a made-up desk lamp with made-up prices, so the page runs out of the box.
// Replace all of it with what the maker really sells. Write down where each number came from, and when.

export const PRODUCT = {
  brand: 'Sample',
  name: 'Desk Lamp',
  currency: 'USD',
  locale: 'en-US',
  base: { label: 'Lamp, without options', price: 120, grams: 1650 },
  orderUrl: '',   // the maker's own product or cart page. Leave empty to hide the button
  note: 'Sample product with made-up prices.',   // someone else's product: 'Unofficial demo. Not made with or approved by <brand>.' A concept: say the prices are samples
};

// One group per decision. The first choice of each group is the starting build.
//   kind 'colour' draws round swatches (each choice needs `colour`); anything else draws buttons.
//     Metal and dark paint render darker than their code. Add `swatch` to show a truer colour on the button.
//   apart: true is for a choice you can only see inside the product: picking it opens "Take apart".
//   look names a camera spot in product.js, so the camera goes to what just changed.
//   price and grams are added to the base. Leave grams out if you don't know it; never guess a price.
//     A price you could not find is `price: null`: the page then says "Price not listed" for builds that include it.
//     If the maker prices each combination instead of adding options up, give PRODUCT a function
//     priceFor(pick) that returns the price, or null when that combination's price is not known.
// Any other field (colour, finish, shape...) is yours: product.js reads it to draw the part.
export const GROUPS = [
  { id: 'shade', label: 'Shade', kind: 'colour', look: 'shade', choices: [
    { id: 'chalk', label: 'Chalk white', price: 0, colour: '#eeece6' },
    { id: 'moss', label: 'Moss green', price: 0, colour: '#4d5d43' },
    { id: 'clay', label: 'Clay red', price: 0, colour: '#a4523a' },
    { id: 'ink', label: 'Ink black', price: 0, colour: '#1c1d20' },
  ] },
  { id: 'arm', label: 'Arm', look: 'arm', choices: [
    { id: 'steel', label: 'Brushed steel', price: 0, colour: '#c9ccd0', rough: 0.38 },
    { id: 'brass', label: 'Brass', price: 35, grams: 40, colour: '#c8a35a', rough: 0.28 },
    { id: 'black', label: 'Matt black', price: 15, colour: '#232427', rough: 0.6 },
  ] },
  { id: 'base', label: 'Base', look: 'base', choices: [
    { id: 'round', label: 'Round, cast iron', price: 0, shape: 'round' },
    { id: 'block', label: 'Block, oak', price: 28, grams: -310, shape: 'block' },
  ] },
  { id: 'bulb', label: 'Bulb', look: 'shade', choices: [
    { id: 'warm', label: 'Warm, 2700 K', price: 0, colour: '#ffd9a0' },
    { id: 'cool', label: 'Cool, 4000 K', price: 4, colour: '#cfe0ff' },
  ] },
];
