# Motes 3

A living dish that fits in your pocket. Tiny creatures eat, court, carry their eggs, build towns, pick fights and change over the generations. You are the weather, the gardener and the very large hand.

Runs in any browser, installs to a phone home screen as an app, works offline, and on a computer too. Plain JavaScript: no build step, no libraries, no accounts, no tracking.

**Play:** https://capsail.github.io/motes/

## What is in the dish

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
- **Towns** pack their nests tight, grow with their residents (four sizes), and wall themselves in. Unguarded nests get wrecked by hungry strangers; hungry egg thieves chew through walls.

### Worlds
Rich Garden (World Tree), Barrens and Oases (dust devil), Stone Maze (turning gates and a vault), Two Kingdoms (castles, mountains, monarchs), Hunting Grounds (tall grass), Parasite Bloom (mire and salt springs), two evolved worlds and Day 1. What a world comes with cannot be erased. Seven dish shapes.

Challenges: **The Long Winter** (60 alive after day 6) and **Guard the Keepers** (40 of the line alive until day 5 against three hunter waves).

## What you can do
- **Director mode:** the camera finds the drama, narrates it and slows time for the big moments.
- **Build, climate and powers:** food, forever walls, farms, nests, granaries, heat, cold, poison, three smells, plague, smite, meteor, new life and weather.
- **View layers:** switch each smell, heat, poison, soil, borders, icons and ripples on or off.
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
| `presets.js` | preset worlds and challenges |
| `features.js` | the things only one world has, monarchs, newcomers |
| `director.js` | director mode |
| `workshop.js` | Mote Workshop |
| `journal.js` | immortal journals |
| `names.js` | tribe titles and how they read in a sentence |
| `founders.js`, `starter/` | evolved founding brains and the two evolved worlds |
| `ui.js`, `index.html` | drawing, controls and menus |
| `guide.js` | How it works, About and credits, install steps |
| `sw.js`, `manifest.webmanifest` | offline app |

Tests are headless scripts in `scripts/`: `eco-test`, `challenge-test`, `solid-test`, `steer-test`, `immortal-test`, `journal-test`, `spawn-test`, `wall-test`, `events-test`, `food-test`, `ext-test` (survival). To restart every device's dish after a big change, bump `WORLD_VER` in `ui.js`.

## Credits
Built by Cappy for his family. The growing brains are inspired by NEAT, by Kenneth Stanley and Risto Miikkulainen.

Development history: `HANDOFF.md`.
