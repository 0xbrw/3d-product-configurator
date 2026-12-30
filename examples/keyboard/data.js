// Everything a shopper can choose, and what it costs. No 3D in this file.
//
// CONCEPT PRODUCT: the owner's own keyboard design. There is no maker price list.
// Every price below is a sample number given by the owner in the brief (read 2026-12-30). None is guessed.
// No weight was given, so no grams anywhere (the page hides the weight when there is none).

export const PRODUCT = {
  brand: 'Concept',
  name: '75% Keyboard',
  currency: 'USD',
  locale: 'en-US',
  base: { label: 'Keyboard, aluminium case', price: 159 },
  orderUrl: '',
  note: 'Concept product, drawn from its spec. Prices are sample numbers, not a price list.',
};

// Extra fields read by product.js:
//   case:   colour = anodised aluminium colour
//   caps:   alpha / mod / accent = keycap colours for letters, modifiers and accent keys (Esc, Enter, arrows);
//           ink* = legend colour on each
//   switch: stem = colour of the switch stem (only seen in "Take apart")
//   rest:   wood = false or a wood colour
export const GROUPS = [
  { id: 'case', label: 'Case colour', kind: 'colour', look: 'case', choices: [
    { id: 'silver', label: 'Silver', price: 0, colour: '#d0d2d6' },
    { id: 'black', label: 'Black', price: 0, colour: '#46474c' },
    { id: 'navy', label: 'Navy', price: 10, colour: '#26365a' },
    { id: 'sand', label: 'Sand', price: 10, colour: '#cdbb9c' },
  ] },
  { id: 'caps', label: 'Keycap set', look: 'caps', choices: [
    { id: 'white', label: 'White', price: 0, alpha: '#c6c4bd', mod: '#c6c4bd', accent: '#c6c4bd', inkAlpha: '#3a3c40', inkMod: '#3a3c40', inkAccent: '#3a3c40' },
    { id: 'charcoal', label: 'Charcoal, orange accents', price: 0, alpha: '#45474c', mod: '#45474c', accent: '#ea7227', inkAlpha: '#e9e8e4', inkMod: '#e9e8e4', inkAccent: '#2a2b2e' },
    { id: 'cream-green', label: 'Cream and green', price: 25, alpha: '#efe6cf', mod: '#5d7f62', accent: '#5d7f62', inkAlpha: '#3f6045', inkMod: '#efe6cf', inkAccent: '#efe6cf' },
  ] },
  { id: 'switch', apart: true, label: 'Switches', look: 'switch', choices: [
    { id: 'red', label: 'Linear red', price: 0, stem: '#d5292b' },
    { id: 'brown', label: 'Tactile brown', price: 0, stem: '#7b4a2c' },
    { id: 'blue', label: 'Clicky blue', price: 0, stem: '#2f6fd0' },
  ] },
  { id: 'rest', label: 'Wrist rest', look: 'rest', choices: [
    { id: 'none', label: 'None', price: 0, wood: false },
    { id: 'walnut', label: 'Walnut', price: 39, wood: '#553828' },
  ] },
];
