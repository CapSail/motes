# Motes X

By Mind Cappy.

A tiny planet of little people, each with its own neural network. Zoom from space down to a single face, open its mind and watch it think. Nothing they do is scripted.

Runs in any browser, installs to a phone home screen as an app and works offline. Plain JavaScript: no build step, no libraries, no accounts. Worlds stay on your device. If you switch it on in Settings, it sends one anonymous open count per device per day (the end of `app.js`, nothing personal).

**Play:** https://capsail.github.io/motes/

## What happens in a world

- **Minds.** Every person has a small recurrent neural net that takes in what they see, hear and feel, and decides what to do.
- **Learning while alive.** What turns out well gets stronger, what hurts gets weaker. Pet or scold them and you steer it yourself.
- **Learning from each other.** One berry colour is poisonous and nobody is born knowing which.
- **Towns.** People haul wood and stone to build a fire and huts on tidy lots along streets. A camp that keeps at it becomes a village, a town and at last a city, with fields, a hall, a storehouse, a well, a market, towers, walls and statues. It takes a long time: days for a village, weeks of their time for a town, far longer for a city. Crowded places send families out to settle new land. Tap a building to see what it is for. Buildings, walls, trees and rocks are solid, and people bump instead of walking through each other.
- **Words.** Eight sounds with no meanings. Each village settles on its own, and you can teach yours.
- **Evolution.** Children get a mix of both parents' brains and bodies, with mistakes. Brains can gain neurons (now and then a genius), and eight new body parts can turn up: webbed feet, night eyes, big eyes, wings, fur, leaf skin, spines, a glow. Each helps and costs something. People who share them become a named kind.
- **Watching it happen.** The Evolve page charts brains and bodies over time. Every person has a family tree. Open a mind and play tricks on its senses. Give someone a gift and see whether it spreads.
- **Memory.** A bigger brain holds on to the places where a meal was good, and for longer. Tap someone to see them.
- **Inventions.** Fire, homes and planting are worked out by somebody and copied by whoever watches. Spears, baskets, rafts, medicine, drums, sky lanterns and standing stones only fit in a big enough head, and every world deals out the head sizes in its own order. If the last one who knows dies, it is forgotten.
- **Using them is up to the brain.** A new output, "use a tool", is decided by each person's own network. Some reach for the spear at exactly the right moment, some wave it at nothing and tire themselves out. Children are born with their parents' guesses. The Mind sheet shows what makes each one reach, and the handy ones get a badge.
- **Shelter and families.** A roof keeps off the cold and the teeth and helps you sleep. Children stay by their parents until grown, then go off with their brothers and sisters to found a camp or join a small one.
- **Hands.** ✋ Grab picks a person up under your finger and puts them down where you let go. ✨ Powers is one sheet with four tabs (Help, World, Villages, Trouble). 🎬 Director mode (in the menu) lets the camera follow the action, including wars.
- **Drive them.** Tap someone, then Drive. A thumb stick walks them (or tap the ground) and the buttons offer whatever is in reach: eat, fetch, build, fight, share, call. Keyboard: arrows or WASD, space, Esc. Press Done and their own brain takes over.
- **Territory and war.** Every place claims the land round it, and a bigger place claims more. When two big towns' claims touch, they rub along for a day and then fight over the border; two great cities fight a real war. The beaten city loses walls, towers and houses and falls back to a town, and there is a long truce after. Several more towns and a good many more people live on the planet than before.
- **Boats.** A coastal town builds a dock. Two people walk down, row out to the shallows for the berries that only grow in the sea, eat and fill the boat, and bring the rest home to the granary.
- **Scenery that moves.** Herds of deer and sheep, flocks of birds, shoals of fish, and the children, dogs and hens of every town. They are drawn from the clock alone (`draw.js`: `makeWildlife`, `townsfolk`), so they cost no simulation and are never saved.
- **Fast-forward.** The 8x button takes steps of 0.1 s instead of 0.05 s and people look around less often (`w.fast`), about 2.4x cheaper per world minute.
- **Staying on task.** Once someone is at the berries, the wood pile or the half-built house, they stay until it is done, and when they have somewhere to be they walk straight there. Anyone turning round and round is sent off in a line.
- **Short nights.** About a fifth of each day is dark.
- **Powers.** Bless a village (restore, wind pump, farming, medicine, seafaring), change the land where you are looking, send trouble, start a project.
- **Director mode.** Menu → 🎬. The camera follows the most interesting thing going on and captions it; touch the screen to look around.
- **Hold and drag** a person to move them. **Rain** and **drought** in Powers; **heal** and **longer life** on the Gift page.
- **Drama.** An alpha prowler (huge, fearless, holds grudges, grows with every kill) turns up once enough prowlers have been brought down, or you can send it. Hungry people from two camps at one bare grove shove each other and feuds are remembered. Pairs, heroes (saving a friend on the edge), a fever you can start, storms, comets. Star someone with ☆ and you are told when they are in trouble. Drops can be undone.
- **Drop in new life.** Touch → Drop puts three strangers, a wild one with odd bodies, or a gold-glowing super mote (giant brain, every gift, every idea) wherever you tap.
- **Big brains win.** In a crowded world those who know more tend to have children first.
- **Thoughts.** Come close and little bubbles show what is on their minds.
- **Pick them up.** Set someone down among strangers and their words and ideas may catch on.

## Files

| File | What is in it |
|---|---|
| `brain.js` | genes, the neural net, learning, words |
| `world.js` | the planet's life: senses, eating, speaking, breeding, saving |
| `planet.js` | the globe, drawn with one WebGL shader |
| `town.js` | towns: what gets built, where it stands, when a place grows |
| `draw.js` | people, homes, plants and scenery |
| `app.js` | camera, touch, pages, sound, saving |

## Working on it

```
node serve.mjs 5200
node scripts/test.mjs
node scripts/evolve.mjs 40 1 2 3
node scripts/crowd.mjs
```

The ant hill version of Motes is in the git history (up to commit `9fe0a8e`).
