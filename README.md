# Motes 2.2.0

A living ant hill that fits in your pocket, seen from the side. Alien underground creatures dig, climb, eat, court, carry their eggs, line their nests, pick fights and change over the generations, with weather on the meadow above and real water running down the shafts. You are the weather, the gardener and the very large hand.

Runs in any browser, installs to a phone home screen as an app, works offline, and on a computer too. Plain JavaScript: no build step, no libraries, no accounts. It sends one anonymous open count per device per day (the end of `ui.js`, nothing personal, never on localhost), and hills stay on the device.

**Play:** https://capsail.github.io/motes/

## What is in the hill

### Life and evolution
- Every creature has an **evolving brain**, a small recurrent neural net (NEAT style) that grows and rewires itself, and a **body grown from genes**.
- **It takes two.** Mating is the only way the dish reproduces. Different tribes that live alike can cross, and the child takes the best of both.
- **Eggs have logistics.** Nest keepers carry them home, hunters carry them on their backs until they hatch, parasites ride theirs on a host, and anything left out spoils or gets eaten.
- **Food grows in meadows.** A full patch sends seed elsewhere, uneaten plants wither back into the soil, and poor ground grows less (`GROW` in `sim.js`; `scripts/food-spread.mjs` checks it).
- Tribes split off, get their own title and die out. If hunters, parasites or egg thieves run thin, newcomers eventually wander in (off in challenges, or with random events off).

### Society
- **Titles:** tribes are named like neighbors ("the Retired Vegan Hippies tribe"; `names.js`). Ways of life: Group Chat (hive mind), Book Club (herd), Black Friday Crowd (horde), Bowling League (pack hunters), Lurker, Introvert, Freeloader (parasite), Porch Pirate (egg thief).
- **Grooming:** Group Chats and Book Clubs pick parasites off their own tribe, family and friends; a Bowling League only off its team.
- **Scraps and thieves:** parasites and egg thieves live mostly on scraps; thieves raid only when hungry (`PEST` in `eco.js`).
- **No guaranteed winner:** a house that outgrows the rest draws the pests first and can catch crowd fever (`KING` in `eco.js`).
- **Hunting is a package.** The hunter's body (cheaper upkeep, rare breeding, thicker hide, carried eggs) comes in only from "mostly meat" up, together with the hunter's limits (`HUNT` in `eco.js`), so creatures that eat a bit of everything stay town folk.
- **Family never hurts family.** Peaceful neighbours drift together and feed each other; anything frightening gets room.
- **Towns** pack their nests tight, grow with their residents (four sizes, six where houses have moved in together), and wall themselves in. Unguarded nests get wrecked by hungry strangers; hungry egg thieves chew through walls.

### Houses
- Sociable creatures that keep a town become a **house**. A house takes in homeless friends (strangers too, in warm dishes), and well fed housemates put food on the table for hungry ones.
- Towns that crowd each other come to a head: the two houses **move in together** (one bigger, mixed town, two names on the door) or **go to war**. A war ends in a truce, a surrender, or the losers packing up to settle elsewhere.
- Big or restless houses **split**: part of the family walks off and founds a colony.
- Every dish rolls its own **customs** (`customs.js`): how warm neighbours are, how restless, and what the local stomach favors. Some dishes grow a few big mixed towns, others scatter small colonies. Both customs about houses have sliders under Menu, Dish and saving.
- Houses sit out the two challenges and Two Kingdoms.

### Big towns and cities
- A town with about two dozen residents hands out **jobs** by tribe: Public Works, Garden Club, Neighborhood Watch, Grocery Run and Daycare. Workers wear a colored sash and the work costs them energy (`city.js`).
- Tribes **worry** when their job goes badly; boiled over, they swap jobs or walk out and found a house.
- A colony can grow into a **city** when it has enough well-fed residents and strong social bonds. The ambition slider under Menu, Dish and saving changes how long conditions must hold before the nest expands.

### Worlds
Rich Garden (World Tree), Barrens and Oases (dust devil), Stone Maze (turning gates and a vault), Two Kingdoms (castles, mountains, monarchs), Hunting Grounds (tall grass), Parasite Bloom (mire and salt springs), The Big City (a grown world with a metropolis standing, `scripts/grow-city.mjs`), two evolved worlds and Day 1. What a world comes with cannot be erased. Seven dish shapes.

Challenges: **The Long Winter** (60 alive after day 6) and **Guard the Keepers** (60 of the line alive until day 5 against three hunter waves).

## What you can do
- **Faces and bodies:** twelve body plans in family colors, dressed by diet so you can tell who is who: cute leaf eaters, shrewd omnivores, barbed and fanged hunters. Arms reach where their owner is headed (`bodies.js`, `faces.js`; drawing only).
- **Director mode:** the camera finds the drama, rings and names who it means, follows each story to its ending and slows time for the big moments.
- **Build, climate and powers:** food, forever walls, farms, nests, granaries, heat, cold, poison, three smells, plague, smite, meteor, new life and weather.
- **View layers:** switch each smell, heat, poison, soil, borders, icons and ripples on or off. Smells are a faint haze unless Strong smells is on or a smell brush is in hand.
- **Workshop:** build a creature with a live portrait (way of life, temperament, egg habit, body plan, crest, colours, arms, parts, super powers) and drop in up to twelve. Yours arrive immortal.
- **Immortals:** star a creature, read its journal, steer it, and ram your way through creature-built walls.
- Dishes save on the device, jump to now when you return with a report of what you missed, and export to another device.

## Install it as an app
Open https://capsail.github.io/motes/ and add it to your home screen. The app also has these steps built in (Menu, Put it on your phone).
- **Android (Chrome):** ⋮ menu, Install app (or Add to Home screen), Install.
- **Samsung Galaxy (Samsung Internet):** ≡ menu, Add page to, Home screen, Add.
- **iPhone / iPad (Safari):** Share button, Add to Home Screen, Add. The home-screen app keeps saves separate from the Safari tab; use Menu, Dish and saving, Copy dish code to move a dish.
- **Firefox Android:** ⋮ menu, Install.
- **Computer (Chrome / Edge):** install icon at the right end of the address bar.

## Run it yourself
```powershell
node serve.mjs 5200      # then open http://127.0.0.1:5200
```

| File | What it holds |
|---|---|
| `sim.js` | the engine |
| `eco.js` | food chain roles, eggs, parasites, packs, homes, smells, soil |
| `hooks.js` | the plug board: how a rule system joins the engine |
| `houses.js` | houses: taking in, merging, war, splits, colonies (numbers in `HOUSE`) |
| `houses-ui.js` | everything about houses and cities that you can see |
| `city.js` | big towns: city dreams, jobs, worry, walkouts (numbers in `CITY`) |
| `customs.js` | what makes each dish its own |
| `presets.js` | preset worlds and challenges |
| `features.js` | the things only one world has, monarchs, newcomers |
| `director.js` | director mode: camera, flights, pacing (numbers in `SHOT`) |
| `director-scenes.js` | what the director can film, and how each story is followed |
| `director-lines.js` | everything the director says |
| `director-draw.js` | the rings, name tags, arrows and endings it draws on the dish |
| `bodies.js` | what each body plan looks like: outline, colors, patterns and far-off silhouette |
| `faces.js` | heads by diet: eyes, feelers and family jaws |
| `workshop.js` | Mote Workshop |
| `journal.js` | immortal journals |
| `names.js` | tribe titles and how they read in a sentence |
| `founders.js`, `starter/` | evolved founding brains and the grown worlds |
| `ui.js`, `index.html` | drawing, controls and menus |
| `guide.js` | How it works, About and credits, install steps |
| `sw.js`, `manifest.webmanifest` | offline app |

### Adding something new
A rule system lives in its own file and never edits the engine:

1. Write `thing.js`. Import `plug` from `hooks.js` and export `plug({ step, steer, save, load, ... })` with only the hooks you need; every hook is described at the top of `hooks.js`.
2. Import it in `sim.js` and hand it the engine functions it needs at the bottom, next to `housesInit(ECO_API)`.
3. Put what it shows (menu page, drawing, creature panel line) in `thing-ui.js` and call that from `ui.js`.
4. Add both files to `FILES` in `sw.js` and bump `V`, add a section to `guide.js` and bump `VERSION`.

Anything that should differ between dishes belongs in `customs.js`. Balance is judged across many seeds: dishes should come out different from each other and each stay lively, so check the spread as well as the average.

Tests are headless scripts in `scripts/`: `eco-test`, `challenge-test`, `solid-test`, `steer-test`, `immortal-test`, `journal-test`, `spawn-test`, `wall-test`, `events-test`, `food-test`, `ext-test` (survival). To restart every device's dish after a big change, bump `WORLD_VER` in `ui.js`.

## Credits
Built by Cappy for his family. The growing brains are inspired by NEAT, by Kenneth Stanley and Risto Miikkulainen.

Development history: `HANDOFF.md`.

## Water

Pour it with the Build tool, or start **The Lagoon** from Worlds. Turquoise algae grows only in water, and the Food brush places it there. Deep water takes more energy to breathe in than the shallows. Gills are inherited and can evolve, while tails and body shape determine swimming ability. The Lagoon starts with three schools of swimmers with gills. You can also design a gilled mote in Workshop under Looks.

## Settlements

Nests expand when they have enough residents, food and social cohesion to sustain growth. Nearby nests and the rim limit expansion. A nest can stay small, grow into a sprawling metropolis, or lose ground as residents leave and food runs low. The Big City starts with an established settlement so you can watch those pressures play out.
