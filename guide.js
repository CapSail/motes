// The in-app guide and the About page. Sense and action lists are built from the engine's own names so they can't go stale.
import { IN_NAMES, OUT_NAMES } from './sim.js';
export const VERSION = '5';
export const RELEASED = 'December 2026';

const SENSE = {
  bias: 'a constant 1, so a neuron can have a built-in lean',
  energy: 'how full its energy tank is', age: 'how close it is to old age', speed: 'how fast it is moving right now',
  plant_f: 'plant food: how far ahead (+) or behind (−) the nearest pellet is, stronger when closer',
  plant_s: 'plant food: how far to the left (+) or right (−)',
  meat_f: 'meat (corpse bits): ahead or behind', meat_s: 'meat: left or right',
  mote_f: 'nearest other mote: ahead or behind', mote_s: 'nearest other mote: left or right', mote_p: 'nearest other mote: how close it is',
  mote_size: 'that mote is bigger (+) or smaller (−) than me', mote_kin: '+1 if it is my tribe, −1 if not',
  mote_diet: 'that mote is a hunter (+) or a grazer (−)', mote_e: 'how full its energy tank is',
  kin_f: 'nearest member of my own tribe: ahead or behind', kin_s: 'nearest member of my own tribe: left or right',
  dens: 'how crowded it is around me', kincount: 'how many of my own tribe are near',
  wall_l: 'a wall or the dish edge close on my left', wall_f: 'a wall straight ahead', wall_r: 'a wall on my right',
  on_farm: 'standing on a farm', on_nest: 'standing on a nest', on_gran: 'standing on a granary', gran_store: 'how much energy is stored in the granary I stand on',
  temp: 'too hot (+) or too cold (−) for my body', tox: 'toxin under me', light: 'daylight', sick: 'I am infected',
  ch_a: 'how strong the red smell (blood and alarm) is here', ch_b: 'how strong the green smell (food trail) is here', ch_c: 'how strong the blue smell (territory) is here',
  ga_f: 'red smell is stronger ahead (+) or behind (−)', ga_s: 'red smell is stronger to the left (+) or right (−)',
  gb_f: 'green smell ahead or behind', gb_s: 'green smell left or right', gc_f: 'blue smell ahead or behind', gc_s: 'blue smell left or right',
  clock: 'an internal ticking clock (lets a brain pulse, zigzag or time things)', noise: 'random static (lets a brain wander and try things)',
  hurt: 'I was just bitten, drained or poisoned', contact: 'something is touching me',
  mote_armor: 'how armored the nearest mote is', mote_bite: 'the nearest mote is biting right now (a danger signal)',
  mote_rel: 'is the nearest mote family? +1 parent or child, +0.5 sibling, 0 not related',
  mote_friend: 'how much I like the nearest mote: up to +1 for a close friend, −1 for a grudge',
  friend_f: 'my nearest friend: ahead or behind', friend_s: 'my nearest friend: left or right',
  nut: 'how rich the soil is under me (+ rich, − poor)', mem_food_f: 'remembered food: ahead (+) or behind (−), fading over ~15s', mem_food_s: 'remembered food: left (+) or right (−)', mem_food_t: 'how fresh the food memory is (1 = just seen, 0 = forgotten)',
  mem_foe_f: 'where I last got hurt: ahead or behind', mem_foe_s: 'where I last got hurt: left or right', mem_foe_t: 'how fresh that memory is', mood: 'slow mood: fed and content (+) or hungry (−)',
  prey_f: 'the nearest creature of another tribe that I could eat: ahead or behind', prey_s: 'that prey: left or right', prey_p: 'that prey: how close',
  threat_f: 'the nearest creature that bites and is not tiny: ahead or behind', threat_s: 'that threat: left or right', threat_p: 'that threat: how close',
  fooddens: 'how much food lies all around me (a rich place or a poor one)', crowd_f: 'the middle of the crowd around me: ahead or behind', crowd_s: 'the middle of the crowd: left or right',
  fam_f: 'my nearest relative: ahead or behind', fam_s: 'my nearest relative: left or right', famcount: 'how many relatives are near me',
};
// short plain names for the brain panel. [low or negative, high or positive]; one entry means "how strong".
export const IN_LABEL = {
  bias: ['Always on'], energy: ['Low on energy', 'Full of energy'], age: ['Young', 'Getting old'], speed: ['Speed'],
  plant_f: ['Plant food behind', 'Plant food ahead'], plant_s: ['Plant food on the right', 'Plant food on the left'],
  meat_f: ['Meat behind', 'Meat ahead'], meat_s: ['Meat on the right', 'Meat on the left'],
  mote_f: ['Creature behind', 'Creature ahead'], mote_s: ['Creature on the right', 'Creature on the left'], mote_p: ['A creature is close'],
  mote_size: ['Neighbour is smaller', 'Neighbour is bigger'], mote_kin: ['Neighbour is another tribe', 'Neighbour is my tribe'], mote_diet: ['Neighbour eats plants', 'Neighbour eats meat'], mote_e: ['Neighbour is full of energy'],
  kin_f: ['My tribe behind', 'My tribe ahead'], kin_s: ['My tribe on the right', 'My tribe on the left'], dens: ['Crowded around me'], kincount: ['Many of my tribe near'],
  wall_l: ['Wall on my left'], wall_f: ['Wall ahead'], wall_r: ['Wall on my right'],
  on_farm: ['Standing on a farm'], on_nest: ['Standing on a nest'], on_gran: ['Standing on a granary'], gran_store: ['Granary is stocked'],
  temp: ['Too cold', 'Too hot'], tox: ['Poison here'], light: ['Dark', 'Daylight'], sick: ['I am sick'],
  ch_a: ['Red smell here'], ch_b: ['Green smell here'], ch_c: ['Blue smell here'],
  ga_f: ['Red smell behind', 'Red smell ahead'], ga_s: ['Red smell on the right', 'Red smell on the left'],
  gb_f: ['Green smell behind', 'Green smell ahead'], gb_s: ['Green smell on the right', 'Green smell on the left'],
  gc_f: ['Blue smell behind', 'Blue smell ahead'], gc_s: ['Blue smell on the right', 'Blue smell on the left'],
  clock: ['Inner clock'], noise: ['Random urge'], hurt: ['Just got hurt'], contact: ['Touching something'], mote_armor: ['Neighbour is armored'], mote_bite: ['Neighbour is biting'],
  mote_rel: ['Neighbour is family'], mote_friend: ['Neighbour is an enemy', 'Neighbour is a friend'],
  friend_f: ['Friend behind', 'Friend ahead'], friend_s: ['Friend on the right', 'Friend on the left'], fam_f: ['Relative behind', 'Relative ahead'], fam_s: ['Relative on the right', 'Relative on the left'], famcount: ['Relatives near'],
  mem_food_f: ['Remembered food behind', 'Remembered food ahead'], mem_food_s: ['Remembered food on the right', 'Remembered food on the left'], mem_food_t: ['Food memory is fresh'],
  mem_foe_f: ['Danger spot behind', 'Danger spot ahead'], mem_foe_s: ['Danger spot on the right', 'Danger spot on the left'], mem_foe_t: ['Danger memory is fresh'],
  mood: ['Gloomy', 'Content'], nut: ['Poor soil', 'Rich soil'],
  prey_f: ['Prey behind', 'Prey ahead'], prey_s: ['Prey on the right', 'Prey on the left'], prey_p: ['Prey is close'],
  threat_f: ['Threat behind', 'Threat ahead'], threat_s: ['Threat on the right', 'Threat on the left'], threat_p: ['Threat is close'],
  fooddens: ['Plenty of food around'], crowd_f: ['Crowd behind', 'Crowd ahead'], crowd_s: ['Crowd on the right', 'Crowd on the left'],
};
export const OUT_LABEL = {
  thrust: ['Stop', 'Swim forward'], turn: ['Turn right', 'Turn left'], bite: ['Bite'], emit_a: ['Release red smell'], emit_b: ['Release green smell'], emit_c: ['Release blue smell'],
  b_wall: ['Build a wall'], b_farm: ['Build a farm'], b_nest: ['Build a nest'], b_gran: ['Build a granary'], dig: ['Dig out a structure'], xfer: ['Steal energy', 'Give energy'], mate: ['Want to mate'],
};
const pick = (L, v) => (L.length === 2 ? (v < 0 ? L[0] : L[1]) : L[0]);
export const hasSign = (table, name) => (table[name] || []).length === 2;
export const senseText = (name, v) => pick(IN_LABEL[name] || [name], v);
export const actionText = (name, v) => pick(OUT_LABEL[name] || [name], v);
const ACTION = {
  thrust: 'how hard to swim forward', turn: 'steer left (+) or right (−)', bite: 'bite whatever is touching me (eat it if the bite lands)',
  emit_a: 'release the red smell (costs a little energy)', emit_b: 'release the green smell', emit_c: 'release the blue smell',
  b_wall: 'build a wall in front of me', b_farm: 'build a farm under me', b_nest: 'build a nest under me', b_gran: 'build a granary under me',
  dig: 'tear down the structure in front of me',
  xfer: 'positive: give energy to whoever is touching me, or stock the granary I stand on. Negative: steal from whoever is touching me, or withdraw from the granary',
  mate: 'willing to mate (positive)',
};
const li = (o, names, k) => `<li><b>${(names[k] || [k]).join(' / ')}</b>: ${o[k] || ''}</li>`;

// Install steps for every common device. `dev` is the detected device so we can mark and open "your" section.
export function installHTML(dev, standalone) {
  const mark = d => (d === dev ? ' <span style="color:#58c08a">(this device)</span>' : '');
  const open = d => (d === dev ? ' open' : '');
  const S = (d, title, steps, note = '') => `<details${open(d)}><summary>${title}${mark(d)}</summary><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>${note ? `<p class="dim">${note}</p>` : ''}</details>`;
  return `
${standalone ? '<p style="color:#58c08a"><b>You are in the installed app already.</b> Nothing left to do here.</p>' : '<p>No store, no download, no account. Open the link, add it to your home screen, and it runs full screen like any other app, even with no signal.</p>'}
<div id="installNative"></div>
${S('android', 'Android (Chrome)', [
    'Open <b>https://capsail.github.io/motes/</b> in <b>Chrome</b>.',
    'Tap the <b>three dots</b>, top right.',
    'Tap <b>Install app</b> or <b>Add to Home screen</b>, then confirm.',
  ], 'No install option yet? Reload once, give it a few seconds, and look again.')}
${S('samsung', 'Samsung Galaxy (Samsung Internet)', [
    'Open the link in <b>Samsung Internet</b>.',
    'Tap the <b>menu</b>, bottom right.',
    'Tap <b>Add page to</b>, then <b>Home screen</b>.',
  ])}
${S('ios', 'iPhone and iPad (Safari)', [
    'Open the link in <b>Safari</b>.',
    'Tap <b>Share</b>, the square with the arrow.',
    'Tap <b>Add to Home Screen</b>, then <b>Add</b>.',
  ], 'An iPhone keeps the home screen app and the Safari tab as two separate dishes. Pick the icon and stay with it.')}
${S('firefox', 'Firefox on Android', [
    'Open the link in <b>Firefox</b>.',
    'Tap the <b>three dots</b>, then <b>Install</b>.',
  ])}
${S('desktop', 'Computer (Chrome, Edge, Brave)', [
    'Open the link.',
    'Click the <b>install</b> icon at the right end of the address bar.',
    'Confirm. It gets its own window and shortcut.',
  ], 'On a Mac in Safari: File, then Add to Dock.')}
<h4>Pass it on</h4>
<p>Send the link <b>https://capsail.github.io/motes/</b>. Everyone gets a dish of their own, on their own device.</p>
<h4>Good to know</h4>
<ul>
<li>If you opened the link inside another app, such as a messenger, choose <b>Open in browser</b> first.</li>
<li>The app updates itself the next time you open it with a connection.</li>
<li>Removing the app removes its dish. Back it up first from <b>Dish and saving</b> if you are attached.</li>
</ul>`;
}

export function guideHTML() {
  return `
<p>Here is the deal. Everything in this dish is alive in its own small way. It eats, courts, raises young, picks fights, builds a home and, given time, changes. You are the weather, the gardener and the very large hand. What they do with that is up to them.</p>

<details open><summary>Start here</summary>
<ul>
<li>Each creature is a <b>mote</b>, with a body grown from genes and a small brain of its own. Each has a human name and belongs to a tribe with a title to match, such as the Retired Vegan Hippies tribe.</li>
<li>It takes two to make a child. Children get a mix of both parents, plus the occasional surprise.</li>
<li>Whoever does well leaves more young. Let it run, come back, and the dish will have moved on without you.</li>
<li>Tap any creature to meet it. Tap the clapperboard up top to let the dish film itself.</li>
</ul></details>

<details><summary>Your controls</summary>
<h4>Top of the screen</h4>
<ul>
<li><b>Pause</b> and <b>speed</b>: 1×, 3×, 8× and a slow motion for the good parts. The clapperboard shows up at 1×.</li>
<li><b>Eye</b>: what the dish shows. Every layer switches on by itself. Smells sit as a faint haze so the creatures stay in front; switch on <b>Strong smells</b>, or pick up a smell brush, to see them bold. Heat, poison, ground tint, soil map, town borders, mood icons and smell ripples live there too. Hairs, thorns and finer details show up as you zoom in.</li>
<li><b>Clapperboard</b>: director mode. The camera finds the drama and stays to see how it ends: a chase and whether anyone got away, an egg raid, a hatching, a first date, a war between houses, a city having a big day, a brand new tribe, nightfall. Gold and coloured rings match the names in the caption. It runs at 1×, with slow motion for the big moments. Touch the dish or change the speed to take the camera back.</li>
<li><b>Menu</b>: everything else.</li>
</ul>
<h4>Bottom of the screen</h4>
<ul>
<li><b>Look</b> is home base. Drag to move, pinch or scroll to zoom, tap a creature.</li>
<li><b>Build</b>, <b>Climate</b> and <b>Powers</b> open your tools. Each one says what it does. Two fingers always move the map, so you will not paint by accident.</li>
<li><b>Undo</b> takes back up to ten brush strokes. Powers are final.</li>
</ul>
<h4>Reading a creature</h4>
<ul>
<li>Its panel says what it is doing, how it feels, which tribe it belongs to, what it lives on, how it gets along and, in a big town, what job it holds. <b>More details</b> opens its genes, family and brain.</li>
<li><b>Follow</b> keeps the camera on it. <b>Feed</b> is a kindness. <b>Clone</b> makes a slightly different copy by your hand, the one exception to the two parent rule.</li>
<li>Its <b>looks</b> tell you how it eats. Vegan Hippies and Sunbathers are chubby and cute, with shiny eyes and bobbled feelers (Sunbathers wear petals). Buffet Regulars look shrewd. Grill Masters are dark, barbed and fanged, and Hostile CEOs are worse. Every diet has its own mouth. From far off, pills eat leaves, drops eat anything and red-edged darts hunt.</li>
<li>Zoom in and a little icon over a head flags the urgent things: hurt, poisoned, sick, hungry or courting. Zoom right in for the rest: hunting, stealing, sharing, building and sticking together. The one you tapped shows all of its own.</li>
<li>A colored <b>sash</b> behind the head means it works for its town. See <b>Big towns and city life</b>.</li>
<li>Tap a creature and lines reach out: green to its best friend, red to its worst rival, gold to its closest family.</li>
</ul></details>

<details><summary>Eating, mating and eggs</summary>
<ul>
<li><b>The food chain</b> runs from Sunbathers and Vegan Hippies through the Buffet Regulars to Grill Masters and Hostile CEOs. Eating down the chain pays. Picking on your equals does not. Meat eaters are hard to bring down with teeth that were not made for hunting.</li>
<li><b>Mating</b> is the only way the dish makes more of itself. Both need to be grown, fed and willing. Mate with close family and the child comes out weak.</li>
<li><b>Different tribes can pair up</b> when they live alike and their own tribe is scarce. The child takes the best of both.</li>
<li><b>Nest keepers</b>, from pure grazers to those that eat a bit of everything, carry the egg home and set it among the nests.</li>
<li><b>Hunters</b>, the mostly meat crowd, mate on the move and carry the egg on their backs until it hatches.</li>
<li><b>An egg left out</b> in the open spoils into scraps. An egg in reach of a hungry thief, or of a starving meat eater, is lunch.</li>
</ul></details>

<details><summary>Families, packs and towns</summary>
<ul>
<li><b>Family does not bite family</b>, and a tribe does not hold grudges against itself.</li>
<li><b>Everyone has a way of doing things.</b> A <b>Group Chat</b> (hive mind) moves and panics as one. A <b>Book Club</b> (herd) guards its own. A <b>Black Friday Crowd</b> (horde) swarms strangers. A <b>Bowling League</b> (pack hunters) fans out and surrounds. A <b>Lurker</b> lies dead still, then pounces. An <b>Introvert</b> goes it alone.</li>
<li><b>Friends pick parasites off each other</b>, and sometimes eat them. Group Chats and Book Clubs help their own tribe, family and friends. A Bowling League only helps its own team. Nobody else bothers.</li>
<li><b>Towns</b> are nests packed tight with stone around them, gates, and fields inside. The more creatures call one home, the bigger it grows, in four sizes, six for towns where houses have moved in together. Cities go further still.</li>
<li><b>No family is guaranteed the crown.</b> One that outgrows the rest becomes the biggest target: parasites and egg thieves find it first, and crowd fever can break out in it. In Two Kingdoms the two crowns are measured against each other.</li>
<li><b>Nothing sits around for free.</b> A nest nobody guards gets wrecked by the next hungry stranger. Fields and stone that nobody tends crumble.</li>
<li><b>Neighbors</b> are chosen on merit. Peaceful grazers drift together and do each other good, which draws the borders. Anything frightening gets room.</li>
<li><b>Friends and grudges</b> are earned. Close pairs share food and raise stronger young.</li>
</ul></details>

<details><summary>Houses</summary>
<ul>
<li>Every town grows a <b>house</b> around it, named for whoever started it. Group Chats, Book Clubs, Black Friday Crowds and Bowling Leagues feel part of one. Introverts, Lurkers and pests do not.</li>
<li><b>Friends get taken in</b>, whatever their family or tribe, and warm dishes will even take in a stranger at the door. The well fed put something on the house table for the hungry.</li>
<li><b>Two houses that crowd each other</b> come to a head. They either <b>move in together</b>, making one bigger and more mixed town, or go to <b>war</b>.</li>
<li><b>In a war</b>, some of each side march on the other's town while the rest mind the nests. It ends in a truce, a surrender, or the losers packing up to start again somewhere else.</li>
<li><b>Big or restless houses split</b>, and the ones who leave walk off to found a colony.</li>
<li><b>Every dish has its own customs</b>: some lean to moving in, some to fighting, some to scattering. See them under <b>Houses</b>, change them under <b>Dish and saving</b>.</li>
<li>Challenges and Two Kingdoms have their own quarrels, so houses sit those out.</li>
</ul></details>

<details><summary>Big towns and city life</summary>
<ul>
<li>Once a town has about two dozen residents, its tribes take on <b>jobs</b>. Every tribe of a decent size runs one, and the smaller ones pitch in.</li>
<li><b style="color:#e0a83e">Public Works</b> patches the walls. <b style="color:#74c45c">Garden Club</b> keeps the town fields. <b style="color:#d8554a">Neighborhood Watch</b> walks the beat and runs off trouble. <b style="color:#58a6e4">Grocery Run</b> carries food to hungry neighbors. <b style="color:#dc8cc6">Daycare</b> feeds the little ones and keeps the nest eggs warm.</li>
<li><b>Tribes worry about their part.</b> It builds when their job is going badly, and faster in a city where they are outnumbered or the walls have no room to grow. Worried workers try harder. Zoom right in and a thought bubble flags them.</li>
<li>When worry boils over, a tribe may <b>swap jobs</b> with a calmer one, or <b>walk out</b> and found a house of its own.</li>
<li>Now and then a peaceful colony catches the building bug and sets out to put up a <b>city</b>: a woven wall far out, worn trails, a great clutch in the middle and feathers all round. The homeless and the small town crowd move in. A boomtown can grow into a city and then a metropolis.</li>
<li>It does not happen often, and not every dream lasts. A city that empties out gives up, and one that is wiped out falls.</li>
<li>How often depends on the dish's <b>ambition</b>, with a slider under <b>Dish and saving</b>. <b>Houses</b> lists the big towns, who does what and who is losing sleep.</li>
<li>Challenges and Two Kingdoms sit this out too.</li>
</ul></details>

<details><summary>Water</summary>
<ul>
<li><b>Swimmers and waders.</b> A tapered body with a good tail fin makes a swimmer: quick and easy in the water. Everyone else wades, slow and tiring, and soon heads back to the bank. Legs do not help.</li>
<li>The water grows its own <b>greens</b>, and swimmers get the best of them.</li>
<li><b>Parasites lose their grip</b> in it. A good soak gets rid of a passenger.</li>
<li>Tap a creature to see how it takes to water. <b>Erase</b> drains it.</li>
</ul></details>

<details><summary>Trouble makers</summary>
<ul>
<li><b>Freeloaders</b> (parasites) latch onto bigger bodies and drink. Between hosts they get by on scraps. They court like anyone else, and their eggs ride along on the host.</li>
<li><b>Porch Pirates</b> (egg thieves) are lean, long snouted and mostly scraping by on leftovers. One that gets hungry enough will chew through a wall to see what is behind it, take an egg, and leave the rest alone for a while.</li>
<li><b>Plague</b> spreads by touch and changes as it goes. Survivors resist it, until it learns.</li>
<li><b>Newcomers.</b> If the hunters, parasites or thieves run thin, a new party eventually wanders in from the edge. Switching off random events keeps them gone, and stops crowd fever too.</li>
</ul></details>

<details><summary>Your hands: building, weather and powers</summary>
<h4>Build</h4>
<ul>
<li><b>Water</b> pours ponds and rivers onto any dish. See <b>Water</b>.</li>
<li><b>Food</b>, <b>walls</b>, <b>farms</b>, <b>nests</b> and <b>granaries</b>. What you build stays until you erase it. Your walls are forever as far as the creatures are concerned.</li>
<li><b>A line is a line.</b> Nothing sees, smells, bites or squeezes through a wall, not even a single row of stones drawn on the slant.</li>
<li><b>Erase</b> clears your work and theirs. It will not touch what a world came with. Those castles are staying.</li>
</ul>
<h4>Climate</h4>
<ul>
<li><b>Heat</b>, <b>cold</b> and <b>poison</b>. Every tribe has a comfort zone and will move to keep it.</li>
<li><b>Smells</b> are their language. <b>Red</b> means blood and alarm, <b>green</b> means food this way, <b>blue</b> means this ground is taken.</li>
</ul>
<h4>Powers</h4>
<ul>
<li><b>Plague</b>, <b>Smite</b>, <b>Meteor</b> and <b>New life</b>. New life usually delivers a nice family. About one time in seven it delivers three absolute killers.</li>
<li><b>Weather on demand</b>: food bloom, cold snap, heatwave, drought and ice age.</li>
</ul></details>

<details><summary>Worlds, challenges and dish shape</summary>
<p>Each preset world has something of its own. The Lagoon has its water. In the others it is a landmark that cannot be erased.</p>
<ul>
<li><b>The Lagoon</b>: a water world, with a ring lake, three rivers, an island and schools of born swimmers.</li>
<li><b>Rich Garden</b>: the World Tree, dropping golden fruit.</li>
<li><b>Barrens and Oases</b>: a dust devil that wrecks your afternoon and leaves good soil behind.</li>
<li><b>Stone Maze</b>: gates that keep turning around a vault of golden fruit.</li>
<li><b>Two Kingdoms</b>: two real castles, a mountain range with three passes, and a monarch on each side.</li>
<li><b>Hunting Grounds</b>: tall grass, where anything can be waiting.</li>
<li><b>Parasite Bloom</b>: a mire that feeds the parasites and salt springs that wash them off.</li>
</ul>
<ul>
<li><b>The Long Winter</b>: two ice ages and drought. Keep 60 alive to the end of day 6.</li>
<li><b>Guard the Keepers</b>: hunters come in three waves for your walled family. Keep 60 of the line, eggs included, to the end of day 5. Feed them. Wall, smite and steer as you see fit.</li>
<li><b>The Big City</b> opens on day 22 with a metropolis and two more cities already standing, and ambition turned all the way up.</li>
<li><b>Evolved worlds</b> start twenty-three days in, with towns and houses already there. <b>Day 1</b> starts clean.</li>
<li><b>Dish shape</b>, under Dish and saving: round, square, hexagon, flower, twin pools, doughnut or crossroads.</li>
</ul></details>

<details><summary>The Workshop</summary>
<ul>
<li>A live portrait swims at the top while you build, with its strengths listed underneath.</li>
<li><b>Start</b> from a ready made creature or a blank one. Then set its <b>mind</b>, <b>body</b>, <b>looks</b> and <b>gear</b>: way of life, pack style, egg habits, body plan, family crest, colors, arms and special parts.</li>
<li><b>Super</b> ignores the rules: regeneration, wall breaking, healing aura, venom cloud, twin eggs, weatherproofing and oversized everything.</li>
<li>Drop in one or a dozen. <b>Yours arrive immortal</b>, so nobody eats your masterpiece. Their children take their chances.</li>
</ul></details>

<details><summary>Immortals and taking the wheel</summary>
<ul>
<li><b>Star</b> a creature and nothing can kill it: not age, not teeth, not you. It never grows old.</li>
<li>It gets a <b>journal</b>: children, meals, fights, friends, grudges and every death it walked away from.</li>
<li>Lift the star and the journal stays only as long as they do.</li>
<li><b>Take control</b> to swim it yourself with the thumb stick, bite, build, dig and leave smells.</li>
<li>Keep ramming a wall that creatures built and it cracks, then gives way. Your walls and the world's walls will not budge.</li>
</ul></details>

<details><summary>Bodies</summary>
<ul>
<li><b>Twelve looks</b>: caterpillar, minnow, trilobite, clear microbe, arrowback, leaf glider, beetle, jellyfish, manta ray and shell snail, plus the freeloader and the masked porch pirate. Colors, markings, eyes and jaws run in families. Diet decides whether they come out soft or sharp.</li>
<li>Shape is a bargain. Long bodies are fast and turn badly. Thick ones store more. Legs help the turning and add drag. Armor saves your hide and costs dinner.</li>
<li><b>Arms</b> carry weapons (claws, spear, club) or gathering hands (pincers, scoop, rake). They go where their owner is headed: paddling along, reaching for what is ahead, jabbing in a fight and stuffing food in its mouth.</li>
<li><b>Extras</b> that evolution can pick up: a stinger, camouflage and a speed boost.</li>
<li>Families wear their own crests, so you can tell whose side someone is on.</li>
<li>Meat eaters digest plants poorly and the other way around. Sun drinkers need decent soil underneath.</li>
</ul></details>

<details><summary>Brains</summary>
<p>Real little neural networks. Senses go in, actions come out, and the wiring in between is inherited, mixed and mutated. It can grow new neurons. Smarter costs more to run, so extra wiring has to earn its keep or it gets dropped along the way. Founders start with a few instincts. The rest they work out.</p>
<details><summary>Every sense</summary><ul>${IN_NAMES.map(k => li(SENSE, IN_LABEL, k)).join('')}</ul></details>
<details><summary>Every action</summary><ul>${OUT_NAMES.map(k => li(ACTION, OUT_LABEL, k)).join('')}</ul></details></details>

<details><summary>The land and the story</summary>
<ul>
<li>A day lasts 200 seconds. Plants grow in meadows, best by daylight and on rich soil. A full patch sends its seed elsewhere, and whatever nobody eats withers back into the ground. Overgraze the soil and it needs a rest. The top of the dish runs cooler than the bottom.</li>
<li><b>The creatures</b> lists every tribe, living and gone, with a family tree and records. Rename any tribe you like.</li>
<li><b>The story</b> is the dish's diary: firsts, feuds, dynasties, obituaries and the year in review.</li>
</ul></details>

<details><summary>Time away and backups</summary>
<ul>
<li>The dish saves itself. When you come back it jumps to now and reports what you missed.</li>
<li>It lives slowly while you are gone, and the last few creatures are protected.</li>
<li>Each device keeps its own dish. Move one with a file or a dish code under <b>Dish and saving</b>.</li>
</ul></details>

<details><summary>Things to try</summary>
<ul>
<li>Turn on director mode and put your feet up.</li>
<li>Zoom right in on a Grill Master. Then find a Vegan Hippie to recover.</li>
<li>Follow a Lurker. Be patient.</li>
<li>Drop some freeloaders on a Book Club and watch the friends get to work.</li>
<li>Start Two Kingdoms and pick a side.</li>
<li>Drop Porch Pirates next to a big town and watch the walls.</li>
<li>Slide your dish's customs all the way to fighting, or all the way to colonies, and come back tomorrow.</li>
<li>Open <b>The Big City</b>, star somebody on Daycare and read how it is going.</li>
<li>Open <b>Houses</b>, tap one at war and turn the director on.</li>
<li>Steer an immortal straight through somebody's gate. Or through the wall.</li>
<li>Beat both challenges. Then do it without Smite.</li>
</ul></details>`;
}

export function aboutHTML() {
  return `
<div class="about"><div class="abname">Motes</div><div class="abver">Version ${VERSION} · ${RELEASED}</div><p>A living dish that fits in your pocket.</p></div>
<p>I wanted something my family could watch, meddle with and get attached to. Not a game that plays you, and not a screensaver that pretends. Creatures that actually live in there, make their own choices and remember who did them wrong. Then I kept asking for more, and it turned into this.</p>
<h4>In the dish</h4>
<ul>
<li>It takes two. Eggs are carried, nested, guarded and stolen.</li>
<li>Friends who pick parasites off each other.</li>
<li>Towns that grow with their residents, and no guaranteed winner.</li>
<li>Houses that take in friends, move in together, go to war and send out colonies, in customs that differ from dish to dish.</li>
<li>Towns with big ideas: now and then a city goes up, and its tribes take on jobs, worry about them and sometimes quit.</li>
<li>Every creature with a human name, every tribe with a title to match.</li>
<li>Looks you can read: cute leaf eaters, frightening hunters, and arms that reach where their owner is headed.</li>
<li>A Workshop, seven dish shapes, and something in every world that exists nowhere else.</li>
<li>Director mode. Sit back.</li>
</ul>
<h4>Credits</h4>
<ul>
<li><b>Built by Cappy for his family.</b></li>
<li>The growing brains owe a debt to NEAT, the method by Kenneth Stanley and Risto Miikkulainen.</li>
</ul>
<h4>Under the hood</h4>
<p>Plain web code. No libraries, accounts or ads. Every creature and stone is drawn live, it works offline once installed, and your dish never leaves your device.</p>`;
}
