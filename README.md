# Motes v2

A petri dish of tiny evolving digital creatures. They eat, lay eggs, raise families, form packs, wall in their homes, hunt, steal, fall sick and change shape over generations. You are the weather, the gardener and the meddling giant hand.

Runs in any browser, installs to a phone home screen as an app, works offline, and on a computer too. Plain JavaScript: no build step, no libraries, no accounts, no tracking.

**Play:** https://capsail.github.io/motes/

## What is in the dish

### Life and evolution
- Every creature has an **evolving brain**: a small recurrent neural net (NEAT-style) that adds, removes and rewires its own neurons and links. 69 senses in, 13 actions out, up to 48 hidden neurons and 420 connections.
- Every creature has a **body grown from genes**: shape, size, speed, senses, diet, armor, sunlight eating, energy store, temperature comfort, resistances, lifespan, and mutation rates that evolve too.
- Species split off, name themselves and go extinct. Creatures have names and children carry a family name.
- Nothing rescues a dying dish.

### The food chain
Sun-drinkers, grazers, omnivores, hunters and apex hunters. Eating down the chain pays well; eating equals or betters pays poorly.
- **Parasites** latch onto bigger bodies and drink their energy. Mostly only the host can bite them off.
- **Egg thieves** raid nurseries.
- **Eggs:** breeding lays an egg that hatches after a few seconds unless something eats it. Parents guard it.

### Society
- **Families, friends and grudges**, pods that share energy, rivalries and dynasties.
- **Packs** travel together, share a hunt and defend each other.
- **Home nests and walls:** a well-fed pack founds a nest and rings it with stone, leaving two ways in. Stone and lived-in nests last a long time. Only a hungry stranger will tear at them, and it takes many tries.
- **Builders** make walls, farms, nests and granaries.

### The world
- **Smells with meaning:** red is blood and alarm, green is a food trail, blue is home territory.
- **Soil:** each dish has rich and poor ground that decides plant growth, food value and recovery.
- Day and night, temperature, poison, plague that mutates, blooms, droughts, ice ages and meteors.

### Looks
Six evolving body plans (ringed worm, smooth slug, plated crawler, see-through microbe, bristle worm, flatworm) plus three that come with a way of life (parasite drinking sack, long-snouted egg thief, shelled builder). Grabby arms with claws, spears, clubs, pincers, scoops or rakes; stingers, camouflage and a speed boost. Everything is drawn live in code.

## What you can do
- **Build and feed:** food, walls, farms, nests, granaries, eraser, with undo.
- **Climate:** heat, cold, poison and the three smells.
- **Powers:** plague, smite, meteor, new life (about one time in seven it brings three absolute killers), and one-tap weather.
- **Worlds:** Rich Garden, Barrens and Oases, Stone Maze, Two Kingdoms, Hunting Grounds, Parasite Bloom, evolved worlds A and B, and Day 1.
- **Challenges:** A, The Long Winter (60 alive after day 6). B, Guard the Keepers (keep 12 of the family alive until day 5 against three hunter waves).
- **Mote Workshop:** design a breed with sliders, optionally past the normal limits, save it and drop it in. Your creations arrive immortal (their children do not).
- **Favourites:** a starred creature is immortal, keeps a detailed life journal, and can be steered with a thumb stick, bite button and build and smell tools.
- **Read the dish:** brain panel in plain words, family tree, species list, diary, stats and records.
- Dishes save on the device, keep living at a slow pace while you are away, and can be exported to another device.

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
| `presets.js` | preset worlds and challenges |
| `workshop.js` | Mote Workshop |
| `journal.js` | immortal journals |
| `founders.js`, `starter/` | evolved founding brains and the two evolved worlds |
| `ui.js`, `index.html` | drawing, controls and menus |
| `guide.js` | How it works, About and credits, install steps |
| `sw.js`, `manifest.webmanifest` | offline app |

Tests are headless scripts in `scripts/`: `eco-test`, `challenge-test`, `solid-test`, `steer-test`, `immortal-test`, `journal-test`, `spawn-test`, `wall-test`, `events-test`, `food-test`, `ext-test` (survival). To restart every device's dish after a big change, bump `WORLD_VER` in `ui.js`.

## Credits
Created and directed by Cap. Engineering, art and writing built together with Claude, by Anthropic. Playing and feedback: Cap and family. The growing brains are inspired by NEAT, by Kenneth Stanley and Risto Miikkulainen.

Development history: `HANDOFF.md`.
