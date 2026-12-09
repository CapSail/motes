# Motes · Ant Hill

Watch a colony become something its founders could never have planned. An ant hill replaces the old dish and worlds. The original recurrent neural evaluator, mutation and crossover live in `hill-brain.js`.

## Play

- **Inspect** a worker to see its task, parents, traits and neural outputs. Zoom follows an inspected worker or lets you drag through the hill.
- **Dig** marks packed soil. Workers look for reachable marks and excavate when the neural outputs and local conditions favor it.
- **Scent** marks a passage as a temporary goal for foragers. Tap a mark again to clear it.
- Leaves feed the fungus garden. The garden supplies the queen and brood. Ants have moving, colliding bodies and are slowed by cargo and standing water. Rain flows down passages, pools, soaks into the soil and can damage the garden. Inspect a deep passage to move the nursery there.
- The **Journal** charts inherited traits and logs colony milestones. Its counts and trait history come from the running simulation.

The queen and the breeding lines are a game model. Brood draws on genomes from two contributing workers, with selection favoring contributions over time. Those genomes change the worker's body and neural decisions. The colony can die out.

Run `node serve.mjs 5200` for local development. The static game installs from its manifest and caches its own app shell. Progress saves locally using a new colony save key. The ant hill makes no analytics requests. Older simulation files remain in source history and can still be studied with their headless scripts.
