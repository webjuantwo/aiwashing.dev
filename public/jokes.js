// Copy an object to add a joke. Keep IDs stable: shared links use them.
// Product names are also matched by the site and /wash/<product>.
export const jokes = [
  {
    id: 'water-bottle',
    product: 'Water Bottle',
    pitch: 'Predicts when you need a drink by waiting for you to unscrew the cap.',
    reality: 'A bottle. You’re the sensor.',
  },
  {
    id: 'toaster',
    product: 'Toaster',
    pitch: 'Learns exactly how you like your toast and remembers your preference indefinitely.',
    reality: 'The dial stays where you left it.',
  },
  {
    id: 'mirror',
    product: 'Mirror',
    pitch: 'Generates a photorealistic avatar of you in real time, entirely on-device.',
    reality: 'Light bouncing off glass.',
  },
  {
    id: 'doorbell',
    product: 'Doorbell',
    pitch: 'Detects visitors with remarkable accuracy, provided they identify themselves first.',
    reality: 'They press the button.',
  },
  {
    id: 'spreadsheet',
    product: 'Spreadsheet',
    pitch: 'Our autonomous finance agent closes the books every Friday at 11:47 p.m.',
    reality: 'It’s Sandra. She’d like a raise.',
  },
  {
    id: 'pencil',
    product: 'Pencil',
    pitch: 'Puts generative AI at your fingertips. Flip it over to remove hallucinations.',
    reality: 'Graphite and a little rubber.',
  },
  {
    id: 'umbrella',
    product: 'Umbrella',
    pitch: 'Predicts rainfall with 100% accuracy after the first drop hits your forehead.',
    reality: 'You got wet.',
  },
  {
    id: 'light-switch',
    product: 'Light Switch',
    pitch: 'Our proprietary binary classifier makes one of two decisions in milliseconds.',
    reality: 'You do all the fucking work.',
  },
  {
    id: 'shopping-cart',
    product: 'Shopping Cart',
    pitch: 'Personalizes your route through the supermarket in ways even you can’t predict.',
    reality: 'One wheel is fucked.',
  },
];

// Fallbacks for anything without its own joke. The visitor supplies the product.
export const templates = [
  {
    id: 'agent',
    pitch: 'Our autonomous agent learns your preferences by watching you do everything yourself.',
    reality: 'You’re the agent.',
  },
  {
    id: 'manual',
    pitch: 'Now with a proprietary language model trained on the entire user manual.',
    reality: 'We read the box.',
  },
  {
    id: 'pricing',
    pitch: 'Now available with AI for just $19 a month. Cancel anytime to keep all the features.',
    reality: 'We changed the pricing page.',
  },
  {
    id: 'sticker',
    pitch: 'Our engineers spent six months integrating AI without disrupting a single existing feature.',
    reality: 'They put a sticker on it.',
  },
];
