// Tribe titles, and the one place that turns a title into words for a sentence.
// a crew gets a street title: a little something about them, then what they obviously are for a living
export const KIND_MOD = ['Back-Alley', 'Two-Bit', 'Shady', 'Crooked', 'Dirty', 'Low-Rent', 'Strung-Out', 'Busted', 'Greasy', 'Sleazy', 'Washed-Up', 'Wanted', 'Paroled', 'Backstabbing', 'Cutthroat', 'Gutter', 'East Side', 'West Side', 'South Side', 'Dockside', 'Midnight', 'Bootleg', 'Grimy', 'No-Good', 'Heavy', 'Mean', 'Broke', 'Mouthy', 'Hardboiled', 'Skid Row'];
export const KIND = {
  sun: ['Corner Loafer', 'Stoop Sitter', 'Rooftop Lookout', 'Park Bench Bum', 'Sidewalk Drifter', 'Tanning Hustler', 'Porch Squatter', 'Soapbox Preacher'],
  plant: ['Leaf Runner', 'Moss Pusher', 'Fungus Cook', 'Spore Dealer', 'Salad Smuggler', 'Mulch Mule', 'Mushroom Mule', 'Green Fiend', 'Compost Bootlegger', 'Crumb Runner', 'Sprout Fence', 'Weed Whacker'],
  club: ['Street Crew Regular', 'Block Boy', 'Social Club Regular', 'Union Goon', 'Racketeer', 'Alley Choirboy', 'Neighborhood Fixer', 'Corner Boy'],
  mix: ['Pawn Shop Rat', 'Dumpster Diver', 'Hustler', 'Grifter', 'Card Shark', 'Swindler', 'Scrap Peddler', 'Chop Shop Hand', 'Loan Shark', 'Con Artist'],
  meat: ['Leg Breaker', 'Enforcer', 'Hitter', 'Butcher', 'Cleaver', 'Knuckle Dragger', 'Repo Thug', 'Torpedo', 'Bone Collector', 'Kneecapper'],
  para: ['Leech', 'Bloodsucker', 'Mooch', 'Freeloader', 'Shakedown Artist', 'Hanger-On'],
  brood: ['Egg Snatcher', 'Cradle Robber', 'Pickpocket', 'Cat Burglar', 'Egg Thief', 'Porch Pirate'],
};

const NOUNS = Object.values(KIND).flat();
const plural = n => (/-On$/.test(n) ? n.slice(0, -3) + 's-On' : /Thief$/.test(n) ? n.slice(0, -1) + 'ves' : /(s|x|ch|sh)$/.test(n) ? n + 'es' : n + 's');
// "Anxious Tanning Addict" reads as "the Anxious Tanning Addicts tribe". Names a player made up are left as typed: "the Bowling Night crew".
export function tribe(name, cap) {
  let n = String(name || 'unknown').trim().replace(/^the\s+/i, '').replace(/\s+(?:tribe|crew)$/i, '');
  if (NOUNS.some(k => n === k || n.endsWith(' ' + k))) n = plural(n);
  return (cap ? 'The ' : 'the ') + n + ' crew';
}
// short forms, for captions: "Anxious Quinoa Dad" is a "Quinoa Dad", and together they are the "Quinoa Dads". Names a player made up stay whole.
export const kindOf = name => { const n = String(name || 'stranger').trim(); return NOUNS.find(k => n === k || n.endsWith(' ' + k)) || n; };
export const nick = name => { const n = String(name || 'unknown').trim().replace(/^the\s+/i, '').replace(/\s+(?:tribe|crew)$/i, ''), k = NOUNS.find(k => n === k || n.endsWith(' ' + k)); return k ? plural(k) : n + ' crew'; };
