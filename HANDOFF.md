# MOTES: running log (newest at the bottom)

## 2026-11-20: first build
- Cap asked for a micro-organism sandbox for phone and PC. His answers: top-down petri dish; everything (evolution, raising favourites, building the world, ecosystem drama); the dish catches up while he is away; its own standalone app. Then: visuals do not need polish, the **engine/possibilities** do. "Over the top".
- Built: `sim.js` engine (see README), plain UI in `ui.js`, PWA files. Headless tests (`scripts/sim-test.mjs`, seeds 1-3, 12-45 sim-minutes): boom/bust cycles, brains grow (avg 5 hidden neurons by minute 30), species split and go extinct, parasitism, cooperation, hoarding, building, plagues all appear on their own. Save is about 450 KB; round trip tested. UI checked in the browser pane (render, inspector with live brain, all menu tabs, catch-up overlay). Not yet tried on Cap's real phone.
- **Deployed 2026-11-20 with Cap's OK**: repo https://github.com/CapSail/motes (public), GitHub Pages from `main` root, live at https://capsail.github.io/motes/ (checked live: loads, sim runs, service worker active, no console errors). Deploy = `git push` to `main` (no build step); Pages takes about a minute. Nothing private is in this app.
- Not added to `PHONE_APPS.md` (the PM keeps that file).
- Ideas not built yet: sound, a lineage tree view, symbiosis/colony bodies, player-bred "pets" that stay across dishes, nicer art, haptics, IndexedDB save (localStorage is fine at ~450 KB but a big dish could hit the limit).
- `.claude/launch.json` in the ON SHIFT folder has a `motes-dev` entry (node serve.mjs 5200) used for previews.

## 2026-11-20 (later): evolving squiggle bodies
- Cap asked for procedurally generated squiggle shapes that evolve. Added 8 shape genes (segments, length, taper, curl, wiggle amplitude and frequency, limb count and length). Bodies are drawn as a curling, wiggling spine of segments with limbs and eyes. Shape also changes physics: long bodies run faster but turn slowly, limbs turn better but cost drag, strong wiggle swims cheaper. Shape genes count toward speciation, so new species look different. Old saves load with neutral padded shape genes (a New dish gives the varied founders). Headless run still stable; checked in the browser pane, no console errors. Pushed to main (live site updates in about a minute).

## 2026-11-20 (later still): friendships and families, bigger brains, in-app Guide
- Cap asked for friendships and families. Added: parent/child/sibling recognition, 4-slot friend/grudge address book per mote (bonds grow from proximity and sharing, grudges from bites and stealing, fade over time), 7 new brain senses (mote_rel, mote_friend, friend_f/s, fam_f/s, famcount; NI is now 52, old saves still load), a bond gene (NB=29), starter instincts (drift toward friends/relatives, feed a hungry relative), devoted-pair bonus, inbreeding penalty, diary firsts, Stats counters, inspector text and friend (green) / family (gold) / grudge (red) lines for the selected mote.
- Brain limits raised to 48 hidden neurons / 420 connections; hidden self-loops (memory) allowed.
- Added `guide.js`: in-app Guide tab (opens on first run, `?` button) built from the engine's own sense/action names.
- Headless runs (seeds 1-3, 24-30 min) stay healthy: boom/bust, 4-10 species, family feeding, bonded pairs and inbreeding all occur.
- Not done: the wild-founder random hidden-neuron seeding was dropped when Cap redirected; no analysis yet of whether scent communication evolves; sound still missing.

## 2026-11-20 (night): evolved starter dish, look varieties, yearly journal, follow mode
- **Pre-evolved dish**: `scripts/evolve.mjs <seed> <years> <out>` fast-forwards a dish headless (1 dish-year = 365 days x 200 s; about 4 min of PC time per year at pop 500; mercy floor on). Three 3-year runs (seeds 21-23, `scripts/pick.mjs` scores them): seed 22 won (9 species, 80 hunters, 254 structures, ~33 hidden neurons per mote on average). Shipped as `starter/dish.json` (1.3 MB). First visit offers "Watch it" or "Start a fresh dish"; Menu -> Dish can reload it. Log of the run: `scripts/evolve-seed22.log`.
- Honest finding: every long run lost diversity with time (2-9 species after 3 years from 68 at year 0.25), and species churn is very high (about 1800 tiny species born and gone per year) because SPLIT is low. Not tuned yet; raising `SPLIT` in `sim.js` is the first thing to try.
- Stealing was nerfed (rate 2.6, efficiency 0.5, thief pays upkeep).
- **Look genes** (NB=33): pattern (plain/spots/stripes/bands), accent colour, antennae, tail fin; fin and antennae have small trade-offs.
- **Journal**: year stamps, "Year N in review" entries every dish-year, filters, permanent `w.keep` log for firsts/years/stars.
- **Follow mode**: Follow hides the info panel and leaves a "Following ... info / stop" chip; tapping empty water or pinching keeps following; dragging the map stops it.
- Test tip: the app saves on page leave, so to test the first-visit flow in a browser run `localStorage.clear(); Storage.prototype.setItem=()=>{}` before reloading.
- `prompt()` (Rename) does not work in the Claude browser pane but is fine in real browsers.

## 2026-11-20 (late): install instructions for every phone type
- Cap wanted instructions for new users on making it an app for each phone type. Added a **📲 Install** menu tab (detects Android Chrome, Samsung Internet, iPhone/iPad Safari, Firefox Android, desktop; opens and marks the visitor's own section; shows a one-tap "Install Motes now" button when the browser fires `beforeinstallprompt`; says "already installed" in standalone mode), an "Install it as an app" button on the first-visit screen, and an Install section in `README.md`. Checked with Android emulation in the browser pane. iOS and Samsung steps are written from known behaviour, not tested on those devices.

## 2026-11-20 (night): scents, toxin and temperature you can see; longer senses
- Cap could not tell that toxin/scent buttons did anything. Fixes: **overlays are always on** (all scents, heat, cold, toxin drawn together; the View button still isolates one); a hint line appears when you pick a tool; the brush glows in the tool's colour; motes in toxin get a purple ring; motes releasing a scent give off a coloured ripple.
- Motes now react. **3 new smell genes** (NB=36, `SC_A/B/C`): each mote is drawn to or repelled by each scent (old saves get random tastes). A brain-independent reflex steers by sniffing 26 and 52 units out; **everyone flees toxin** (less so with resistance); **everyone steers toward the temperature it prefers** and away from too hot/cold. `scripts/reflex-test.mjs` checks it: likers move toward a poured scent, haters away, toxin area ends up almost empty.
- **Sense range**: sight/hunting 30-140 became 50-240 (hunters +15%), and **smell of food reaches 1.5x** further than sight. Upkeep cost per range cut (0.003 to 0.0012). A first try at 60-320 with +30% hunters crashed the prey, so it was dialled back; seeds 1-2 stay healthy (pop 90-120).
- Scents now fade slower (decay 0.32 to 0.16/s) so they spread and linger.
- The starter dish was not re-evolved (brains still tuned for the short range); genes load padded. Not tested on a real phone.

## 2026-11-21: walls, short-term memory, new looks, QoL, and a smarter evolved dish
- **Walls are solid for the senses**: every cell a sight line crosses is checked (two stones touching at a corner close it), at any distance. Food, creatures, eggs, scent, toxin, reaching, biting, mating, grooming and shoving all need a clear line (`clearPath` in sim.js). Memory of home or a remembered meal still points through walls, and thieves still head for towns. `scripts/wall-test.mjs` checks straight and both diagonal lines.
- **Short-term memory** (NI=59): each mote remembers where it last saw food and where it was last hurt (fades over about 15 s) plus a slow mood; founders use it. Selected mote shows a dotted line to the food it remembers.
- **Looks** (NB=41): six body styles (beads, smooth tube, diamonds, stars, rings, leaves), spikes, 0-4 eyes, dorsal frill, glow. Cosmetic with tiny energy costs. Old saves get random looks for the new genes.
- **Pods**: strongly bonded friends stay together and even out energy (gold line).
- **Disasters**: meteor tool and random meteors (only when pop > 90), ice age and drought buttons (Menu, Dish), drought also random when pop > 60. First version of these killed dishes (3 of 24 test dishes went extinct); softened, now 0 of 12 to 24 in 40 minutes.
- **QoL**: species spotlight (Menu, Species, 🔦), 🌳 Tree tab (species family tree), save a PNG of the dish, optional sound and phone buzz (off by default; Menu, Dish), diary only announces a species once it reaches 3 members (SPLIT 0.42 to 0.56, about half the species churn), backup save to IndexedDB when localStorage is full (tested, reloads from it).
- **Sense ranges** from the earlier round stay: sight 50-240, smell 1.5x.
- **Evolved dishes** (`scripts/evolve.mjs <seed> <years> <out> [maxPop] [resume.json]`, now can resume a dish): first batch of six 3-year runs lost nearly all hunters and parasitism exploded; fixed by making the temperature reflex only act when a mote is uncomfortable, steal rate 2.6 to 1.2 and efficiency 0.5 to 0.42, bite gain x1.3. Shipped in `starter/`: `dish.json` = Builders (seed 72, 4 years, 48 hidden neurons and 200+ connections per brain, 429 structures, spread over the whole dish, 2 species), `predators.json` (seed 71, 1.5 years, 6 species, hunters), `swarm.json` (seed 76, 4 years, a stable ball of 450 predators; it evolved to clump). Choose them in Menu, Dish. About 1-3 MB each.
- Honest notes: the long runs still end with few species (2-3) because strong brains converge; species diversity is mostly in looks and brains inside those species. Longer runs evolved clumping (swarm). Not tried on a real phone; frame rate in the browser pane was 89 fps with 470 motes on the default dish.
- Test scripts: `churn-test`, `events-test`, `wall-test`, `reflex-test`, `stab-test`, `spread-test`, `pick` (scores dishes, now rewards look variety). Debug flags for experiments: `NOMEM`, `NOREFLEX`, `BG` env vars in evolve.mjs.

## 2026-11-21 (later): full touch UI overhaul
- Cap said the UI was hard to use with big fingers, he did not know what the tools did, and he did not think Plague did anything. Rebuilt `index.html` and the tools/menu/inspector parts of `ui.js`.
- **Top**: three 52px buttons (pause, speed, 👁 what-to-show) and a big Menu button; a small status pill under them. **Bottom dock**: four big buttons (Look, Build, Climate, Powers). Each opens a sheet of tiles with an icon, a name and a plain one-sentence description. Picking a tool shows a strip with the description, brush S/M/L and a green Done. Brush is at least its S/M/L size in screen pixels when the map is zoomed out (`BR()`).
- **Powers give feedback**: Plague and Smite show a message with a count ("Infected 3 motes", or "no motes under your finger"), a ring flashes where they hit; sick motes now glow green and pulse; meteor and new life also report. 
- **Mote panel**: Follow / Star / Feed / Clone at the top, one-line summary, energy bar, and a "More details" button (stats, family, Rename, brain). Tap radius for picking a mote is bigger.
- **Menu**: home screen of 8 big cards (How it works, Species, Family tree, Diary, Stats, Starred, Dish and saving, Put it on your phone) with a Back button on each page. The `?` button is gone (guide is a card). The Guide text was rewritten for the new buttons.
- Checked in the browser pane at 375x812: every tool tile, brush button, view option, speed/pause, all menu pages, dish-page buttons and all mote-panel buttons; no errors (only synthetic-tap vibrate notices). Not checked on a real phone.

## 2026-11-21 (night): critics, a fair world, Day 1 start, names
- Cap asked for a team of critics. Five read-only reviewers (UX, evolution engine, legibility/feelings, QA, creative direction) reported; their notes drove everything below. Cap's goal in his words: a petri dish of smart little AIs with their own tools, feelings and relationships that survive on their own and evolve and surprise; keep the good stuff, cut the convoluted. Cap also said an automatic rescue of a dying dish "is not evolution", so there is none (tested and removed). The empty-dish overlay offers a player choice only (seed new founders / fresh Day 1).
- **Engine fixes from the evolution critic**: photosynthesis is shaded by neighbours and makes you slow (it was a free exploit: every dish evolved into giant plants); cosmetics (style, spikes, eyes, pattern, fin) no longer count toward species labels; mutation-rate floors (MUT 0.25, BRAINMUT 0.3); nests only help small groups; death causes no longer stale; slow climate drift (`w.drift`); plus earlier: geography gradient, crowding cost, rarer species eat better.
- **New game = Day 1, gen 0, `BEST_SEED = 100`** (best of 240 seeds by `scripts/seed-search.mjs`, then `scripts/seed-long.mjs` for 3 hours). Founders come from `founders.js` (16 evolved genomes from ten 3-year runs under the fair rules) plus a hand-wired hunter lineage. Honest numbers without any rescue: 0 of 64 random seeds went extinct in 1 hour (1 fell to 11 creatures), 0 of 24 in 3 hours. Evolved dishes under the fair rules produced no lasting hunters by themselves, hence the hand-wired hunter lineage.
- **UI**: icons over heads (one at a time: hurt, poisoned, sick, hunting, stealing, giving, mate, building, hungry, pod, star), "Doing / Feeling" lines in the creature panel, at most four relationship lines with name tags, smell ripples and pod threads are optional (👁 panel), headline toasts from the diary, plain-words status line, weather tiles in Powers, menu cut to six cards with chips, first-time tour, camera nudges a tapped creature to the top third, undo for build/climate brushes.
- **QA fixes**: `founders.js` added to the service worker and git; service worker revalidates and times out; inspector no longer drops taps; stale-save fix; one `setWorld()`; CSP meta tag; safe-area insets; audio unlock; autosave every 45 s; catch-up modal only after 2 minutes away.
- **Names**: `personName()` in sim.js (first names plus a surname list); children inherit the parent's surname. Species keep their made-up kind names.
- **Optional worlds**: `starter/dish.json` (evolved world A, 420 creatures) and `starter/world2.json` (B), renamed with `scripts/rename-dish.mjs`. Old predator/swarm dishes removed.
- Not done: 'rival pairs', dynasty/epitaph/last-of-its-kind ideas from the creative critic; strain-evolving plague and multiple plant types from the engine critic. Not tried on a real phone.

## 2026-11-21 (late): the story features Cap asked for
- Built from the creative and engine critics' lists: **rival pairs** (mutual grudge, diary kind `rival`, own filter), **family lines** (`m.ln` founder id; "The Kelly family has grown to 60 creatures", Stats record "Largest family"), **record announcements** (oldest, most children, deadliest; rate limited), **obituaries** (starred and very successful creatures; cause, children, kills, friends), **last-of-its-kind alerts** (species at 3 or fewer; Species list shows 🆘 Help which gives food, nests and energy: a player action, not automatic), **per-species firsts** (`milestone2`, once per species), **rename a species** (✏️), and **plague strains** (gene `IMT`, NB=42: the strain mutates when it spreads, hosts with a close immune type resist; Red Queen cycles).
- `scripts/story-test.mjs` shows each story type firing in a 2 hour run. `BEST_SEED` re-picked after the RNG sequence changed: now 175 (0 of 64 random seeds extinct after an hour, no rescue; top 8 seeds all alive at 3 hours).
- Not built: multiple plant types, a nutrient limit (see the biology discussion with Cap: sunlight alone should not be a free lunch, proposed as the next engine change).

## 2026-11-21 (night): sunlight is no longer a free lunch (soil minerals, weak sun)
- Cap asked why anything eats meat when sunlight is free. Real answer (energy is not everything: minerals, weak sunlight, any energy store is exploitable) and the sim's flaw: photosynthesis was free and uncontested, so every dish became giant sun-blobs. Built: **soil minerals** (`w.nut`, one value per cell; photosynthesis needs and uses them; they return from eating waste, from every body that dies, a slow regrowth, and spread between cells; saved in the dish; new brain input `NUT`, NI=60; sun-eaters instinctively drift toward richer soil; plant pellets only grow in fertile ground), **weak sun** (`SUN.k` 0.052 to 0.045 after tuning), and a stronger plant supply (growFood rate 34 then 70). 👁 → **Soil richness** draws it.
- Tuning story (so nobody repeats it): with the old sun the soil limit barely mattered (everyone stayed 0.99 photosynthetic); with sun 0.02 photosynthesis died out entirely (every creature became a pellet-eater, 20-100 creatures); sun 0.045 with soil use 0.03 and plant growth 70 gives mixed outcomes by seed: some dishes stay sun-eaters and drain their soil, some turn to eating plants. Defaults are in `SUN`, `NUT` (sim.js) and `growFood`.
- Re-evolved: 12 runs of 3 years under the final rules (`scripts/evo11`), founders rebuilt (`founders.js`, 24 genomes), `BEST_SEED = 226` (5-6 species at every checkpoint over 3 hours), optional worlds A and B in `starter/` regenerated from seeds 409 and 402 and renamed.
- Honest numbers, no rescue anywhere: 0 of 64 fresh dishes went extinct in 1 hour and 0 of 24 in 3 hours; average population about 110 (the dish is less crowded than before). **Still no specialist hunters evolve** (diet stays near 0.02; creatures do bite each other a lot, 10-20k kills a year, mostly omnivore and cannibal biting because the meat gain floor is 0.15). Making true predators emerge probably needs a prey-density mechanism or a lower biting floor; not tried. The hand-wired hunter lineage still starts every new dish.

- **Meat-eaters now evolve (2026-11-22).** Cap said yes to making hunters evolve. Cause found: a mixed diet gave no payoff (plant digestion fell in a straight line as diet rose, and kills paid the same for any diet below 0.07). Changes in `sim.js`: plant digestion = `1 - diet^3 * 0.92` (a taste for meat is nearly free), kill gain floor 0.15 to 0.05 (generalists no longer free-ride), bite gain x1.3 to x4. Test overrides: globals `__PK`, `__MF`, `__BG` (env PK, MF, BG in `scripts/hunt-test.mjs`, `hunt-long.mjs`, `ext-test.mjs`). Result: 12 three-year runs (`scripts/evo12`) have average diets 0.12-0.28 (was 0.01-0.02), with real meat-leaning lineages (diet 0.3-0.56, up to 49 of 159 creatures in one dish). True carnivores above 0.6 still do not appear. The hand-wired hunter lineage was removed from Day 1 dishes (it starved within 40 seconds). Founders rebuilt from evo12 (24 genomes, 8 meat-eaters, one meat-eater lineage always among the five picked), `BEST_SEED = 62`, starter worlds regenerated from q506 and q508. No-rescue survival: 0/64 extinct at 1 h, 0/24 at 3 h (seeds 300-363 and 400-423). Two of twelve classic-start evolution runs (old hand-wired start) went extinct in the first 2 minutes; that is not the Day 1 start.

- **Arms, tools, real body shape (2026-11-22).** Cap asked that body shape matter to evolution, for arms and visible weapons/gathering tools, and that creatures not look like they move sideways. Sideways: the drawn spine used to curl away from the heading; now the body follows the trail the head leaves (`m.tr` in `drawSquiggle`), with only a wave running down it. New genes ARMS (0-2 pairs), ARMLEN, TOOL (NB = 45, old genomes get no arms). Tools: claw/spear/club are weapons (more bite success, longer reach, armor piercing), pincer/scoop/rake are gathering tools (richer pickups, wider pickup radius); arms cost upkeep and speed. Body plan now has costs and payoffs in `derive()`: segments give energy storage and bite reach but weight, taper trades storage against swim cost, curl trades turning for top speed. Balance lessons: first values let rakes take over (pop 500 then crash), then weapons plus x4 bites caused a predation spiral (8 of 12 evolution runs extinct); settled on `__HB` (weapon strength) 0.4, bite gain x2.5, gather bonuses small. Test overrides: env HB and BG in `evolve.mjs`. `derive` is exported for debugging. Evolved 12 dishes under the final rules (`scripts/evo17`), founders rebuilt (`scripts/make-founders.mjs` now skips genomes with basal over 3.8), `BEST_SEED = 7`, starter worlds from q909 and q903. Survival without rescue: 0 of 240 extinct in 1 hour, 0 of 24 in 3 hours; dishes are sparser than before (about 50-170 creatures). Evolved outcome: nearly everyone grows arms, mostly gathering tools; weapons (clubs, a few spears) are rarer; claws did not take hold.

- **Solid bodies, solid walls, working arms (2026-11-22).** Cap's last asks. Walls: movement is now in steps of at most 4 units, checks the whole body disc (`wallScore`), checks the dish edge at every step (the old radial clamp used to throw a creature through a wall near the edge), and never leaves a creature inside a wall; player-drawn walls (hp 255) cannot be dug by creatures, creature-built ones still can. Collision: after movement every overlapping pair is pushed apart (lighter one further, wall-checked); the only exemption is a creature that is biting and whose current target (`m.bt`) is the other. Arms: sim records `aimK/aimX/aimY` (food or victim) and `actT/actK` (last bite or pickup); `drawArms` in `ui.js` reaches toward it, jabs, snaps pincers, sweeps scoops and rakes. `scripts/solid-test.mjs` tests all of it. Survival after the change: 0/64 extinct at 1 h, 0/24 at 3 h. Restart for every device: `WORLD_VER` in `ui.js` (stored as `motes.worldVer`); a device whose stored version differs drops its old save (localStorage and IndexedDB) and starts the best Day 1 dish once, with a notice. Bump it whenever old dishes should be restarted.

- **Nothing inside walls (2026-11-22).** Cap saw food spawning inside walls. `spawnFood` now refuses solid cells; `clearWalls(w)` (called every second from `structures` and right after a wall is painted) deletes food in wall cells and moves any creature whose centre is in a wall to the nearest open ground (`freeSpot`). Covered by two more checks in `scripts/solid-test.mjs`. No restart needed for this fix.

- **Mind, bites, space (2026-11-25).** Cap asked what is missing, wanted eating and biting to show, readable brain inputs, and less clumping. New senses (NI = 69): PREY_F/S/P, THREAT_F/S/P, FOODDENS, CROWD_F/S (nearest other-species smaller creature, nearest biter, food richness, crowd direction); hand-made grazers/weavers/scavengers flee (`FLEE`), hunters stalk (`STALK`). Innate personal-space nudge away from crowds of 3+ (env `NOSPACE` / `__NOSPACE` turns it off for tests) and crowd cost 0.05 to 0.07 per neighbour over 4. Clump check (`scripts/clump-test.mjs`, `clump-dish.mjs`): Clark-Evans ratio about 0.7 before, about 0.93 now; groups of 4+ nearly gone. Drawing (`ui.js`): two-bone IK arms reach, grab a pellet, carry it to the mouth (`m.actT/actK/actX/actY/actS/actF` set by the sim); `drawMouth` jaws and teeth; `drawBiteFx` tooth marks and kill burst. Brain panel: `mindHTML` shows the strongest senses, decisions and a "because" line using plain names from `IN_LABEL` / `OUT_LABEL` in `guide.js`; the old wiring map is behind a button. Re-evolved 12 dishes (`scripts/evo18`; 4 of 12 died early from the hand-wired classic start, 8 fine), founders rebuilt, `BEST_SEED = 137`, starter worlds from q1006 and q1004. Survival: 0/240 extinct at 1 h, 0/24 at 3 h. `WORLD_VER` bumped to `2026-11-25-mind-bites`, so every device restarts once more.

## Final state (2026-11-25): finished
Cap called it a finished product. Guide, tool tips, README and this log were audited against the build (senses 69, five founding lineages with one meat-eater, arms and tools, solid bodies and walls, plain-words brain panel, autosave every 45 s, personal space, drawn walls cannot be dug). Live at https://capsail.github.io/motes/, `BEST_SEED = 137`, `WORLD_VER = 2026-11-25-mind-bites`. Known honest limit: pure carnivores (diet above 0.6) have not evolved; meat-leaning omnivores do.

## 2026-11-27: survival instincts, power balance, three optional parts
- Cap asked whether survival is prioritized enough, wanted the player's powers balanced better, and a couple of new parts that may or may not evolve.
- Survival (`__NOSURV` / env NOSURV turns it off): hunger steering to food or remembered food, thrust capped when starving with nothing in sight, no smells/gifts when below 35% energy, no building below 50%, unarmed plant-eaters flee threats, breeding only with food around (`__FD`, 0.6), a very full belly, or sunlight. Measured (`scripts/death-test.mjs`): starvation fell from 74% to 62% of deaths (partly because plague takes more now), average share of lifespan lived up a little (0.164 to about 0.18). Starvation stays the main cause: the dish is food-limited on purpose.
- Balance (`scripts/power-test.mjs`, `hit-test.mjs`): before, poison, plague, meteor and heat did almost nothing. Now poison clouds persist and hurt more, plague spreads and bites (2.6/s, spread 1.0), heat and cold brushes are 2.5x faster, meteor radius 135, ice age and drought softened a little, bloom 45 to 25 s, player farms yield 0.07 instead of 0.16, New life drops a family of four with an evolved genome (the old hand-made one starved), Help nests now fade. Cold barely hurts cold-tolerant kinds, by design.
- Parts (NB = 48, genes STING, CAMO, JET, present above `PART_AT` 0.64): stinger poisons through bites both ways, camouflage cuts the range at which a slow creature is noticed, jet gives a 1.7x burst at an energy cost. Old genomes get deterministic values, so about a fifth start with a part. In 10-hour headless runs (`scripts/parts-test.mjs`) camouflage reached 100% in one dish and stingers 81% in another, and both vanished in others; jets spread least (up to about 20%).
- No restart needed (saves stay compatible). `BEST_SEED = 182`. Survival without rescue: 0/240 extinct at 1 h, 0/64 at 1 h and 0/24 at 3 h on other seeds.

- 2026-11-27: How it works audited again after the balance and parts update: added a "What is new" section, moved the survival, parts, arms, walls and meat notes out of "Drama you may see" into their own section, described how each tool hits now, fixed stale lines (Spark, View button, pod lines need smell ripples on, where events are called from, random-event list on the Dish page).

- 2026-11-27: arms redrawn at Cap's request ("holistic, creepy little grabby grabbies"). Arms are tapered flesh in the creature's own colour growing from inside the flank and drawn under the body, with creases, an elbow spur and restless twitching. Hands are body parts: hooked talons, barbed bone lance, knobbed fist, fleshy snapping pincers, webbed hand, long spindly fingers (`taper`, `finger`, `horn`, `drawHand`, `drawArms` in `ui.js`). Legs restyled to match. Simple strokes below zoom 0.85, and off-screen creatures are no longer drawn. Drawing only; no rule or save changes.

- 2026-11-27: full visual redesign at Cap's request (variety, nothing glowing or popping, lighter). `ui.js`: muted palette (`PAL`, `pal`), six body plans in `drawBody`, `drawTail`, `drawEyes`, markings, thin feelers, thorns, ruffled hem; `drawTile` for structures, `drawFood` (on-screen only, squares when zoomed out); sick shows as spots, not a halo; head icons smaller, fainter and only zoomed in; far-out creatures are one thick stroke. Gene meanings and rules unchanged, saves compatible. Ran at 30 fps with 400 creatures in the desktop test browser (that pane appears capped at 30); not measured on a phone.

- 2026-11-27: Cap's god rule: starred creatures are immortal. `kill()` returns false for `m.fav` (energy floor 35% except for old age); a bite on a starred creature gets no meal and nothing can steal from it; Smite and Meteor messages count only real deaths. Unstarring makes it mortal. Covered by `scripts/immortal-test.mjs`. Existing starred creatures became immortal with the update.

- 2026-11-27: detailed journals for immortals. New module `journal.js` (in the service worker file list), stored in `w.journals` and in saves (about 35 KB per long-lived immortal, capped at 700 entries; small talk is dropped first, milestones, cheated deaths and daily reviews last). Hooks in `sim.js` (`jEat`, `jBirth`, `jDeath`, `jCheat`, `jTick` and others), screens in `ui.js` (`renderJournal`, menu card "Immortal journals", button in the creature panel). Chatty events are rate-limited. `scripts/journal-test.mjs`. Creatures starred earlier get a journal that starts at the update.

- 2026-11-27: immortals do not feel age: no old-age check while starred, the brain AGE sense is capped at the prime (0.3), and unstarring sets the body back to its prime instead of dying at once. Years lived are still counted for the journal.

- 2026-11-28: New life gives random killers and nothing can be dropped outside the dish. About 35% of drops (`KILLER_CHANCE`) are three `apex` predators. They last because bodies with diet above 0.6 are cheaper to run and keep, store more and land more bites, hunt by instinct only when below 72% energy, never eat their own pack, and breed only every 90 s and while carnivores are under 12% of the dish (`HUNGRY`, `PRED_MAX`). Tuning history: first version starved in 30 s, second took over and wiped 2 of 8 dishes. `scripts/killer-test.mjs`: killers alive at 30 min in all 8 test dishes, no dish extinct, and in one dish with none left at 10 min carnivores reappeared. These body rules also apply to evolved carnivores. `spark` returns null outside the dish or in a wall (`inDish`); meteor ignores taps outside; clones stay inside. Survival without drops: 0/64 extinct at 1 h, 0/24 at 3 h.

- 2026-11-28: second reskin ("lean in for looks"). Drop shadow (`drawShadow`), one light from the upper left with a shaded side, sheen and wet glints (`volume`), a head for each body plan with fangs or palps (`drawHead`), eyes with coloured irises that look at their target, blink and droop when hurt or sick (`drawEyes`), a slow breathing motion, and a dish floor painted once into an offscreen canvas (`dishFloor`). Fine detail starts at zoom 0.95. With 400 creatures it held 60 fps in the desktop test browser at zoom 0.9 and 2.5 (not measured on a phone). Drawing only.

- 2026-11-28: Cap reported "food has bugs". An audit (`scripts/food-test.mjs` plus a sit-without-eating check) found no engine fault: no broken, out-of-bounds, in-wall or expired food, and no hungry creature sat on edible food for 3 s without eating. The likely complaint was the drawing: meat read as little arrowhead bugs with an eye. Plants are now leaf sprigs and meat soft chunks with a fat streak, and the morsel carried to the mouth matches. Also removed a duplicated off-screen check.

- 2026-11-28: food spawning fixed. Two real faults: farm tiles grew nothing once the dish held its maximum food, and pellets rejected by poor soil showed for a moment before vanishing; a creature-built wall could also sit on food for up to a second. Now a farm tile with fewer than 2 plants always grows (player farm rate 0.07 to 0.12; creature farms may still pile higher while the dish has room), rejected pellets are removed at once, new walls remove the food under them, and drawing skips eaten food. `scripts/spawn-test.mjs`. Survival A/B on the same 128 seeds for 1 h: 1 extinct before and 1 after, so the earlier zero-extinction figures are not a guarantee; expect about 1 in 100.

- 2026-11-28: two fingers no longer fire the active tool. A tool does not act when a finger lands: New life and Meteor fire when a single finger lifts without dragging; brushes, Smite and Plague start after a 180 ms hold, a real drag, or a quick tap. A second finger cancels the waiting action (a stroke under 450 ms old is undone), and nothing paints until all fingers lift. A new primary finger clears any stale touch. Tested with synthetic touch events in the desktop browser.

- 2026-11-28: Cap said the two-finger fix felt buggy. Tightened: brushes respond at once (ring on touch, paint after a 70 ms blink; a second finger within it leaves nothing, and a stroke under 400 ms old is quietly restored with no message), Smite and Plague fire on lift or after 120 ms or a 10 px drag, New life and Meteor on lift, and the finger left after a pinch keeps panning instead of going dead. Simulated touch tests: no tool effect from any pinch at 35 or 200 ms gap.

- 2026-11-28: stinger redrawn (Cap: "stingers look dumb"). `drawStinger` in `ui.js`: two pinched tail joints in body colour, a venom sac with a violet cast, a hooked bone barb and two small spurs, drawn from beneath the tail instead of a tail fin; a simple curved line when zoomed out.

- 2026-11-28 (end of day): How it works audited and brought up to date with every change so far: What is new split into Latest and Also recent, touch rules, farm behaviour, food look and where food grows, poison description, Farm tool tip.

- 2026-11-28: steer a favourite. Starred creature panel has "Steer it yourself": hold a finger where it should swim (`w.steer`, not saved), a Bite button held with a second finger, Done or any bottom button to hand back. While steered it only bites when told and does not build, spray, dig, give or steal. `scripts/steer-test.mjs`; checked with simulated touches in the desktop browser.

- 2026-11-28: control screen for a favourite ("Take control"): thumb stick (analog), round Bite button, top card with name, energy and activity, Release button; the dock and diary pop-ups step aside. Holding a finger on the dish still works. Checked with simulated touches at phone size in the desktop browser.

- 2026-11-28: control screen got a tools fly-out above Bite: wall, farm, nest, granary, dig, and red/green/blue smell toggles (`w.steer.build/dig/smell`). Ordered builds skip the half-full-belly rule but still cost energy.

- 2026-11-28: killer chance from New life lowered from 35% to 10% at Cap's request; menu text updated.

## 2026-12-02: the big ecology update
- Cap asked for: multi-tier food chains, light parasites, eggs that can be eaten, new body variants, deeper soil, pack bonds, meaningful smells, nests and walls that matter and last, preset worlds plus Challenges A and B, a Mote Workshop with an over-the-limits option, and New life killers at 1 in 7.
- New files: `eco.js` (roles, eggs, parasite latching, packs, homes and ring walls, smell meanings, soil base map; sim.js hands it helpers through `ecoInit`), `presets.js` (six worlds, two challenges), `workshop.js` (breed sliders, saved in localStorage `motes.breeds`). Body genes NB=50 (PARA 48, BROOD 49); old saves and `starter/` worlds load and run. `WORLD_VER` not bumped.
- Balance: Challenge A (60 alive after day 6) runs on seed 126 and B (12 of the Keeper line after day 5; wave hunters are steered to the centre via `challenge.raiders`) on seed 33, set in `CHALLENGE_SEED` in `presets.js`. Headless, both are lost untouched and won with simple scripted help (feeding; smiting hunters). `scripts/challenge-test.mjs`.
- `BEST_SEED` re-picked after the wall fix: 92 (168 seeds for 1 h, eight best for 3 h with `scripts/seed-search.mjs` and `roles-test.mjs`): hunters, apex hunters and egg thieves still there at 3 h.
- Honest limits: parasites usually die out well before three hours (add more from the Workshop or Parasite Bloom). Survival on the final engine: 1 of 64 random seeds extinct at 1 h, 1 of 24 at 3 h. Because walls now last and the dish holds more, a step costs about twice what it did and a save about twice the size (about 800 KB at 20 minutes), so the welcome-back fast-forward takes longer on a phone. Checked in the desktop browser at phone size, not on a real phone.
- Tests: `eco-test`, `solid`, `immortal`, `journal`, `steer`, `spawn`, `wall`, `events`, `food`.
- Found while checking: creature structures had been wearing out in about 4 minutes whatever the rate said, because `w.hp` holds whole numbers and each one-second decay rounded down. Slow wear is now saved up in `w.wear`. Another pack's structure now takes eight digs, 3 s apart, and only a hungry creature (under 40% energy) tries; a steered favourite still does it in one.

## 2026-12-02: Motes v2 release
- Cap asked for the update to ship as version 2, with menus, notes and credits written as if it just came out. Menu home is now "Menu · v2" in four groups (Play, Watch, Learn, This device) with a new About and credits page. How it works rewritten with no changelog. Dish page tidied (duplicate weather and world buttons removed; worlds, including random Day 1, live on the Worlds page). README rewritten. `VERSION` lives in `guide.js`.
- Every device gets a one-time "Motes v2" welcome (`motes.v` in localStorage) offering to keep the saved dish or start fresh. Saved dishes are not wiped (`WORLD_VER` unchanged).
- Everything above this entry is the pre-release history.
- Workshop drops arrive starred (immortal, with journals); their children are mortal. Their family does not count toward a challenge total (`challenge.guests`).

## 2026-12-02: towns, grand Two Kingdoms, jump-to-now
- eco.js towns: tight nest cluster, ring walls with gates, yard fields, eggs carried home. Brain-built walls/nests are redirected to towns.
- Two Kingdoms rebuilt: two castles, mountain range with three passes (presets.js, drawLands/drawRampart/drawKeeps in ui.js).
- Away time: no fast-forward screen; about 4 s max, then a report. Offline turn rate is clamped (big steps made creatures spin and die). Keep thinkMask 0 offline.
- TODO: confirm long ext-test results, re-run challenge seed checks, README text.

## 2026-12-02: Motes 2.17
- Cap's asks: mating the only reproduction; real egg logic; parasites that reproduce; towns sized to the pack; pack/hive/horde/ambush styles; family peace; unguarded nests wrecked; egg thieves breach walls; steered wall ramming; dish shapes; world-only features made permanent; rebuilt Workshop; more looks and family crests; stackable view layers; hybrids; symbiosis; one surprise (director mode); all menus rewritten in Cap's voice, professional, no emojis or slang, credit "Built by Cappy for his family."
- New files: `features.js`, `director.js`. VERSION 2.17 in `guide.js`, cache `motes-v2.17`.
- Voice for menu text: short plain sentences, confident, a little dry wit, no redundancy, no emojis (icons stay only on tool/control buttons and the mood faces in the dish).
- Balance: parasite breeding cap and upkeep reworked; `newcomers()` in features.js re-seeds hunters/parasites/thieves that stay gone about 2 minutes (not in challenges or with random events off). 90-minute headless runs on 12 dishes: all alive, 90-290 creatures typical, parasites present nearly everywhere, hunters often low (0-5) between arrivals.
- Challenge B: the Keepers were starving even in the previous release (one-kind crowding penalty); the penalty is now off for them. Lost if left alone, won with periodic feeding in a headless check. Challenge A moved to seed 15 (seed 126 became winnable untouched after the parasite rework): lost alone (37 alive), won with help (67).
- WORLD_VER not bumped: saved dishes are kept. Old Two Kingdoms saves gain permanence and crowns; other world features appear when that world is started.

## 2026-12-03: food grows as meadows, spawns rebalanced (overnight)
- Cap: "Fix it and balance spawns all around when testing for the best visual outcomes... Don't drop this till it's done and tested and deployed."
- Food (sim.js `GROW`): patch limit per 70-unit square scaled by soil and open ground, carrying capacity (850 x fertility), plants wither after about 200-400 s, creature farms stack at most 4, plant age saved, old heaped saves thinned on load, dust devil flings food clear (it used to heap it against walls).
- Balance: hunters fend off non-hunter teeth (`BITE.guard` 0.25, `feast` 1.35), hunter breeding wait 26 s, egg thieves capped at 8% (`BROOD`), parasites 9% (20% in the mire, `PARA`), arrivals (`features.js ARRIVE`): after 80 s when hunters are under max(4, 5% of dish), parasites under 4 (14 in the mire), thieves under 3.
- Scorecard (scratchpad run.mjs, 60 sim-min): before, a tenth of the dish held about 72% of food, worst single square 406 pieces; after, about 42%, worst about 10, no extinct dish in 42 runs.
- Seeds and worlds: `BEST_SEED = 110` (best of a 208-dish search), Keepers challenge seed 4, Long Winter fertility 0.68 (seed 15), Hanging Garden 1.4, Two Kingdoms 1.15 (1.3 made it noticeably sicker). Plants only take on soil that suits the world's starting ground (`base * 1.3 + 0.15`), so the Barrens stays bare between oases.
- Verified: 0/64 extinct at 1 h (seeds 300-363), 0/24 at 3 h (400-423); both challenges lost if ignored and won with help in headless runs; test scripts pass; every world looked at on a phone-sized screen with no console errors.
- Known limits: hunters still lean partly on newcomers; by 3 h many dishes are down to about 5-10 species; a few meat chunks linger past 140 s (meat decay unchanged); not tried on a real phone. Founders were not re-evolved.
- Old saves (measured): 2.17 saves carry over with ordinary ups and downs. Big dishes from before 2.17 (cloning era, 250-450 creatures) fall to about 40-110 within 3-12 minutes of loading, under plain 2.17 and under this change alike (8 test dishes, none extinct, 75-180 after 45 minutes). The cause is mating-only breeding, not the food.

## 2026-12-03: Motes 3
- Cap's asks: parasite grooming for the social kinds; rebalance everything; egg thieves not overpowered, pests living on scraps so towns can grow; no one kingdom winning every time (no forced ties: "every dish will be different... can also be shaped and poked", a healthy economy shows as many thriving creatures); funny human titles instead of species-style classifications; director mode up to date; menus fact checked; push as new and restart all games.
- Grooming (`ecoGrooms`/`groom` in eco.js, `GROOM`): Herd and Hivemind help their own kind, family and friends; Pack hunter only packmates; others never. Eats the parasite about half the time, otherwise pulls it off. Immortal parasites are only pulled off.
- Pests (`PEST`): parasites and thieves steer to scraps and get 1.8x from them; spoiled eggs drop a scrap. Thieves hunt eggs and chew only when under 70% energy, are full for 30 s after an egg, eggs feed them less, walls and nests take longer; strangers wreck nests only when hungry. Thief breeding cap 6%.
- House pressure (`KING`, no caps): a family over 34% (a crown over 64% of the two) and over 35 strong is found first by parasites and thieves and can catch crowd fever (off with random events off; challenge line exempt).
- Titles: species names from `kindName` (sim.js); roles `ROLES`, way-of-life display names `NICK` (internal temper keys unchanged). `scripts/rename-kinds.mjs` retitled the two shipped history worlds.
- Director: grooming, scraps and crowd fever shots; thief raid only when hungry.
- `VERSION` 3, cache `motes-v3`, `WORLD_VER` bumped: every device starts over once (Workshop breeds survive). `BEST_SEED` 130, challenge seeds winter 10, keepers 3.
- Scorecard, 42 dishes, 60 sim-min, before -> after: eggs eaten 6% -> 2% of laid; walls and nests wrecked 133 -> 41 per hour; creatures 153 -> 166; kinds 25 -> 28; hunters 5.9 -> 7.9; time a Two Kingdoms crown held over 3/4 of the two 30% -> 15%.
- Verified: 0/64 extinct at 1 h (seeds 300-363), 0/24 at 3 h (400-423); both challenges lost if ignored, won with help (winter 7 alone, 87 helped; keepers 0 alone, 43 helped); test scripts pass; checked at phone size with no console errors, not on a real phone.
- Known: thieves are a larger share of the dish than before (about 7-10%) because they live longer on scraps, though they do far less damage.

## 2026-12-03: walls and new evolved worlds

- Walls: a line is a line (see the senses note below). The live code before this let creatures sense through diagonal joints, and through any wall closer than 30 units.
- Challenge dishes moved to seeds 22 (winter) and 9 (keepers): lost if left alone, winnable with help.
- Both evolved worlds were regrown under these rules with no rescue (`scripts/grow-world.mjs`): A is seed 115, B is seed 114, each at 60 sim-minutes (18 dish-days). Each kept its towns over a further hour of testing.
- Checked: 64 seeds x 1 h and 24 x 3 h with no extinction; all presets and Day 1 alive after an hour.
- Long runs: towns faded after about hour 1 (also on pre-Version 3 code). Fixed the same day, see the next section.

## 2026-12-03: towns last, kinds are tribes

- Cap's asks: fix the fading towns; kind names should read like "the Anxious Tanning Addicts tribe"; check menus; update docs.
- Cause of the fade: a genome cliff. The hunter's perks (cheap upkeep, rare breeding, thicker hide, carried eggs) began at diet 0.5, while the hunter's limits began above 0.65. Evolution piled into the gap and stopped keeping nests (keepers fell from 74% to 4%).
- Fix (`HUNT` in eco.js): perks fade in from diet 0.6 to 0.7, nest keeping ends at 0.62, rare breeding, hunter limits and bite feast/guard all start at 0.65.
- Measured, 12 seeds x 5 h, old -> new: standing structures hour 1 193 -> 251, hours 1-3 47 -> 193, hours 3-5 16 -> 158; towns in hours 3-5 2.1 -> 6.0. 10 seeds x 10 h on the new rules: 4.3 towns in hours 5-10, no dead dish.
- Still drifts on long runs: more mixed eaters, fewer tribes (about 7 by hour 5-10), less social founding.
- Saved dishes: 8 continued for an hour under old and new rules. Under the new ones none died and each kept or rebuilt towns.
- Tribe wording: `names.js` holds the titles and `tribe(name)`. Generated titles are pluralized; names a player typed are left as typed. Diary lines already saved in a dish keep their old wording. "Kind" and "species" in menus and stats now read "tribe".
- Evolved worlds regrown (`scripts/grow-world.mjs`): A is seed 115, B is seed 110, both at 90 sim-minutes (27 dish-days), each run a further hour with towns intact.
- Challenges: earlier balance checks stepped the sim at 0.2; the app steps at 0.05, and there Guard the Keepers could often be won untouched (also true of the live version before this). Re-judged at 0.05 with 6 small variations each: Winter is now seed 20 (untouched 0/6 won, helped 6/6); Keepers keeps seed 9 with the target raised from 12 to 40 (untouched 1/6 won, 0/1 at normal speed with no input; fed and defended 6/6). Some Keepers founding families starve inside their own walls whatever the player does, which is why the seed matters.
- Judge any future challenge change at step 0.05, with a tick every step.
- Fixed in passing: the "only 3 left" warning repeated after every reload (`warned` is now saved).
- Group rules (from the PM, 2026-12-03): Motes is listed in `..\PHONE_APPS.md`; "5 🧫 MOTES" is its one and only chat, it edits only this folder, and it uses no side agents or side chats.

## 2026-12-03: Motes 3.5, houses

- Cap's asks: some mote types form house bonds; friendly houses that encroach merge or war; splits too; some dishes big diverse towns, others lots of little colonies; keep the project well segmented so changes hook in easily; check every menu; publish. And: "it's not about how the dish needs to turn out every time, it's keeping it variable enough to be something very different, and just as alive and thriving, is the goal." That sentence is the balance target: look at the spread across seeds, not only the average.
- Structure: `hooks.js` is the plug board (hooks listed at the top of the file). `houses.js` is the rules (numbers in `HOUSE`), `houses-ui.js` everything visible, `customs.js` the per-dish dials (`warm`, `wander`, `gut`). README has the steps for adding the next system.
- Houses: Herd, Hivemind, Horde and Pack hunter bond. Taking in friends (strangers too in warm dishes), a house supper table, crowding pressure that ends in a merge (bigger mixed town, two names) or a war (truce, surrender or exile), and splits that trek off to found colonies. Off in both challenges and Two Kingdoms.
- Customs: rolled from the seed with their own dice. `gut` (diet exponent 2 to 3) lets stomachs differ between dishes. Dishes saved before 3.5, challenges and Two Kingdoms keep gut 3. `WORLD_VER` not bumped.
- Anti-clumping: in big towns creatures only head for the middle at night from outside the walls, spread by id (`eco.js`).
- Guard the Keepers: target 60 (was 40), three raiders in each of the first two waves (was two). Seed 9 unchanged.
- Evolved worlds regrown: A is seed 531 (melting pot), B is seed 491 (open frontier, 17 settlements), both 75 sim-minutes (23 dish-days).
- Checked: no dead dish in 64 runs x 1 h, 24 x 3 h and 12 partway to 10 h (2 to 9 hours reached). At 1 h, per dish: population 118 ± 30, tribes 22.5 ± 5, towns 9.5 ± 2, biggest town 25 ± 8 (peaks to 35 ± 13), per hour 2.7 move-ins, 2.0 wars, 4.2 partings, with wide spread. Ten rule tests pass; killers dropped into a dish last and the dish lives; both challenges lost when left alone at the app's own step. Phone-size menu check in the preview, no console errors; not tried on a real phone.
- Open: tribes still thin out on long runs (it predates the town fix). A full 10-hour run of 12 dishes was started after publishing; see the next note.
- Ten hours, 12 dishes, 3.5 rules: none died. Against the pre-houses rules on the 10 shared seeds, hours 5-10: tribes 6.8 -> 6.9 (thinning NOT fixed; 24 in hour 1), population 72 -> 73 (about 120 in hour 1), towns 4.3 -> 7.3, and town counts differ more between dishes (spread 1.0 -> 3.3).

## 2026-12-03: Motes 3.6, why tribes thinned out, and the fix

- Cause: brains keep growing. `cross` keeps 65% of wiring only one parent has (children come out bigger), and `mutateG` adds more than it drops. Average went about 175 -> 300 connections in 4 h. Big brains cost more to feed, and `dist` measures wiring as a fraction, so new tribes almost stop forming (about 29 per 15 min early, under 2 by hour 4).
- Candidate fix (sim.js): in `cross` use 0.5 instead of 0.65 (both lines); in `mutateG` drop a connection with probability `0.17 * bs * c.length / 180` instead of `0.04 * bs`.
- Measured, live 3.5 -> candidate: 1 h (64 dishes) creatures 118 -> 151, tribes 22 -> 39; 3 h (24) 105 -> 151, 12 -> 27; hours 7.5-10 (12) 69 -> 103, 6.8 -> 11.3; biggest town grows too. No dead dish. Trade-off: fewer pure plant eaters late on (40% -> 16%), more mixed eaters. Tribes still decline, more slowly.
- Cap okayed publishing. Applied (`EVEN` in sim.js). Ten rule tests pass; saved 3.5 dishes carry on fine under it.
- Challenges unchanged (step 0.05, 6 variants): winter seed 20 untouched 0/6, helped 6/6; keepers seed 9 untouched 1/6, cared for 6/6.
- Day 1 seed stays 130 (among the liveliest of 65 under the new rules; about 350 creatures around minute 15-30, then about 170).
- Evolved worlds regrown: A is seed 531 (melting pot), B is seed 448 (restless country), both 75 sim-minutes.
- Hunters dropped into dishes (`killer-test`): 36 seeds each way, one dish died under 3.6 (seed 110) and none under 3.5; at 30 minutes the median dish with hunters in it held 128 creatures under 3.6 against 94 (24-seed batch). Welcome card rewritten for 3.6. Not tried on a real phone.

## 2026-12-03: anonymous play counter

- Asked for through the PM chat; Cap okayed publishing it here, with the About line updated. Code is `..\app_plays\ping.js` with APP = 'motes', at the end of `ui.js`: one +1 per device per day, no IDs or personal data, never on localhost, fails silently, uses only the `p.motes` storage key.
- Later the same day Cap chose not to mention the counter in the app: the About page says nothing on the subject (and the old "no tracking" wording stays gone). README keeps the technical note. Cache `motes-v3.6.2`.

## 2026-12-03: Motes 3.67.3, every dish starts over

- Cap asked for this version number, a reset of all dishes, a full menu check and a publish.
- `WORLD_VER` bumped: each device drops its saved dish (starred creatures and journals in it too) once and opens a fresh Day 1. Workshop creatures stay. No rule changes since 3.6.
- Checked in the preview at phone size: the reset (old save dropped, Workshop kept), every menu page and tab, the guide, the tour, all twelve worlds, creature panel, journals, tools, view layers, director, Workshop save and drop. No bad text or console errors. Dish file download and load not clicked; not tried on a real phone.

## 2026-12-04: Motes 3.92, director mode rebuilt

- Cap's ask: much more director mode, more caption variants, shorter captions, tribe names only when they matter, and shots that visibly show what they describe.
- Why shots missed: many moments last about half a second of dish time while the camera took about a second to arrive, nothing marked who was meant, and the speed button could run action at 8x.
- Now: the world nearly stops during the flight; live scenes (chase, raid, hatching, courtship, leech, hunger, wall break, carry, trek) are watched to an ending; rings, name tags, arrows, dimming, ghosts and bursts show who is who; director mode is only offered at 1x (the clapperboard hides at other speeds, changing speed ends it).
- Lag: scene search uses a grid and runs twice a second; on 225-creature dishes it averages 0.5 ms and the director about 0.02 ms a frame on this PC, against 4.5 ms for one world step. The dimming is one pre-painted picture, and it switches itself off if the frame rate drops under about 34.
- Split in four files: `director.js` (camera, pacing, `SHOT`), `director-scenes.js` (finders and watchers), `director-lines.js` (`SAY`), `director-draw.js`. To add a moment: a `SAY` entry and a finder. `w.news` in houses.js now carries names and house ids. No sim rule changes, no dish reset.
- Test: `node scripts/director-test.mjs` (add `-v` to read every caption). 8 dishes x 8 min: 447 scenes, 32 kinds, subject on screen after arrival 100%, captions average 29 letters, longest 61. Checked by eye in the preview at phone size (chase, stolen kill, courtship, new town, war declared, war party); not tried on a real phone.

## 2026-12-04/05: Motes 4, new bodies, looks by diet, arms and a calmer view (published)

- Cap's asks, in order: spiff up the cluttered look without long simulation tests; redraw the body plans ("neat shapes and colors, no shining lights, surprise me"); faces with expressions; then "the faces make them look lame and childish... we can be cool looking and creepy"; "keep the dish fast, we can go back to no reactions" and fix arms that "jut out hard randomly"; then "hunters to be scary, leaf eaters to be cute... identifiable. Match the faces to that logic". Cap named it version 4.
- `bodies.js`: one `PLANS` entry per style (outline, draw). Style numbers and genes are unchanged. `dietRole` follows the creature titles (`m.tier`): LEAF (Sunbather, Vegan Hippie), MIXED (Buffet Regular), HUNTER (Grill Master, Hostile CEO), LEECH, THIEF. Hunters: dark hide, bone barbs and forked tail, red trim. Leaf eaters: lighter, chubbier. Sunbathers: petals. Far silhouettes are by role: pill, drop, red-edged barbed dart, sack, snout.
- `faces.js`: drawn in the head's frame, no mood reactions (do not bring them back unasked). Leaf eaters get round glossy eyes, bobbled feelers, blush and a tiny mouth; mixed get almond eyes and small tusks, whiskers or feelers; hunters get slit eyes, heavy brows and pincers, fangs, needle grin or split jaw, bigger for Hostile CEOs. Every diet has its own mouth (smile, Sunbather straw, tusk nubs or feelers, hunter jaws, CEO double jaw, Freeloader ring, Porch Pirate beak); keep it that way. Jaws open only when biting or chewing. Mood icons are back to the calm-view rule.
- Arms (`drawArms` in ui.js): held out front, paddling with speed and leaning into turns; reach only for food or victims ahead (about 60 degrees either side, kept relative to the body); jab in turn when biting; the nearer arm takes food to the mouth.
- Calm view: smells a faint haze (Strong smells layer, or hold a smell brush), darker floor, a dark cushion under bodies, fuzz only from zoom 2, house floor colors and name plates, joined walls from farther out.
- Fix: an unclaimed placed nest gave off blue "taken" smell, which covered it and pushed creatures away. Only claimed nests smell now. A dish without placed nests runs exactly as 3.92 did (4000 steps compared on Day 1 and Evolved world A).
- Also fixed: the creature panel text said "undefined" for beetle, jellyfish and manta bodies.
- No dish reset. Drawing speed on this PC, phone-sized, 237 creatures, ms per frame, 4 vs 3.92: close 39 vs 41, mid 20 vs 19, whole dish 9 vs 9. Director test clean. Not tried on a real phone.

### Menu check after Motes 4 (published)
- Cap asked for every menu item to be checked against the code and the update published. All pages, workshop tabs, tool sheets, the tour and the creature panel opened at phone size: no errors, no side scrolling.
- Fixed: guide still called the icons over heads a face/mood and said gold lines show family (icons are urgent only until close zoom; lines are green friend, red rival, gold family). Arms text now says what arms do. Workshop Looks and Appetite now say diet decides the looks. Dish settings tells phone players the creature cap returns to 450. sw cache motes-v4.1; app version stays 4.

## 2026-12-05: Motes 5, big towns, jobs and The Big City (published)

- Cap: "Some nest colonies should want to build giant towns.. not all the time but I'd like to see some get bigger and the tribes worry about their roles in big towns." Then: recheck menus and add a giant town starter world.
- `city.js` (new, plugged through `hooks.js`, numbers in `CITY`): a peaceful house with 19+ residents may catch the building bug (odds scale with ambition cubed, far lower once a city stands). `t.city` raises the town's size cap to tiers 6 and 7 (r 148 and 196 in `SIZES`, extra nest `DISTRICTS`, more yards and fields), swallows tiny neighbors, draws in the homeless until 90 residents. City walls hold through lean nights (`ecoLand`).
- Towns with 24+ residents (stop under 18) hand jobs to tribes: works, garden, watch, grocery, daycare (`labor`, `steer`; it costs energy). `needs` scores each job 0..1; a tribe's worry climbs while its need is high (plus being outnumbered or walled in), and boiled over it walks out as a new house (`walkOut` in houses.js) or swaps jobs (one swap per 100 s per dish).
- Custom `dream` (ambition) in `customs.js`, slider in Dish settings. Old dishes get it from their soil seed. Challenges and Two Kingdoms are untouched (checked identical to the published code).
- Seen on screen: city plates, avenues, square, monument and flags (`drawCities`, `drawLandmarks`), job sashes (`drawSash`), panel job line, Houses "Big towns" list, Stats line, guide section, director shots (`bigplans`, `metro`, `walkout`, `fretting`, `worker`, `skyline` ...).
- Starter `starter/city.json` (Worlds, The Big City): seed 256 grown 72 sim-minutes with ambition 1 by `scripts/grow-city.mjs`. Opens zoomed on the metropolis.
- `VERSION` is "5" (Cap's OK), `sw.js` is `motes-v5` and lists `city.js`. The welcome screen announces the cities. No dish reset.
- Tests: ext 64 seeds 1 h and 24 seeds 3 h, 0 extinct. seed-long 130 and 7 end about where the published game does. wall, solid, events, immortal, journal and director tests pass. Winter, keepers and kingdoms presets match the published code exactly over 600 s. Drawing, phone-sized on this PC, ms per frame, Big City vs evolved world A: close 27 vs 12, mid 14 vs 6, whole 1 vs 2. Not tried on a real phone.

- Lifelike skin pass (`flesh` in bodies.js): shaded rim, soft back ridge, segment creases, mottling. Close zoom only. Committed, not yet published; not timed.
- Animal build (`build` in ui.js): head, pinched neck, deep chest, tapering tail on every body plan, by segment radius. The skin pass now draws only from HAIRY zoom, so no lag.

## 2026-12-05: director lag fix

The close-up skin (clip plus wide rim strokes) cost about 25% of draw time at director zooms (preview, dpr 2: 33.0 ms with, 26.4 ms without). `flesh` no longer clips or draws rim strokes (about 12% now, by hand only) and is skipped while director mode is on (`KIT.film`). Not measured on a phone.

## 2026-12-05: water and The Lagoon, published

- `water.js` (new, plugged through hooks): water is a per-cell field `w.water`, painted with the Build tool, erased, undone and saved (`out.water` as runs). A dry dish is untouched: two seeds stepped 3000 times matched the previous build exactly.
- `swimOf(m)` = 0.3 fin + 0.7 taper - 0.08 per limb pair; `SWIMMER` 0.85. Swimmers glide and spend little; waders slow, tire and turn back. Water washes parasites off and grows greens.
- World `lagoon` in presets.js (seed 3 via `CHALLENGE_SEED`): ring lake, island, three rivers with fords, three schools of swimmers.
- Director shots `swim` and `wade`; guide section "Water"; creature panel line.
- Tests: Lagoon, 16 dishes 1 sim-hour (step 0.2) none extinct; seeds 0-6 for 3 sim-hours none extinct; app step 0.05 for 30 sim-min on seeds 0,1,3,5,7,14,15 all alive. Swimmer share ends anywhere from about 6% to 93%. wall, solid, events and director tests pass. Checked in the preview at phone size; not tried on a real phone, frame time not measured.
- Menu version is still 5 and there is no new welcome note.

## 2026-12-05: homes drawn as nests (published)

Cap wants towns to look like nests, not towns or cities. `nests.js`: woven twig rims for every home, creature-built walls as stick knots and farms as moss beds (cached stamps), big towns as nests within nests with worn curved trails, a central clutch and feathers. Player stone, maze rings and Two Kingdoms castles stay stone. Names and menus still say town and city. Checked in the preview with The Big City, no console errors; frame time not measured, not tried on a phone. director tests not rerun (drawing only).

## 2026-12-08: version 6, aquatic habitats

- Water grows its own algae. Land growth and the Food brush now respect shorelines. The brush places algae underwater and greens on land. Draining a pond removes its algae on the next step.
- Gills are a mutable body gene. Deep water costs more energy to breathe in than the shallows, and gills improve the energy gained from algae. Swimming ability still comes from the body and tail. The old free energy bonus for strong swimmers is gone.
- The Lagoon starts with three schools with variable gills. Visible gill slits and the creature panel show the trait. Workshop gills are under Looks.
- Version 6 starts a fresh dish once on each device. Workshop breeds remain. Built-in starter worlds still load.
- Worlds use distinct terrain palettes. Nest growth now follows residents, food, cohesion and available space. The largest nests can reach a radius of 242, and lean settlements contract.

## 2026-12-09: 2.2.0, the ant hill rework (branch `hill`)

ChatGPT's Ant Hill release (main) was thrown out as thin; this rebuilds the hill on the full v6.1 engine.

**Cap's rules for it:** side-on hill, weather on top, detailed water. Do not script evolution (no role caps, dominance penalties,
restocking or handouts). Names are gritty "streets of Ant Hill", American, gangster first. No props or landmark artifacts: one
living alien anthill. Creatures must be believable underground (no fish, jellyfish or rays), very individual, moving naturally.

**Where things live (each part plugs in through `hooks.js`):**

| File | What it holds |
| --- | --- |
| `hill-shape.js` | size, floor plans, first carving, finding open spots |
| `hill-paths.js` | tunnel path finding, scent trails, instincts |
| `hill.js` | digging, hauling, weather, gravity, nothing-stays-buried, saving (passes on shape and paths) |
| `hill-motion.js` | cling, climb, fall |
| `hill-growth.js` | the living skin on damp walls |
| `hill-draw.js` | all hill drawing; changes nothing |
| `hill-life.js` | one door to the three above |
| `water.js` | water, soil moisture, water table |
| `hill-art.js` | boulders and ground art |
| `bodies.js` | the twelve underground bodies |
| `dialog.js` | in-page yes/no, name and notice boxes; never use `confirm`, `prompt` or `alert` |
| `side.js` | draws every hill creature from the side (profile), using the leg kit in `bodies.js` |
| `spoil.js` | the mound (dug soil carried up and heaped) and the empty shells of the dead (carried into heaps, mushrooms on old ones); plugs in through `hooks.js` (`dug`, `died`) and feeds nobody |
| `hill-memory.js` | rooms a creature has seen, ate in or got hurt in; sick neighbours to avoid |

A new part is a new file that calls `plug({ step, steer, save, load })`; add it to `sw.js`.

**Gotchas:** anything placed at a random point must use open space (`livingSpot`), most points are solid. Food must be able to
fall past built tiles or nothing can reach it. Wall senses are turned down in the hill or creatures freeze in tunnels.

**2026-12-09 evening (branch `hill`):** hill 94 cells wide (the Lagoon keeps the narrow floor plan: swimmers died out in the wide one).
Tunnel by driving, one-tap Build, new drive pad. Planted-foot legs, side views. Farms, nests and stores need earth or wall under
them (beds never stack; a farm over air drops). Only diggers (scoop or rake hands) dig or answer flags; a far flag also flags a
way to it. Creatures react to food drops, lightning, meteors and poison, and flee hunters.

Lagoon: `w.fert` is 0.5. With the wider hill, land creatures filled the 300 limit and the swimmers died out within 20 minutes.
Water-test: run all of seeds 1 3 7 11 23 31 and read the exit codes.

Drawing: scenery and each creature are drawn to their own canvases and stamped (`stampCreature`, `drawScene` in ui.js); a share is
redrawn each frame. Keep new per-frame creature drawing inside `drawSquiggle`. Frames are capped near 60 a second.

**Known:** founding hunter packs often die out in the first minutes (big omnivores mob them in narrow tunnels). Starvation with
food around is a bit higher than in the dish. A long run can still dip hard after a plague.

**2026-12-10:** this chat's role is in `CLAUDE.md` (kept on this PC only, not in the repo); live is `motes-v2.2.0-hill-27`. Cap's latest rules: the same detailed bug at every zoom (no blobby stand-ins), no shadows, smooth on the phone, and swimmers never haul in `spoil.js`.

## 2026-12-11 overnight: MOTES X (everything above is about the old ant hill)

Cap asked for a restart from scratch, "Motes X", published to the same app. The notes above no longer describe the live app;
the old code is in git (local tag `motes-classic`), old saves on the phone were left alone, and the unpublished hill work is on
local branch `hill-28-parked` (never push it).

- Live 1: commit `20cffcd` (planet, people with their own nets, words, learning).
- Live 2: brains that grow (`NHMAX` 32), eight heritable bodies, kinds, Evolve page, family tree, gifts, the mind sheet with sense
  tricks. Save format v2 (reads v1). Service worker cache `motes-x-2`.
- Checks: `node scripts/test.mjs`, `node scripts/evolve.mjs 40 1 2 5`. Not yet tried on a real phone.
- Cap's taste: the surprise of what a brain can do is the point. Never script evolution. Nothing may lag or glitch.
- Live head `04e21c8` (adds: phone back gesture closes screens). Paused 2026-12-11 about 2:15 AM at 86% of the 5-hour window;
  one-shot timer set for 5:07. Still to check: service worker registration (failed inside the desktop preview pane only,
  sw.js itself serves 200), backup save/load and "new world" buttons, a real phone.

## 2026-12-11 early morning polish
- Word news is one note at a time now (it had been burying the evolution news); backup save/load, new world and offline
  caching checked; tapped creatures are no longer hidden behind their card; narrow-phone top bar fits. Cache `motes-x-3`.
- Brain size: upkeep cost 0.002 / 0.004 / 0.008 per neuron makes no difference over 2 hours (average about 5.5, and it can
  fall back later). Bigger brains only learn faster, which is too small an edge. To make brains matter they need an
  ability people can see. Ask Cap before adding one.

## 2026-12-11 morning: big brains matter now
Cap: "add what you think is missing" - entertained and awestruck first, then fun to mess with, all powered by the brains.
- Memory: two new senses (26 -> 28). A bigger brain holds 1-3 places where a meal was good. Dotted lines when selected.
- Ideas that only fit a big head (`IDEAS` in world.js): spears 6, baskets 7, rafts 9, drumming 11, sky lanterns 14,
  standing stones 17 neurons. One fewer neuron is enough to be shown. Forgotten if the last one who knows dies.
- Courting rule (a designed rule, told to Cap): above 100 people, couples who know more ideas conceive sooner. Without
  it births went to whoever was first in line and brain size only drifted (about 5-6). With it: 9-10 at 90 min,
  12-14 at 4 h. Upkeep cost and an energy threshold made no difference when tried.
- Also: thought bubbles, Pick up (move a person), Ideas section on Evolve, butterflies / fireflies / jumping fish,
  softer surf, one sharper founder (7 neurons) per camp, a brain gift gives a burst of new thought.
- Save format v3 (reads v1 and v2: same mind gives the same answers after conversion). Cache `motes-x-4`.
- Checks: `node scripts/test.mjs` (all pass, includes the new features), three 4 h soaks clean.
  The preview pane stops animating when hidden: step with `__x.W.step` + `__x.draw()`. Not tried on a real phone.

## 2026-12-11 midday: brains decide how to use ideas, shelter, families, clearer buttons
Cap: yes to everything in the critique, "make sure the buttons are intuitive. If I say a word I shouldn't need to panic switch",
then "are gathering and shelter properly working? can families stick together, form tribes and split at maturity?"
- New action 'use' (ACTS 9) and two senses 'fire near', 'friend hurt' (NIN 30). `toolUse()` in world.js: the net says use, the
  context decides what happens (spear, medicine, basket, raft launch, drum, lantern, stones). Using with nothing to do costs
  energy, counts as a miss and makes that context less eager; a good use counts as a hit and makes it more eager. People
  are born with random guesses (USE_BASE in brain.js x random 0.2-1.6), the discoverer / copiers / "Show them" get a teachUse bump.
  `m.hits`, `m.misses`, "handy" badge (hits >= 4 and at least as many as misses), mind sheet "HOW THEY USE THEIR TOOLS".
- Raft is a launch (`m.raft`), not a permanent swim. New idea: medicine (heals a hurt friend). Seven ideas now.
- Every world deals out head sizes in its own order (`w.need`, `needOf`): the two smallest go to two of spear/basket/medicine/stones.
- Shelter: a hut within 0.035 gives `m.roof`: no cold penalty, sleep costs less and heals twice as fast, prowler bites x0.4.
- Families: children (`!m.grown`) take their parent's position as home until age 0.7 days, then `leaveHome()`: found a camp
  (up to 9 tribes of 3+) with up to 3 siblings, or join a small camp. `m.tribe`, `m.pa`, `w.tribeSize` (set in census).
- Powers: Shake things up page (send prowlers, turn the land, grow a grove), Gift page "Show them an idea" (`youShow`).
- Buttons: Speak panel has Food / Danger / Come right under the words (`youFeed`, `youWarn` (bolt lands beside them), `youCall`);
  card has icons, "Following" toggle and a collapse button (default collapsed on short screens); hunger bubble is now a drooling face;
  names agree everywhere (Evolve, Gift, Find).
- Save format v4 (reads v1-v3; old minds get typical tool guesses). Cache `motes-x-5`.

## 2026-12-11 evening: install-as-app checked and finished
- Manifest and service worker were already valid. Fixed: maskable icons are now their own files (`icon-maskable-192/512.png`, globe at 80% so nothing is cropped), `any` icons kept separate, added manifest `id` and `categories`, iOS web-app meta tags. SW cache `motes-x-6`.
- New "Get the app" card (app.js `GET`): shows ~25 s after opening, only in a browser tab, never when installed (standalone) or inside in-app browsers; Android/Chrome = Install button using `beforeinstallprompt`; iPhone/iPad = Share → Add to Home Screen steps; dismissal remembered 14 days (`motesx.install`). Settings → "On your phone" also has an Install button / the steps.

## 2026-12-11 night: Drop tool (new life, wild ones, super motes)
- New dock tool 🐣 Drop (7th button; dock tightened under 420 px). Pick New life / Wild one / Super, tap ground. `W.youDrop(w,p,kind)` in world.js: new = 3 strangers (fresh n 2-4 brains, one tribe), wild = n 6-14 random brain + 2-4 random bodies, super = breed of the best living mind with n >= 20 (max 32), all 8 body traits, size 1.4, learn 2, double life, knows every idea that fits + fire/hut/farm, `g.star = 1` (saved, gold aura in draw.js, ⭐ chip). Star motes burn food at 0.35x or they starved in tests. Drops allowed up to MAXP + DROP_ROOM (12). Tests added in scripts/test.mjs. sw cache motes-x-7.

## 2026-12-11 late: round 1 of "more drama" (director, drag, weather, blessings)
- Director mode (menu → 🎬): app.js `DIR`, `dirScore/dirCut/dirTick/dirStart/dirStop`. Scores people by recent act, tool use, hurt/starving, star/fav, hunters near, new news items with an id; avoids repeats for 45 s; caption bar `#cap` replaces dock/card (`body.dir`). Touch pauses it 9 s.
- Hold (420 ms) a person in Look tool, then drag: `startDrag/dragTo/endDrag`, `W.youDrag` sets `m.held` so liveOne skips them; frame loop refreshes held. Fixed a bug I introduced mid-way where taps were swallowed (pointerdown else-branch).
- `W.youRain/youDrought` (w.wet/w.dry transient, not saved; bushes grow 3x or not at all within 0.35 for 0.8 day), Shake page buttons. Gift page: BLESS THEM (heal, long life) via `youGift` keys 'heal'/'life'. sw cache motes-x-8.
- NOT done yet (round 2): alpha prowler, rival camps, pairs/rivalries with names, hero moments, storm/comet/plague, favourites alerts, undo for drops, radial long-press menu (drag replaced it).

## 2026-12-12: round 2 of "more drama" (done), plus a bug hunt first
- Bug hunt on round 1: read all of app.js/world.js, wrote `scripts/fuzz.mjs [seed] [minutes]` (random powers + invariants: finite positions, byId = people, ceilings, save round trip). Clean on 6 seeds x 30 min. Only fix: `-webkit-touch-callout:none` so iPhone long-press does not pop a menu.
- Alpha prowler: `h.alpha` (cap 2.2, e 2, bold 1 so no fear of fire, grudge on whoever hit it, `kills`, speed +0.03 per kill). Appears when 3 more prowlers have been slain since the last one, or after 16 days with none (`spawnAlpha`, checked every 20 s world time, pop > 45); `youSendAlpha`. Lightning only takes 0.7 off it. Drawn 1.5x with red glow/eyes (draw.js, far view too). `slay()` handles every prowler death (hero check, alpha news).
- Rival camps: `rivalFight` (liveOne): hungry (e < 0.5), brain says hit, no prowler near, a person of another tribe within 0.03, and 4 berries or fewer within 0.09. Damages 0.07 x size (never below 0.25 hp: scuffle, not war), `m.foe`, `w.feuds[a|b]`, news at 3 brawls, again every 12, "peace" after 3 quiet days.
- Pairs (`m.pair`, set when two free people mate; first pair is a 'first' news), widowing (reward -0.6, news only for starred or when the dead one had 5+ kids, rate limited). Heroes (`hero()`): nursing someone under 0.35 hp, or killing a prowler next to someone under 0.5 hp, or the alpha; one per 20 s per person and one per half day worldwide; flash fx. Card chips: 💞 partner, ⚔️ rival, 🦸 hero, 🤒 fever.
- Powers (Shake page): alpha, storm (`youStorm`: rain + 9 s of bolts never within 0.05 of anyone), comet (`youComet`, `w.pending`, lands in 2.4 s, crater, hurt, `spark` for all within 0.3), plague (`youPlague`, `m.sick`/`m.immune`, `w.plague` stats; spreads 0.03 around, medicine breaks it, roofs halve it; ~1 in 20 die, ends with a news line).
- Starred people: `favWatch` every second logs kind 'fav' (hunted, hurt, starving, fever, very old, baby, partner, death, widowed); toasts pick 'fav' and 'drama' first and buzz. Director also cuts to them.
- Drop undo: `youDrop` returns `undo`, `youUndoDrop` removes the people, the firsts and the news it made; button in the Drop panel for 90 s.
- Saved: feuds, slain, alphaAt, alphaSlain, plague (new fields, old saves fine). Not saved: storm, pending comet. sw cache motes-x-9. Tests: new round 2 block in scripts/test.mjs (alpha, brawl, hero, storm, comet, plague, alert, undo).
- Not done / ideas: radial menu, comet crater drawn on the ground, alpha learning to avoid spears, natural plagues.

## 2026-12-12: round 3, they want to build, make and find
- brain.js: 9 new senses (job left/ahead/right, material in reach, work site in reach, curio left/ahead/right, restless), NIN 39, INSTINCT5 baseline. Save format v5; v1-v4 saves load (widen + version-gated nudge; INSTINCT5 added to older brains). Verified with a real v4 save made by the previous commit.
- world.js: `w.works` (garden, wall, totem, home, hearth; camps plan one at a time, wood from trees + stone from `w.rocks`), `w.finds` (6 kinds, auto-collected, can spark ideas), wear and mending, `youPlan`, `youScatter`. Gardens spawn fast-growing bushes; walls keep prowlers off and act as a roof; totems make ideas come easier; homes/hearths become real huts/fires.
- draw.js: rock, curio, work; stone in hands. app.js: drawing, chips (built / found), doing() text, Shake buttons (Start a project, Scatter strange things), How page section.
- Tests: test.mjs round-3 block, fuzz powers youPlan/youScatter. sw cache motes-x-10.
- Not tried on a real phone. Finds were rare in natural play (0-1 per 30 min) so find count/see range was raised just before shipping and NOT re-measured.
- 2026-12-12 later: "Show me" now drops pulsing rings and an arrow on the spot (9 s) and, for works/finds, goes to the place instead of following a person who has walked off. Finds measured at 31-51 collected per 15 sim-minutes. sw cache motes-x-11.
- 2026-12-12 later still: builds now need a reason (planWorks): wall only when prowlers are within 0.35 of camp (bigger if alpha), garden only when berries near camp < 14, home when roofs short, hearth when no fire, totem only for camps of 8+. News says why ("Prowlers keep coming near. X's camp is building a wall."). Walls are a big ring round the camp (wood 6, stone 2, repel radius 0.1), garden fence rings the berries. sw cache motes-x-12.
- 2026-12-12 night: (1) dark means sleep: `tired` pressure added to the sleep decision in liveOne (about 75-85% asleep at night, 0% by day; starving or hunted people still stay up). (2) Fences and totems are solid: `w.solids` (rebuildSolids), `stopAt` in `move()` slides people/prowlers along wall and garden rings, one gate each (`gateAt`), totem is a small disc. Posts are drawn one by one (`fencePosts`, `D.post`) so people sort between them. Walls/garden are true circles in world space (0.046 / 0.028). Fixed: wall/totem sites were blocked by other works, so youPlan could return null. sw cache motes-x-13.
- 2026-12-12 late: fences, gates and tiredness are now brain inputs (7 new senses: fence left/ahead/right, gate left/ahead/right, sleepy; NIN 46; INSTINCT6; save v6, older saves get INSTINCT6 via nudge). The hard-coded "tired" override in the sleep decision is gone: `sleepy` sense + sleepy->sleep instinct does it (about 93-97% asleep at night). Side effect: ideas spread a bit slower (they sleep through the night). `stopAt` remains as the physical wall. Tests: tool test zeroes sleepy/night->sleep for its three people. sw cache motes-x-14.

## 2026-12-13 · Desktop Motes X · local changes
- Project wood takes priority over personal huts and fires. New sites check land, fence posts, and spacing against plans, huts and fires. The inspector identifies stone outside active jobs.
- Sea harvest requires being in water with swimming or a raft. Sea plants cannot become farming seeds. Planting requires dry ground. Controlled local feeding, planting and delivery checks passed. Cache motes-x-15, same save format. Existing buildings stay in place.

## 2026-12-13 · Five-day QA and behavior pass, local x-16
- Homes and hearths retain camp identity for future requests. Workers can search for the other missing resource. Fire reduces cold costs, exposed motes can seek wood, and safe nearby shelter can influence their existing home inputs. Inspector describes these actions.
- Five days at 20 steps/sec on seeds 17 and 42, mid-run save reload, 130 people at finish in each. Seed 17 finished six standing works and had four hearths underway. Seed 42 finished two standing works. Controlled cold/fire, construction, feeding and save tests passed.
- Stationary camera throttles the WebGL terrain only. Headless Chrome software rendering, 1280x800 seed 17, 5.5s sample averaged 22.8 fps at HEAD vs 30.1 locally. Physical device performance unverified.

## 2026-12-13 · Village powers, local x-17
- Powers in top bar and Menu targets the same villages as Villages and words. Blessings grant skills to current residents regardless of brain size. Ordinary learning and genetics still govern later generations. Restoration clears fever and restores health and energy.
- A wind pump is a player-commissioned project for the largest camp in the village. Irrigation affects land berries within 0.16, stops during damage, and protects against drought. Run node scripts/village-powers.mjs. Seeds 17 and 42 passed. Chrome checks at 390 and 1280 pixels passed.

## 2026-12-13 · Local x-18 balance pass
- Limited crowded-world courtship bonus to under 4x and made crop improvements additive. Camps count usable food, builders free up excess supplies, sharing and medicine choose eligible neighbors. Sleeping no longer cancels drowning or fever damage. Background maintenance follows world time.
- Weather, pending impacts, feed drops, lanterns and resource timers persist. Fixed seasonal berry knowledge diagnostic. Regression checks in scripts/balance-test.mjs and scripts/village-powers.mjs plus node scripts/test.mjs 1 passed.
- Four five-day worlds (seeds 17/42, with and without advanced tech and pump, drought/reload/plague/rain) finished at 130/130 and 130/128. Hunger deaths 35/21 and 14/4 respectively. Seed 17 desktop Chrome software-rendered 29.8 fps over 5.5 seconds.

## 2026-12-16 · Review of the ChatGPT/Codex pass, UI tidy, driving (x-19)
Cap asked: check Codex's edits for big flaws, declutter/organise the UI, better controls, bring back driving a mote.
- Flaw found: Codex's `clearSite` spacing rule meant walls almost never got sited in lived-in camps (0-2 starts per 30 sim-min vs 5-9 before). Fixed: a wall only refuses other walls and water; other buildings keep off the post line. Now 6/6 `youPlan` wall requests get a site in the new test. Natural wall starts in the final 30-min sims were 4, 2, 1 (still below the pre-Codex 9, 7, 5).
- The rest of the Codex code held up; kept village powers and wind pumps.
- UI: top bar is pause / day+people / speed / menu. Dock is Look, Touch (Feed, Speak, Zap, Drop), Drive, Powers, Planet. Powers and "Shake things up" are one page. Menu is tiles. Person card is small with a ⋯ for the rest. Toasts are one line, big news only.
- Drive: `w.drive` (not saved), `driveStart/driveStop/driveAct`, `driveBody` + `driveChoices` in world.js; stick, buttons and keys in app.js. Brain still thinks while driven but does not act.
- Tests: drive + wall-siting blocks in scripts/test.mjs, drive/village in fuzz.mjs. Not tried on a real phone.

## 2026-12-16 · Real towns, short nights, solid everything (x-20)
Cap: what they build is lame and has no order (the "big brown circle" was the garden plot); wants communities that grow together and slowly become towns and cities; nights far too long; "make sure collision is turned on for the people and the things".
- New `town.js`: towns with fixed building lots, tiers Camp/Village/Town/City (needs buildings, people AND age 4/14/35 days), farms in rows, halls, store, well, market, towers, ring wall with 4 gates, monument. Crowded places send settlers. Old saves are converted on load (`migrate`, save stays v6 plus `towns`).
- Night is about 1/5 of a day (`lightAt` in world.js, same formula in the planet shader).
- Solid: houses and buildings are boxes, trees/rocks/fires/standing stones discs, people keep 0.013 apart (`w.blocks`, `pushOut`, `stopAt`).
- Pacing seen in 70-80 sim-minute runs (seeds 1, 2): villages by about min 20, first towns about min 50, ten settlements later, population about 160. No city within 80 minutes (needs day 55+).
- Nothing is built over water (`plotFits` checks the whole footprint; spare lots for coastal towns; walls, streets, square stop at the shore; standing stones need dry ground). Testing tip: to view a made-up world in the preview use `__x.newWorld(w)`, or the map under it is the old one.
- Mote lifespans unchanged. If Cap meant slower people/genes too, lengthen lives.
- Not tried on a real phone.

- x-20 NOT SHIPPED yet (live is x-19; all work uncommitted). Stopped at a usage limit. Left: 6 fails in scripts/test.mjs (brawl with berries 1; plague "spreads, then passes" + its news line, new this run, check if crowding in towns causes it; youPlan block 3 fails, likely because a tent is already being built so `already` is true and needs no stone) and an assert in scripts/village-powers.mjs (passed alone once, so check it is not world-to-world chance). Then commit, push, check live, tell PM chat.

## 2026-12-16 later · War (in x-20)
Cap: two cities that both reach the biggest size while semi-close should go to war. `planWar` in town.js (cities within 1.1, dry path, 4-12 fighters each), `warStep` in world.js (march through gates, fight between them), ends at 40% losses or 3 days; loser drops to Town, loses walls/towers/statue/3 houses; 20 days of peace. Also: fever now caps 2 catches per sick person and stops spreading after 1.6 days (crowded towns had made it run 4x longer); standing stones rise one at a time, outside towns.
- Watched 2 worlds x 180 min (watch.mjs/busy.mjs idea: sample everyone each second): nothing stuck, no circling beyond about 1%, nobody trapped, hunger deaths flat after min 50, pop 160 over 10 towns, cities about min 150, first wars about min 180. Fixed on the way: a comment had swallowed the builder credit line in `deposit` (builders were not rewarded/counted), fever ran 4x too long in crowds, stones went up in town. Buildings now cost more and rest less (a job is on 15-25% of the time, was 5%), plus street lamps as small ongoing jobs.

## x-21 PLAN (Cap's message 2026-12-16, to start 11:00 PM that night; Cap was out of usage)
Cap's words, kept verbatim in spirit. Do all of it in one release (x-21), test, watch it, then ship + tell the PM chat in one line.
1. **Boats / seafaring**: people can't pick things up while in water, so sea harvesting is useless. Add little boats (draw them, people board at shore, can gather from a boat, boats stay on water, land people walk). Keep it cheap and working.
2. **Task commitment**: lots of walking in circles. People must stay at their task (gathering, building, fighting, etc.) until it is done; no dithering/re-picking goals mid-task. Re-measure circling with scratchpad `watch.mjs` after.
3. **Territory as a big deal**: each town claims land (a radius that grows with tier); other towns/people/new camps inside a claim clash. By the time towns/cities are big there must definitely be fighting. War (planWar in town.js) should trigger from territory pressure, not only two tier-3 towns; fights should actually be seen (Cap has not seen any yet).
4. **More towns and more people**: raise MAXP and MAX_TOWNS so more towns appear and there is more fighting. Must stay smooth (Cap says it runs really well now). Measure ms/step before and after (now about 2.0-2.6 ms/step at pop ~150); keep it under roughly the same frame budget; do it reliably (fuzz + test.mjs + watch.mjs, no stutter).
5. **Tear down and rebuild the controls**: Look / Touch / Drive / Powers. Keep Director mode but it is buggy and "doesn't focus right": fix focus. Powers are confusing: rebuild and refine. **Bring back picking motes up** (he can no longer pick them up, he misses it). Don't change the rest much: "I do see a lot of awesome things though so don't change much."
Notes: Cap is on his phone, short plain replies, result first. Don't edit other apps. No side agents.

## x-21 (built overnight 2026-12-16, from the x-21 PLAN above)
- **Stay on task** (world.js `taskStep`/`finish`): the network still chooses, but at food (hungry, a bush within reach, not a colour it dislikes) they hold still and eat until about 0.85; at a build site with materials they hold and hand them over; at a wood pile / rock for a job they hold and pick it up; with somewhere to be (nearest food when hungry, or the job's source / site) they walk straight there. Never walks into water (`wetAhead`), danger hands control back to the brain, a hold times out after 7 s. Anyone who stays within 0.03 of one spot for 9 s awake is sent off in a straight line for 6-10 s (`m.wander`). Circling measured at 0.0% (was up to 1.6%), stuck about 0.0-0.1%.
- **Boats**: new work `dock` (coastal towns, tier>=1, n>=8, up to 1/2/3 by tier, needs a beach with deep water 0.03 off it and sea berries within 0.5; sites cached per town in `dockSites`). Finishing a dock makes a boat object in `w.boats` ({town, tribe, land, sea, state: moored/boarding/out/fish/back, crew, haul, trips}). `boatStep` in world.js: two nearby adults walk to the landing (through the gate), board (`m.onBoat`, at the oars, skip their own brain), `sail()` steers round headlands over water, bites go to the crew first then the haul, the haul goes to `town.food` at home; guarded against getting stuck (8 s stuck -> back, 260 s -> teleport to mooring). Save: boats saved moored, crews put ashore at the landing. draw.js `dock`/`boat`; people on a boat drawn sitting.
- **Territory + war** (town.js): `CLAIM = [0.12,0.22,0.34,0.5]` per tier; claims drawn as the coloured rings from space; new towns founded outside `max(0.3, claim*0.8)` of any town. Two towns (tier>=2, >=10 people) whose claims overlap for 1 day (cities: 1.5 days) and are joined by land fight: `w.war.kind` 'clash' (up to 8 per side, ends at 30% lost or 1.3 days, nobody sacked, loser gives 6 food) or 'war' (two tier-3 cities >=14 people, up to 14 per side, sack the loser as before). Per-pair truce 5/14 days (`w.truce`), global rest 1.2 days. `w.rub` tracks when claims first touched. MAX_TOWNS 14, MAXP 210 (+30 for small tribes), a tribe may reach 64, bands leave at 24 (34 for cities). AGE for tiers [4,10,24] days, city needs 20 people.
- **Speed**: `around()` uses squared distance; in a crowded world (pop>150 every 2nd, >210 every 3rd tick) people look around less often (`m.cs` cached senses), the network still thinks every step. Measured about 4 ms/step at pop 240 (was 2.5 at 146, same per person). Autosave runs in an idle callback.
- **Controls rebuilt** (app.js/index.html): dock is Look / ✋ Grab / 🎮 Drive / ✨ Powers / 🌍 Planet. Grab picks a person up the instant you touch them and puts them down where you let go (hold-to-drag in Look still works, now 300 ms). Powers is a bottom sheet (`#sheet`) with tabs Help (feed, speak, new life, grab), World (rain, drought, grove, strange finds, turn the land), Villages (village select + restore, project, pump, farming, medicine, seafaring, teach it all) and Trouble (prowlers, alpha, storm, lightning, comet, plague); World/Trouble act at a gold cross (`#reticle`) at the centre of the view. Director: the camera was off-centre because the hidden card still counted as a panel (fixed: card hidden in director mode); also cuts to wars (stands back on the field), ⏭ Next button, boats and fighters score higher.
- Tests: new blocks for clash vs war, small places never fight, hold-and-eat, docks/boats/saves. Ceilings use MAXP. Old `PEACE`/`WAR_NEAR` removed from use.
- Final checks (x-21): full `scripts/test.mjs` ALL PASS (106), village-powers, balance-test, fuzz seeds 12 and 13 pass. Watches (seeds 1-3, up to 180 min): stuck 0.0-0.2%, circling 0.0-0.1%, trapped <=0.2%. First cities around min 96-98, first real wars min 119-127 (a few border clashes from ~min 62-116). Fights were over in 35 s, so fighter damage cut (0.011-0.026 per hit) and loss limits raised (war 50%, clash 35%): now ~1-2 min. Drownings: wading people are steered back out (`rescue`), no sleeping in water, crews only recruited when a dry path to the landing exists; 70-min check = 0 real drownings.
- Known: early hunger die-off right after the population jump (20-50 in the first 20 min, then flat). Cities need ~90 min at 1x (use the speed button). Not tried on a real phone.

## x-21b (2026-12-17)
- Glitch: tapping "Call others" while driving made nearby sleepers pop awake for a second and then drop back to sleep. Anyone woken by a call / your voice now gets `m.rouse = w.t + 4` and stays awake those 4 s (`liveOne` sleep check). SW cache `motes-x-21b`.

## x-22 (2026-12-17): fast-forward, wildlife, townsfolk, harder fights
- **Fast-forward**: at 8x the app steps 0.1 s instead of 0.05 s and gives stepping 12 ms of a frame (9 ms below 8x). `step()` sets `w.fast = dt > 0.06`; fast steps look around one tick less often (`lite + 1`). Anything hunting is always watched every tick (`danger` in `liveOne`), otherwise prowler deaths quadrupled at 0.1 s. Same 120-min world at 0.05 vs 0.1: first city at min 96 in both, pop/hunger/stuck similar; 0.1 is 2.4x cheaper per world minute (wall 593 s vs 249 s while the machine was busy). Browser pane (throttled to ~24 fps) measured 8x = 7.3x world speed at pop 240.
- **Wildlife** (draw.js `makeWildlife`, `critter`): 130 herds (deer, sheep, bison; graze, antlers), 80 flocks (gulls/crows, roost at night), 140 fish shoals (ripples). Homes picked from the seed once; positions are loops worked out from the clock, so nothing is simulated or saved. Herds avoid towns (`blocked`) and keep to land; fish to deep water. ~1.5 ms extra draw at the widest "near" zoom.
- **Townsfolk** (draw.js `townsfolk`, `folkAt`; app.js `townFolk`): children (in the town colour), dogs and hens, up to 22 per town, anchored at free spots found with `stopAt` (not inside buildings/walls), recomputed when the town's buildings change, hidden at night. Not people: no picking up, no brains.
- **Fights**: the war cost was too low to matter once medics healed soldiers (+0.35 a heal) and hp regenerated: clashes ended on the clock with 0 dead. Now soldiers in an active war are not tended by medics (`patient` skipped) and do not regenerate; blow damage 0.015-0.035. Result: clash ~3-5 dead of 16, war ~10-14 of 28, each ~1 min. Seeds 4/5 (150 min): first border clashes min ~60, cities min 96, first real wars min 122-125, war deaths ~90-100 by min 150.
- Tests added: long (0.1 s) steps keep the world sane, wildlife on land/sea/same seed/out of towns. Full suite, village-powers, balance, fuzz all pass. SW cache `motes-x-22`.

## x-23 (2026-12-17): controls stress test
- New `scripts/ui-fuzz.js` (localhost only; needs `window.__x.state()`): random taps, drags, long presses, pinches, wheel, keys, back, joystick and every visible button, checking after each tap that the screen and the app agree (dock lit, one big panel at a time, drive/director/sheet/page/mind visible only when their state is on, pause/speed labels, no drag without a finger, tap targets >= 30 px) and that no error is thrown. Run: `const { fuzz } = await import('/scripts/ui-fuzz.js'); await fuzz(220, seed)` (javascript_tool times out at 45 s, so start it in the background and poll `window.__fzAll`). ~1900 random taps at desktop and phone (375x812) size: clean after the fixes below.
- Fixed: Menu/pill while the Powers sheet was open left both open (openPage now closes the sheet); opening a sheet or page while driving left drive state on (they stop the drive first); Grab at a far zoom did nothing (it now zooms in with a hint); card "Move" gave only a 9 s toast and no way to cancel (new always-visible carrying bar with Cancel, `#carry`); Escape only worked while driving (now steps back one layer: mind, page, sheet, carrying, director, tool, selection).
- Checked by hand: Grab drag and drop, all 4 Feed/Speak/New life/Grab tiles, every World, Villages and Trouble power does its thing, Drive (stick, tap-to-walk, keys, actions, Done), Director (Next, stop, takes over for 9 s when you touch), all card buttons, pause, 1x/3x/8x (1 / 2.8 / 6.8 world seconds per second), Planet toggle, pill.
- Known/left alone: village list in Powers is by language group (can be 100 people over several towns) and resets to the nearest group each time the sheet opens; Planet never lights up (it zooms, then returns to Look).

## x-24 (2026-12-18): massive cities
- town.js: a City now has far districts: 125 house lots (was 24) out to 11 lots from the fire (the old wall is the inner core), 14 field lots, more wells and market lots, lamps along the roads. Caps: HOMES[3]=80, FARMS[3]=10, lamps grow with size, extra wells at 40/70 people, a second market at 55. Big cities build 2 houses at once, up to 3 projects, and rest 40% as long between builds.
- world.js: settlers leave at 30 (village), 60 (town), 110 (city) people (was 24/24/34). A tribe can grow to 130 while the world is under MAXP+30 (was stuck at 30 once the world passed 210).
- Sims (watch2.mjs, dt 0.1, seeds 1 and 3, 180 min): cities of 70-103 people by day ~50, still 14 towns max, pop 240.
- Tests: village-powers pass, fuzz seeds 12/5/7 pass. NOTE: node 24 on this PC crashes at random with V8 fatal errors on long runs ("unreachable code", "Check failed ... index < size()"), old code too (seed 7 fuzz on x-23b crashed). Not caused by this change. The full `scripts/test.mjs` could not be completed because of it; rerun it when node behaves (or try another node version).
- Next, asked for by Cap: smarter brains (hard instincts, bigger starting brains ~8-12 neurons, curiosity, no walking in circles) and spicier text.

## x-25 (2026-12-18): smarter brains
- brain.js: new `HARD` reflex table (HARDW) added under the network in `think()` and in `why()`. Fixed, never learned, never bred: flee prowlers, eat what is in reach, berries/"food" calls, avoid water and fences, use gates, sleep when sleepy/night, home pull, job/material/work-site reflexes, look at curios, restless walk, follow friends, come when pulled. The network still adds on top and can push past it.
- Newborns start with 8-12 neurons (`NSTART`, was 2-4); hidden weights start quieter (x sqrt(4/n)); shrinking floor NSTART-2; first of a band gets 12. `w.maxN` starts at 13 so "biggest brain yet" news still means something. Old saves: anyone under 8 neurons is lifted to 8 on load (new neurons arrive at half strength).
- world.js: anti-circling. m.spin accumulates steering; after >6.5 rad of turning it locks the network's steering to 10% until it falls under 3. Several news lines now have 2-3 wordings (`pickOf`): deaths, widowing, new towns, generations, first pair, feuds, plague.
- Sims (dt 0.1, seeds 1 and 3, 90 min) old vs new: hunger deaths 144 -> 62 and 77 -> 7, prowler deaths 28 -> 13 and 51 -> 6, cities 100+ people, nobody stuck or circling.
- Tests: fuzz seeds 5,7,9,11,13,15,17,19 pass; village-powers and balance-test pass. Node 24 on this PC still crashes at random on long runs (about 1 in 8 fuzz runs, old code too), so the full `scripts/test.mjs` could not be completed. Rerun it when possible.

## x-26 (2026-12-18): more ideas, paced
- world.js: 5 new ideas (12 in all): trap (need 8: prowlers near a trapper wear down and die), shield (12: war and prowler damage x0.6/0.7), plow (13: town fields give x1.6 food, in town.js), school (15: copying spreads x2.2 and teacher-friend teaching x3), writing (19: ideas somebody already has come back x4 faster). Sizes are still dealt out per world in random order (w.need).
- Pacing: `rankOf(w, key)` is the idea's rung in the world's own ladder; rung r cannot be thought of before day 2 + 9r (`IDEA_DAYS`), except by your comet/brain gifts (m.spark). Discovery rate is 0.3x of before. Curio finds now set `m.glimmer` (x10 eagerness, no gate bypass) instead of `m.spark`; before, every mote had n>=5, so 40% of them bypassed the pacing.
- Sims (150 min, seeds 1 and 3): ideas arrive spread from day 2 to day ~113, brains hit 32 around day 100+. Fuzz 5/9/13 and village-powers pass.
- Still open: the full scripts/test.mjs cannot finish on this PC (random node 24 V8 crashes). Brains reach the 32-neuron ceiling by about day 70-120; if "running out" is felt again, add more ideas or raise NHMAX.

## x-27 (2026-12-18): menus and branding
- Cap asked for every menu to be up to date and branded "Mind Cappy" (his own name for it; written as his app). Menu page has a "Motes X · made by Mind Cappy" line; About page rewritten (what it is made with, the world, what they sense, do and can become, what you can do); How it works gained "Born knowing" (instincts), 8-12 starting neurons, the 12 ideas, city sprawl. Manifest description, README and a meta author tag carry the name. The About page does not mention the play counter (keep it that way); the Settings checkbox for it is unchanged.

## x-28 (2026-12-18): the world only moves while you watch
- Cap: the "Bringing your world up to now" bar took too long and he wants growth to pay off only when watched. `catchUp()` removed from app.js (boot and visibilitychange). Opening the app is instant; time stops when the page is hidden or closed (rAF already skips hidden frames; `acc` is reset on return). Settings, How it works and About say so. `catching` stays as a harmless always-null variable.

## x-29 (2026-12-19): install button for browser players
- app.js `GET` (the install card code) now exposes `ready()`, `app()`, `how()`. The first screen has an "📲 Install app" button under "Come down": one tap runs the browser's own install prompt when the browser offers it (Chrome, Edge, Samsung, Android), otherwise it opens short steps for that browser (iPhone/Safari, Firefox on a computer cannot install, Safari on Mac = Add to Dock, other Android/desktop = menu steps). Menu has an "Install app" tile (hidden inside the installed app) that installs in one tap when it can, else opens the Install page. The floating install card now appears after about 10 s instead of 25 s. Intro title no longer wraps on a phone.
