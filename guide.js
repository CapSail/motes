// The in-app guide and the About page. Sense and action lists are built from the engine's own names so they can't go stale.
import { IN_NAMES, OUT_NAMES } from './sim.js';
export const VERSION = '2.2.0';
export const RELEASED = 'December 9, 2026';

const SENSE = {
  bias: 'a constant 1, so a neuron can have a built-in lean',
  energy: 'how full its energy tank is', age: 'how close it is to old age', speed: 'how fast it is moving right now',
  plant_f: 'plant food: how far ahead (+) or behind (−) the nearest pellet is, stronger when closer',
  plant_s: 'plant food: how far to the left (+) or right (−)',
  meat_f: 'meat (corpse bits): ahead or behind', meat_s: 'meat: left or right',
  mote_f: 'nearest other mote: ahead or behind', mote_s: 'nearest other mote: left or right', mote_p: 'nearest other mote: how close it is',
  mote_size: 'that mote is bigger (+) or smaller (−) than me', mote_kin: '+1 if it is my crew, −1 if not',
  mote_diet: 'that mote is a hunter (+) or a grazer (−)', mote_e: 'how full its energy tank is',
  kin_f: 'nearest member of my own crew: ahead or behind', kin_s: 'nearest member of my own crew: left or right',
  dens: 'how crowded it is around me', kincount: 'how many of my own crew are near',
  wall_l: 'a wall or the hill edge close on my left', wall_f: 'a wall straight ahead', wall_r: 'a wall on my right',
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
  prey_f: 'the nearest creature of another crew that I could eat: ahead or behind', prey_s: 'that prey: left or right', prey_p: 'that prey: how close',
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
  mote_size: ['Neighbour is smaller', 'Neighbour is bigger'], mote_kin: ['Neighbour is another crew', 'Neighbour is my crew'], mote_diet: ['Neighbour eats plants', 'Neighbour eats meat'], mote_e: ['Neighbour is full of energy'],
  kin_f: ['My crew behind', 'My crew ahead'], kin_s: ['My crew on the right', 'My crew on the left'], dens: ['Crowded around me'], kincount: ['Many of my crew near'],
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
  ], 'An iPhone keeps the home screen app and the Safari tab as two separate hills. Pick the icon and stay with it.')}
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
<p>Send the link <b>https://capsail.github.io/motes/</b>. Everyone gets a hill of their own, on their own device.</p>
<h4>Good to know</h4>
<ul>
<li>If you opened the link inside another app, such as a messenger, choose <b>Open in browser</b> first.</li>
<li>The app updates itself the next time you open it with a connection.</li>
<li>Removing the app removes its hill. Back it up first from <b>Hill and saving</b> if you are attached.</li>
</ul>`;
}

export function guideHTML() {
  return `
<p>Here is the deal. Everything in this hill is alive in its own small way. It eats, courts, raises young, picks fights, builds a home and, given time, changes. You are the weather, the gardener and the very large hand. What they do with that is up to them.</p>

<details open><summary>Start here</summary>
<ul>
<li>Each creature is a <b>mote</b>, with a body grown from genes and a small brain of its own. Each has a human name and belongs to a crew with a title to match, such as the Retired Leaf Runners crew.</li>
<li>It takes two to make a child. Children get a mix of both parents, plus the occasional surprise.</li>
<li>Whoever does well leaves more young. Let it run, come back, and the hill will have moved on without you.</li>
<li>Tap any creature to meet it. Tap the clapperboard up top to let the hill film itself.</li>
</ul></details>

<details><summary>What's new</summary>
<ul>
<li><b>The hill keeps what happens to it.</b> Dig, live and die in it long enough and it shows.</li>
<li><b>A much wider hill.</b> Over half as much room again, with the camera framed for an upright or a sideways phone. A hill you already had grows new meadow and earth on both sides.</li>
<li><b>Faces up.</b> Eyes ride the top side, so nobody walks with one under their chin.</li>
<li><b>Smoother.</b> Motion glides between steps, in Director too. Loose food and falling water pour instead of hopping.</li>
<li><b>Food sinks.</b> Drop it in water and it goes under, where swimmers can graze it.</li>
<li><b>Dig as you drive.</b> A creature you drive tunnels through any dirt you push it into.</li>
<li><b>New driving controls.</b> The stick comes to your thumb, with Bite, Dash and Build beside it. Keyboard: WASD or arrows, Space to bite, Shift to dash, B to build, Esc to let go.</li>
<li><b>Seen from the side.</b> Everyone walks in profile: back and shell up, belly and legs down, jaws and one watchful eye out front.</li>
<li><b>Real legs.</b> Everyone stands up on thick jointed legs and walks properly: feet plant, then swing ahead, in turn down the body.</li>
<li><b>Room of their own.</b> Long bodies take up space now, so they crowd and squeeze past instead of lying across each other.</li>
<li><b>Building that makes sense.</b> Farms, nests and stores go down on a floor, and farms are fungus beds. Dig under one and it drops. New life dropped on dirt gets a pocket, and lightning and meteors come from the sky.</li>
<li><b>Smooth on phones.</b> A full hill draws about three times faster than before.</li>
<li><b>They answer you.</b> Flag dirt anywhere and the way to it gets flagged too, and the diggers (anyone with scoop or rake hands) come and dig. Food you drop draws the peckish, they scatter from lightning and meteors, and they step out of poison. A marker shows where things will land before you let go.</li>
<li><b>Common sense.</b> They run from a hungry hunter along the tunnels, give the sick a wide berth, and head home to lie low when hurt or ill.</li>
<li><b>They remember.</b> Nest keepers turn back when they stray too far. A hungry one returns to the chamber where it last ate, steers clear of where it got hurt, and wanders to chambers it has not seen lately. Tap one to see the dotted line home.</li>
<li><b>One-tap Build.</b> Everything you can place is on one palette, with a ring showing your brush.</li>
</ul>
</details>

<details><summary>The ant hill</summary>
<ul>
<li><b>Meadow on top, earth below.</b> Tunnels and chambers run down from the shafts. It is a slice through the hill, so up is up.</li>
<li><b>They climb.</b> Floors, walls and roofs are all fair footing. Step off into empty air and down they go, unless wide fins let them glide.</li>
<li><b>They dig.</b> When the hill gets crowded they cut new room out of the soil. Rock stops them.</li>
<li><b>The harvest.</b> Leaves carried down from the meadow feed the fungus underground.</li>
<li><b>The walls are alive.</b> Moss, caps and roots creep over every damp face and breathe.</li>
<li><b>Nests line the tunnels.</b> Each family weaves its colour onto the ground it holds.</li>
</ul></details>

<details><summary>Weather and water</summary>
<ul>
<li><b>Rain</b> falls on the meadow and finds its way down the shafts. Low chambers can flood.</li>
<li><b>Water has weight.</b> It runs, pools, levels out through connected tunnels, soaks into soil, drips from roofs and gathers deep down.</li>
<li>Cold snaps bring <b>snow</b> that melts into the hill, and standing water can ice over. Storms bring lightning.</li>
<li><b>Dark soil</b> is wet soil. Heat and drought dry it out.</li>
</ul></details>

<details><summary>Your controls</summary>
<h4>Top of the screen</h4>
<ul>
<li><b>Pause</b> and <b>speed</b>: 1×, 3×, 8× and a slow motion for the good parts. The clapperboard shows up at 1×.</li>
<li><b>Eye</b>: what the hill shows. Every layer switches on by itself. Smells sit as a faint haze so the creatures stay in front; switch on <b>Strong smells</b>, or pick up a smell brush, to see them bold. Heat, poison, ground tint, soil map, town borders, mood icons and smell ripples live there too. Hairs, thorns and finer details show up as you zoom in.</li>
<li><b>Clapperboard</b>: director mode. The camera finds the drama and stays to see how it ends: a chase and whether anyone got away, an egg raid, a hatching, a first date, a war between families, a city having a big day, a brand new crew, nightfall. Gold and coloured rings match the names in the caption. It runs at 1×, with slow motion for the big moments. Touch the hill or change the speed to take the camera back.</li>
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
<li>Its panel says what it is doing, how it feels, which crew it belongs to, what it lives on, how it gets along and, in a big town, what job it holds. <b>More details</b> opens its genes, family and brain.</li>
<li><b>Follow</b> keeps the camera on it. <b>Feed</b> is a kindness. <b>Clone</b> makes a slightly different copy by your hand, the one exception to the two parent rule.</li>
<li>Its <b>looks</b> tell you how it eats. Leaf Runners and Stoop Sitters are chubby and cute, with shiny eyes and bobbled feelers (Stoop Sitters grow glowing fungus caps on their backs). Hustlers look shrewd. Enforcers are dark, barbed and fanged, and Kingpins are worse. Every diet has its own mouth. From far off, pills eat leaves, drops eat anything and red-edged darts hunt.</li>
<li>Zoom in and a little icon over a head flags the urgent things: hurt, poisoned, sick, hungry or courting. Zoom right in for the rest: hunting, stealing, sharing, building and sticking together. The one you tapped shows all of its own.</li>
<li>A colored <b>sash</b> behind the head means it works for its town. See <b>Big towns and city life</b>.</li>
<li>Tap a creature and lines reach out: green to its best friend, red to its worst rival, gold to its closest family.</li>
</ul></details>

<details><summary>Eating, mating and eggs</summary>
<ul>
<li><b>The food chain</b> runs from Stoop Sitters and Leaf Runners through the Hustlers to Enforcers and Kingpins. Eating down the chain pays. Picking on your equals does not. Meat eaters are hard to bring down with teeth that were not made for hunting.</li>
<li><b>Mating</b> is the only way the hill makes more of itself. Both need to be grown, fed and willing. Mate with close family and the child comes out weak.</li>
<li><b>Different crews can pair up</b> when they live alike and their own crew is scarce. The child takes the best of both.</li>
<li><b>Nest keepers</b>, from pure grazers to those that eat a bit of everything, carry the egg home and set it among the nests.</li>
<li><b>Hunters</b>, the mostly meat crowd, mate on the move and carry the egg on their backs until it hatches.</li>
<li><b>An egg left out</b> in the open spoils into scraps. An egg in reach of a hungry thief, or of a starving meat eater, is lunch.</li>
</ul></details>

<details><summary>Families, packs and towns</summary>
<ul>
<li><b>Family does not bite family</b>, and a crew does not hold grudges against itself.</li>
<li><b>Everyone has a way of doing things.</b> A <b>Syndicate</b> (hive mind) moves and panics as one. A <b>Street Gang</b> (herd) guards its own. A <b>Riot Mob</b> (horde) swarms strangers. A <b>Hit Squad</b> (pack hunters) fans out and surrounds. A <b>Stalker</b> lies dead still, then pounces. An <b>Lone Wolf</b> goes it alone.</li>
<li><b>Friends pick parasites off each other</b>, and sometimes eat them. Syndicates and Street Gangs help their own crew, family and friends. A Hit Squad only helps its own team. Nobody else bothers.</li>
<li><b>Towns</b> are nests packed tight with stone around them, gates, and fields inside. The more creatures call one home, the bigger it grows, in four sizes, six for towns where families have moved in together. Cities go further still.</li>
<li><b>No family is guaranteed the crown.</b> One that outgrows the rest becomes the biggest target: parasites and egg thieves find it first, and crowd fever can break out in it. In Two Kingdoms the two crowns are measured against each other.</li>
<li><b>Nothing sits around for free.</b> A nest nobody guards gets wrecked by the next hungry stranger. Fields and stone that nobody tends crumble.</li>
<li><b>Neighbors</b> are chosen on merit. Peaceful grazers drift together and do each other good, which draws the borders. Anything frightening gets room.</li>
<li><b>Friends and grudges</b> are earned. Close pairs share food and raise stronger young.</li>
</ul></details>

<details><summary>Families</summary>
<ul>
<li>Every town grows a <b>family</b> around it, named for whoever started it. Syndicates, Street Gangs, Riot Mobs and Hit Squads feel part of one. Lone Wolves, Stalkers and pests do not.</li>
<li><b>Friends get taken in</b>, whatever their family or crew, and warm hills will even take in a stranger at the door. The well fed put something on the family table for the hungry.</li>
<li><b>Two families that crowd each other</b> come to a head. They either <b>move in together</b>, making one bigger and more mixed town, or go to <b>war</b>.</li>
<li><b>In a war</b>, some of each side march on the other's town while the rest mind the nests. It ends in a truce, a surrender, or the losers packing up to start again somewhere else.</li>
<li><b>Big or restless families split</b>, and the ones who leave walk off to found a colony.</li>
<li><b>Every hill has its own customs</b>: some lean to moving in, some to fighting, some to scattering. See them under <b>Families</b>, change them under <b>Hill and saving</b>.</li>
<li>Challenges and Two Kingdoms have their own quarrels, so families sit those out.</li>
</ul></details>

<details><summary>Big towns and city life</summary>
<ul>
<li>Once a town has about two dozen residents, its crews take on <b>jobs</b>. Every crew of a decent size runs one, and the smaller ones pitch in.</li>
<li><b style="color:#e0a83e">Public Works</b> patches the walls. <b style="color:#74c45c">Garden Club</b> keeps the town fields. <b style="color:#d8554a">Neighborhood Watch</b> walks the beat and runs off trouble. <b style="color:#58a6e4">Grocery Run</b> carries food to hungry neighbors. <b style="color:#dc8cc6">Daycare</b> feeds the little ones and keeps the nest eggs warm.</li>
<li><b>Crews worry about their part.</b> It builds when their job is going badly, and faster in a city where they are outnumbered or the walls have no room to grow. Worried workers try harder. Zoom right in and a thought bubble flags them.</li>
<li>When worry boils over, a crew may <b>swap jobs</b> with a calmer one, or <b>walk out</b> and found a family of its own.</li>
<li>A well-fed colony with strong social ties can grow into a <b>city</b>. It extends its woven walls and opens more nests. Some motes move in when they find better conditions than they had at home.</li>
<li>The hill rim and nearby settlements can hem in a city. Hunger and a falling population can shrink it, and a settlement that empties out is abandoned.</li>
<li>How often depends on the hill's <b>ambition</b>, with a slider under <b>Hill and saving</b>. <b>Families</b> lists the big towns, who does what and who is losing sleep.</li>
<li>Challenges and Two Kingdoms sit this out too.</li>
</ul></details>

<details><summary>Swimmers</summary>
<ul>
<li><b>Swimmers and waders.</b> Tail fins and tapered bodies cut drag. Gills are a separate inherited trait. Deep water wears out poor breathers, while the shallows are easier to cross.</li>
<li>Heavy bodies sink, light ones bob, and a strong current carries both.</li>
<li>Water grows <b>algae</b>. Look for turquoise clusters. Gill-bearing motes get more out of each bite. The Food brush adds algae over water and greens elsewhere.</li>
<li><b>Leeches lose their grip</b> in it. A good soak gets rid of a passenger.</li>
<li>Tap a creature to see how it takes to water. <b>Erase</b> drains it.</li>
</ul></details>

<details><summary>Trouble makers</summary>
<ul>
<li><b>Leeches</b> (parasites) latch onto bigger bodies and drink. Between hosts they get by on scraps. They court like anyone else, and their eggs ride along on the host.</li>
<li><b>Egg Snatchers</b> (egg thieves) are lean, long snouted and mostly scraping by on leftovers. One that gets hungry enough will chew through a wall to see what is behind it, take an egg, and leave the rest alone for a while.</li>
<li><b>Plague</b> spreads by touch and changes as it goes. Survivors resist it, until it learns.</li>
<li><b>Nobody is handed a win.</b> There are no limits on any way of life. Whatever suits your hill best spreads, and whatever does not can vanish.</li>
</ul></details>

<details><summary>Your hands: building, weather and powers</summary>
<h4>Build</h4>
<ul>
<li><b>Dig</b> opens tunnels. <b>Soil</b> fills them back in. <b>Mark</b> paints where you would like the colony to dig next.</li>
<li><b>Water</b> pours into any tunnel. See <b>Weather and water</b>.</li>
<li><b>Food</b>, <b>walls</b>, <b>farms</b>, <b>nests</b> and <b>granaries</b>. What you build stays until you erase it. Your walls are forever as far as the creatures are concerned.</li>
<li><b>A line is a line.</b> Nothing sees, smells, bites or squeezes through a wall, not even a single row of stones drawn on the slant.</li>
<li><b>Erase</b> clears your work and theirs. It will not touch what a world came with.</li>
</ul>
<h4>Climate</h4>
<ul>
<li><b>Heat</b>, <b>cold</b> and <b>poison</b>. Every crew has a comfort zone and will move to keep it.</li>
<li><b>Smells</b> are their language. <b>Red</b> means blood and alarm, <b>green</b> means food this way, <b>blue</b> means this ground is taken.</li>
</ul>
<h4>Powers</h4>
<ul>
<li><b>Plague</b>, <b>Smite</b>, <b>Meteor</b> and <b>New life</b>. New life usually delivers a nice family. About one time in seven it delivers three absolute killers.</li>
<li><b>Weather on demand</b>: downpour, food bloom, cold snap, heatwave, drought and ice age.</li>
</ul></details>

<details><summary>Worlds, challenges and floor plans</summary>
<p>Each preset world is a hill with its own nature.</p>
<ul>
<li><b>The Lagoon</b>: a drowned hill, its lower halls full of born swimmers.</li>
<li><b>Rich Garden</b>: golden walls that fruit where the growth is thickest.</li>
<li><b>Barrens and Oases</b>: dry wind across the meadow, with water close under three green pockets.</li>
<li><b>Stone Maze</b>: restless rock that closes one passage and opens another.</li>
<li><b>Two Kingdoms</b>: two colonies, a bedrock spine between them with three ways through, and a queen on each side.</li>
<li><b>Hunting Grounds</b>: frond thickets, where anything can be waiting.</li>
<li><b>Parasite Bloom</b>: a sour mould that feeds the leeches and salt seeps that wash them off.</li>
</ul>
<ul>
<li><b>The Long Winter</b>: two ice ages and drought. Keep 60 alive to the end of day 6.</li>
<li><b>Guard the Keepers</b>: hunters come in three waves for your walled family. Keep 60 of the line, eggs included, to the end of day 5. Feed them. Wall, smite and steer as you see fit.</li>
<li><b>The Big City</b> opens about a week in, with a big town already standing.</li>
<li><b>Evolved worlds</b> start about a week in, with towns and families already there. <b>Day 1</b> starts clean.</li>
<li><b>Floor plan</b>, under Hill and saving: classic, deep shaft, caverns, twin colonies, honeycomb, labyrinth or open earth. It digs new tunnels into the hill you have.</li>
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
<li><b>Twelve looks</b>, all things that could live in the earth: grub, silverfish, woodlouse, glass springtail, centipede, roach, beetle, cave spider, cave moth and cave snail, plus the tick-like leech and the long-snouted egg weevil. Colors, markings, eyes and jaws run in families. Diet decides whether they come out soft or sharp.</li>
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
<li>A day lasts 200 seconds. Plants grow in meadows, best by daylight and on rich soil. A full patch sends its seed elsewhere, and whatever nobody eats withers back into the ground. Overgraze the soil and it needs a rest. The meadow feels the weather far more than the deep rooms do.</li>
<li><b>The creatures</b> lists every crew, living and gone, with a family tree and records. Rename any crew you like.</li>
<li><b>The story</b> is the hill's diary: firsts, feuds, dynasties, obituaries and the year in review.</li>
</ul></details>

<details><summary>Time away and backups</summary>
<ul>
<li>The hill saves itself. When you come back it jumps to now and reports what you missed.</li>
<li>It lives slowly while you are gone, and the last few creatures are protected.</li>
<li>Each device keeps its own hill. Move one with a file or a hill code under <b>Hill and saving</b>.</li>
</ul></details>

<details><summary>Things to try</summary>
<ul>
<li>Turn on director mode and put your feet up.</li>
<li>Zoom right in on an Enforcer. Then find a Leaf Runner to recover.</li>
<li>Follow a Stalker. Be patient.</li>
<li>Drop some leeches on a Street Gang and watch the friends get to work.</li>
<li>Start Two Kingdoms and pick a side.</li>
<li>Drop Egg Snatchers next to a big town and watch the walls.</li>
<li>Call a downpour and watch where it ends up.</li>
<li>Mark a patch of soil and see who goes to work.</li>
<li>Slide your hill's customs all the way to fighting, or all the way to colonies, and come back tomorrow.</li>
<li>Open <b>The Big City</b>, star somebody on Daycare and read how it is going.</li>
<li>Open <b>Families</b>, tap one at war and turn the director on.</li>
<li>Steer an immortal straight through somebody's gate. Or through the wall.</li>
<li>Beat both challenges. Then do it without Smite.</li>
</ul></details>`;
}

export function aboutHTML() {
  return `
<div class="about"><div class="abname">Motes</div><div class="abver">Version ${VERSION} · ${RELEASED}</div><p>A living hill that fits in your pocket.</p></div>
<p>I wanted something my family could watch, meddle with and get attached to. Not a game that plays you, and not a screensaver that pretends. Creatures that actually live in there, make their own choices and remember who did them wrong. Then I kept asking for more, and it turned into this.</p>
<h4>In the hill</h4>
<ul>
<li>It takes two. Eggs are carried, nested, guarded and stolen.</li>
<li>Friends who pick parasites off each other.</li>
<li>Towns that grow with their residents, and no guaranteed winner.</li>
<li>Families that take in friends, move in together, go to war and send out colonies, in customs that differ from hill to hill.</li>
<li>Towns with big ideas: now and then a city goes up, and its crews take on jobs, worry about them and sometimes quit.</li>
<li>Every creature with a human name, every crew with a title to match.</li>
<li>Looks you can read: cute leaf eaters, frightening hunters, and arms that reach where their owner is headed.</li>
<li>A Workshop, seven floor plans, and worlds with natures of their own.</li>
<li>An ant hill you can see inside: tunnels they dig, weather on top and water that behaves like water.</li>
<li>Director mode. Sit back.</li>
</ul>
<h4>Credits</h4>
<ul>
<li><b>Built by Cappy for his family.</b></li>
<li>The growing brains owe a debt to NEAT, the method by Kenneth Stanley and Risto Miikkulainen.</li>
</ul>
<h4>Under the hood</h4>
<p>Plain web code. No libraries, accounts or ads. Every creature and stone is drawn live, it works offline once installed, and your hill never leaves your device.</p>`;
}
