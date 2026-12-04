// Tribe titles, and the one place that turns a title into words for a sentence.
// kinds get human titles to match their human names: a little something about them, then what they obviously are
export const KIND_MOD = ['Retired', 'Part-Time', 'Self-Taught', 'Night-Shift', 'Semi-Pro', 'Aspiring', 'Suburban', 'Freelance', 'Certified', 'Overcaffeinated', 'Reformed', 'Downtown', 'Off-Grid', 'Loud', 'Polite', 'Anxious', 'Undercover', 'Amateur', 'Veteran', 'Discount', 'Deluxe', 'Seasonal', 'Sleepy', 'Competitive', 'Small-Town', 'Weekend', 'Unlicensed', 'Retro', 'Gluten-Free', 'Honorary'];
export const KIND = {
  sun: ['Sunbather', 'Tanning Addict', 'Beach Bum', 'Solar Salesman', 'Lawn Chair Dad', 'Poolside Napper', 'Vitamin D Fan', 'Hammock Tester'],
  plant: ['Vegan Hippie', 'Granola Mom', 'Salad Influencer', 'Kombucha Brewer', 'Tofu Preacher', 'Market Regular', 'Yoga Instructor', 'Plant Parent', 'Smoothie Intern', 'Birdwatcher', 'Quinoa Dad', 'Herbal Tea Snob'],
  club: ['HOA President', 'Potluck Host', 'PTA Treasurer', 'Block Captain', 'Choir Alto', 'Scout Leader', 'Quilting Champ', 'Bake Sale Boss'],
  mix: ['Buffet Regular', 'Coupon Clipper', 'Flea Market Dealer', 'Gas Station Chef', 'Yard Sale Shark', 'Leftover Enjoyer', 'Food Truck Critic', 'Sample Collector', 'Snack Accountant', 'Brunch Crasher'],
  meat: ['Grill Master', 'Brisket Dad', 'Gym Bro', 'Steak Regular', 'Debt Collector', 'Car Salesman', 'Repo Agent', 'Protein Shaker', 'Wing Night Champ', 'Deli Menace'],
  para: ['Couch Surfer', 'Freeloader', 'Plus One', 'Rent Dodger', 'Fridge Raider', 'Wifi Borrower'],
  brood: ['Porch Pirate', 'Cookie Bandit', 'Midnight Snacker', 'Package Swiper', 'Pantry Burglar', 'Lunch Thief'],
};

const NOUNS = Object.values(KIND).flat();
const plural = n => (/Salesman$/.test(n) ? n.slice(0, -3) + 'men' : /Thief$/.test(n) ? n.slice(0, -1) + 'ves' : /(s|x|ch|sh)$/.test(n) ? n + 'es' : n + 's');
// "Anxious Tanning Addict" reads as "the Anxious Tanning Addicts tribe". Names a player made up are left as typed: "the Bowling Night tribe".
export function tribe(name, cap) {
  let n = String(name || 'unknown').trim().replace(/^the\s+/i, '').replace(/\s+tribe$/i, '');
  if (NOUNS.some(k => n === k || n.endsWith(' ' + k))) n = plural(n);
  return (cap ? 'The ' : 'the ') + n + ' tribe';
}
// short forms, for captions: "Anxious Quinoa Dad" is a "Quinoa Dad", and together they are the "Quinoa Dads". Names a player made up stay whole.
export const kindOf = name => { const n = String(name || 'stranger').trim(); return NOUNS.find(k => n === k || n.endsWith(' ' + k)) || n; };
export const nick = name => { const n = String(name || 'unknown').trim().replace(/^the\s+/i, '').replace(/\s+tribe$/i, ''), k = NOUNS.find(k => n === k || n.endsWith(' ' + k)); return k ? plural(k) : n + ' tribe'; };
