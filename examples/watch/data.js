// Everything a shopper can choose, and what it costs. No 3D in this file.
//
// CONCEPT PRODUCT: the user's own 39 mm steel field watch. There is no maker's price list.
// Every price below is a sample number the user made up and gave in the brief on 2026-12-30:
//   base $420, black coating +$40, steel bracelet +$90, glass back +$60, everything else +$0.
// No weights were given, so none are shown (never guess a weight).

export const PRODUCT = {
  brand: 'Concept',
  name: 'Field Watch 39',
  currency: 'USD',
  locale: 'en-US',
  base: { label: 'Watch, without options', price: 420 },
  orderUrl: '',
  note: 'Concept product, drawn from a written spec. Prices are sample numbers, not real ones.',
};

// Extra fields are read by product.js:
//   finish: colour / metal / rough for the case, bezelRough for the bezel
//   dial:   colour of the dial, ink for the printing, hand for the hands
//   strap:  type, plus colours
//   back:   type
export const GROUPS = [
  { id: 'finish', label: 'Case finish', look: 'case', choices: [
    { id: 'brushed', label: 'Brushed steel', price: 0, colour: '#c9ccd0', metal: 1, rough: 0.42, bezelRough: 0.14 },
    { id: 'polished', label: 'Polished steel', price: 0, colour: '#d9dbdf', metal: 1, rough: 0.1, bezelRough: 0.08 },
    { id: 'black', label: 'Black coated', price: 40, colour: '#2c2d31', metal: 0.7, rough: 0.42, bezelRough: 0.3 },
  ] },
  { id: 'dial', label: 'Dial colour', kind: 'colour', look: 'dial', choices: [
    { id: 'black', label: 'Black', price: 0, colour: '#17181a', ink: '#ece6d4', hand: '#e9e9e6' },
    { id: 'cream', label: 'Cream', price: 0, colour: '#e8dfc8', ink: '#1d1d1f', hand: '#1d1d1f' },
    { id: 'green', label: 'Forest green', price: 0, colour: '#23402f', ink: '#ece6d4', hand: '#e9e9e6' },
    { id: 'navy', label: 'Navy', price: 0, colour: '#1a2a4a', ink: '#ece6d4', hand: '#e9e9e6' },
  ] },
  { id: 'strap', label: 'Strap', look: 'strap', choices: [
    { id: 'leather', label: 'Brown leather', price: 0, type: 'leather', colour: '#4f2f1a', stitch: '#d8c8a2' },
    { id: 'rubber', label: 'Black rubber', price: 0, type: 'rubber', colour: '#1b1b1d' },
    { id: 'bracelet', label: 'Steel bracelet', price: 90, type: 'bracelet' },
  ] },
  { id: 'back', label: 'Case back', look: 'back', choices: [
    { id: 'solid', label: 'Solid', price: 0, type: 'solid' },
    { id: 'glass', label: 'Glass, shows the movement', price: 60, type: 'glass' },
  ] },
];
