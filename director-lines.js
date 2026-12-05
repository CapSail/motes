// Everything the director says. Short on purpose: a title and one line.
// {a} is the one the camera is on, {b} the other one, {g} whoever steps in. Those names are coloured to match the rings on the dish.
// {n} {k} numbers, {h} {i} house names, {t} a tribe's short name (only where the tribe is the point), {x} a plain word.
// To add a line, add it to a list. To add a moment, add an entry here and a finder in director-scenes.js.
export const SAY = {
  // ---------- hunting ----------
  chase: [['THE CHASE', 'THE HUNT', 'HOT PURSUIT', 'LUNCH RUN'], ['{a} is after {b}.', '{b} had better move.', '{a} spots lunch. It is {b}.', 'Run, {b}.', '{a} locks on to {b}.', '{b} has company.', '{a} wants a word with {b}.']],
  close: [['CLOSING IN', 'TOO CLOSE', 'ALMOST'], ['{a} is right on {b}.', 'One more lunge, {a}.', '{b} is running out of room.', 'Jaws out. Look alive, {b}.']],
  pack: [['PACK HUNT', 'THE PACK', 'SURROUNDED'], ['{a} and friends circle {b}.', 'They are boxing {b} in.', 'Teamwork. Bad news for {b}.', '{b} is picking an exit. There are few.', '{a} calls it. The pack moves on {b}.']],
  horde: [['THE HORDE', 'ALL AT ONCE', 'MOB RULE'], ['All the {t} want {b}.', 'Here come the {t}. Poor {b}.', 'One target: {b}. Many mouths.', '{b} versus a whole crowd.']],
  ambush: [['AMBUSH', 'HOLD STILL', 'PATIENCE'], ['{a} lies still. {b} drifts closer.', '{b} has no idea {a} is there.', 'Not a twitch from {a}.', '{a} waits. {b} wanders in.']],
  lurk: [['PATIENCE', 'HOLD STILL', 'PLAYING DEAD'], ['{a} is pretending not to be here.', 'Not a twitch from {a}.', '{a} is waiting for company.', 'Something is about to wander past {a}.']],
  sprung: [['SPRUNG!', 'NOW!'], ['{a} pounces on {b}.', 'Surprise, {b}.', 'The wait is over.']],
  warfight: [['WAR PARTY', 'BATTLE LINES', 'FOR THE HOUSE'], ['{a} of {h} goes after {b} of {i}.', '{h} versus {i}: {a} meets {b}.', '{a} picks a fight for {h}.', 'No truce here. {a} charges {b}.']],
  bite: [['CONTACT', 'A BITE', 'CHOMP'], ['{a} gets teeth on {b}.', '{b} is hanging on.', 'That one landed.', '{b} takes a hit and keeps going.']],
  caught: [['GOT ’EM', 'THE CATCH', 'DINNER', 'GAME OVER'], ['{a} got {b}.', 'That is the end of {b}.', '{a} eats tonight.', '{b} was not fast enough.', 'Clean catch by {a}.']],
  swooped: [['STOLEN KILL', 'SWOOPED'], ['{g} got {b} first. {a} is livid.', '{g} cut in and took {b}.']],
  escaped: [['GOT AWAY', 'ESCAPE', 'NOT TODAY'], ['{b} slips away.', '{a} comes up empty.', '{b} lives to wander another day.', 'Too quick. {b} is gone.', '{b} shakes {a}.']],
  gaveup: [['CALLED OFF', 'LOST INTEREST'], ['{a} thinks better of it.', '{a} lets {b} be.', 'Not worth it, says {a}.']],
  catch: [['THE CATCH', 'GOT ’EM', 'DINNER'], ['{a} just ate {b}.', '{a} got {b}. Right there.', 'So long, {b}.', '{b} met {a}. Briefly.']],
  // ---------- eggs ----------
  raid: [['EGG RAID', 'SNEAKY', 'THE HEIST'], ['{a} is eyeing that egg.', '{a} creeps up on a nest.', 'That egg is not {a}’s.', '{a} goes shopping. No money.']],
  guard: [['SPOTTED!', 'HEY!', 'BUSTED?'], ['{g} sees {a}.', '{g} is not having it.', 'Parent on duty: {g}.']],
  snatched: [['SNATCHED', 'GONE', 'THE HEIST PAYS'], ['{a} ate the egg.', '{a} got away with it.', 'One egg short. {a} looks pleased.']],
  chased: [['SENT PACKING', 'CHASED OFF'], ['{g} runs {a} off. Egg safe.', 'Not today, {a}.']],
  passed: [['SECOND THOUGHTS', 'WALKED AWAY'], ['{a} leaves it alone.', '{a} loses their nerve.']],
  beat: [['TOO LATE', 'HATCHED FIRST'], ['It hatched before {a} could.', 'The egg ran out the clock on {a}.']],
  lostegg: [['EGG GONE'], ['That egg did not make it.', 'Someone else got there.']],
  hatching: [['ABOUT TO HATCH', 'WOBBLE', 'ANY SECOND', 'CRACKING'], ['That shell is rocking.', 'Watch the egg. {a} is coming.', '{a} is knocking from inside.', 'Eyes on the egg.']],
  hatched: [['HELLO, WORLD', 'A NEW ARRIVAL', 'OUT!'], ['Meet {a}, generation {n}.', '{a} is out.', 'Welcome, {a}.', '{a} arrives, already hungry.']],
  carry: [['PRECIOUS CARGO', 'HEADING HOME', 'EGG ON BOARD'], ['{a} is carrying an egg home.', 'Careful, {a}. Careful.', '{a} hauls the next generation.', 'Straight to the nests, {a}.']],
  nested: [['SAFE IN THE NEST', 'DELIVERED'], ['{a} tucks it in.', 'Egg home. Nice work, {a}.']],
  roadbirth: [['BORN ON THE ROAD'], ['{b} could not wait.']],
  // ---------- love and friends ----------
  court: [['COURTSHIP', 'SPARKS', 'A DATE', 'HELLO THERE'], ['{a} and {b} are getting close.', '{a} is sweet on {b}.', '{a} found {b}. Things are happening.', 'Look at {a} and {b}.']],
  cross: [['AN UNLIKELY PAIR', 'FORBIDDEN-ISH'], ['{a} and {b}: a {t} and a {x}.', 'Different tribes, same idea: {a} and {b}.', 'The families will talk about {a} and {b}.']],
  gotegg: [['AN EGG!', 'IT’S OFFICIAL', 'BABY NEWS'], ['{a} and {b} made an egg.', 'Congratulations, {a} and {b}.', 'One egg, two proud parents.']],
  nodate: [['JUST FRIENDS', 'NOT TODAY', 'AWKWARD'], ['{b} drifts off.', 'No spark for {a} and {b}.', 'Maybe next time, {a}.']],
  groom: [['GOT YOUR BACK', 'WHAT FRIENDS DO', 'SPA DAY'], ['{a} yanks a parasite off {b}.', '{a} saves {b} an itch.', '{b} owes {a} one.']],
  swim: [['LAP SWIM', 'POOL DAY', 'WATER FEATURE'], ['{a} was built for this.', 'No effort at all from {a}.', '{a} takes the wet way round.']],
  wade: [['DEEP END', 'NO LIFEGUARD', 'BAD SHORTCUT'], ['{a} regrets the shortcut.', '{a} is learning what swimming is.', '{a} wants dry land, soon.']],
  groomeat: [['FREE SNACK', 'GOT YOUR BACK'], ['{a} picks a parasite off {b} and eats it.', '{a} cleans {b} up. Delicious.', 'Pest removal with benefits, by {a}.']],
  share: [['SHARING', 'PASS THE PLATE', 'KINDNESS'], ['{a} is feeding {b}.', '{a} shares with {b}.', 'Dinner is on {a}.', '{a} will not let {b} go hungry.']],
  pickpocket: [['PICKPOCKET', 'SIPHON', 'RUDE'], ['{a} is draining {b}.', '{a} helps themself to {b}’s energy.', '{b} is being robbed by {a}.']],
  buddies: [['BEST FRIENDS', 'ATTACHED', 'THE DUO'], ['{a} and {b} go everywhere together.', 'Where {a} goes, {b} goes.', '{a} and {b}: no notes.']],
  rivals: [['BAD BLOOD', 'THAT LOOK', 'HISTORY'], ['{a} and {b} do not get along.', '{a} has not forgiven {b}.', 'Tension: {a} and {b}.', 'This could go badly, {b}.']],
  // ---------- trouble ----------
  leech: [['HITCHHIKER', 'FREELOADER', 'UNWANTED GUEST'], ['{b} is stuck on {a}.', '{a} has a passenger: {b}.', '{b} drinks. {a} wilts.', 'Somebody help {a}.']],
  pulled: [['PULLED OFF', 'RESCUE'], ['{g} rips {b} loose.', '{g} to the rescue.']],
  shaken: [['SHAKEN OFF', 'GOOD RIDDANCE'], ['{b} lets go of {a}.', '{a} is free.']],
  eatenoff: [['EATEN OFF', 'PEST CONTROL'], ['{g} ate {b}. Problem solved.', '{b} became {g}’s snack.']],
  hungry: [['RUNNING ON EMPTY', 'STARVING', 'LOW BATTERY'], ['{a} needs food, fast.', '{a} is fading.', 'Come on, {a}. Find something.', '{a} is down to fumes.']],
  hungrykids: [['A PARENT IN NEED', 'RUNNING ON EMPTY'], ['{a}, parent of {n}, needs food.', '{n} kids and an empty tank: {a}.']],
  saved: [['SAVED BY A SNACK', 'BACK IN IT', 'PHEW'], ['{a} found food.', '{a} will make it.', 'Close one, {a}.']],
  toolate: [['TOO LATE', 'OUT OF TIME'], ['{a} starved.', '{a} did not find it in time.']],
  breakin: [['BREAK-IN', 'KNOCK KNOCK', 'AT THE WALL'], ['{a} is hammering a wall.', '{a} wants in.', '{a} is not using the gate.', 'Stone versus {a}.']],
  breached: [['BREACHED', 'THROUGH!'], ['{a} broke through.', 'The wall gives way to {a}.']],
  held: [['THE WALL HOLDS', 'GIVE UP'], ['{a} backs off.', 'Solid work, whoever built that.']],
  fever: [['CROWD FEVER', 'CATCHING'], ['Too many under one roof in {x}.', 'A fever is loose in {x}.']],
  sick: [['OUTBREAK', 'FEELING ROUGH', 'DO NOT TOUCH'], ['{n} sick in one spot.', '{a} is spreading something.', 'The green ones are not well.']],
  died: [['GONE', 'FAREWELL'], ['{a} {x}.', 'That was it: {a} {x}.', 'We will remember {a}, who {x}.']],
  devoured: [['EATEN', 'TABLES TURNED', 'OUCH'], ['{g} ate {a}.', '{a} was on {g}’s menu.', 'So long, {a}. Signed, {g}.']],
  // ---------- houses (short takes on the household news) ----------
  war: [['WAR!', 'IT’S ON', 'WAR DECLARED'], ['{h} versus {i}.', '{h} and {i} want the same ground.', 'Gloves off: {h}, {i}.']],
  merge: [['UNDER ONE ROOF', 'MOVING IN', 'MERGER'], ['{h} and {i} move in together.', 'Two houses, one town: {h} and {i}.', 'Say hello to the new neighbors: {h}, {i}.']],
  surrender: [['SURRENDER', 'WHITE FLAG'], ['{i} gives up and moves in with {h}.', '{h} wins, and gets roommates.']],
  drivenout: [['DRIVEN OUT', 'EVICTED'], ['{i} loses the ground to {h}.', '{i} packs up. {h} stays.']],
  dust: [['THE DUST SETTLES', 'VICTORY'], ['{h} saw off {i}.', '{h} holds the field.']],
  parting: [['A PARTING', 'MOVING OUT', 'NEW NAME'], ['{n} leave {i} and become {h}.', '{h} strikes out from {i}.', 'Bye, {i}. Signed, {h}.']],
  roots: [['NEW GROUND', 'PUTTING DOWN ROOTS', 'HOME AT LAST'], ['{h} found a spot.', 'A new colony for {h}.', '{h} unpacks.']],
  standoff: [['STILL AT IT', 'THE FEUD', 'NO PEACE YET'], ['{h} and {i} are still at war.', '{h} has not forgiven {i}.', '{n} creatures with opinions: {h}, {i}.']],
  trek: [['ON THE ROAD', 'MOVING DAY', 'WESTWARD'], ['{h} is looking for a home.', '{h}, {n} strong, on the march.', 'Are we there yet? {h} is not.']],
  settled: [['ARRIVED', 'HOME'], ['{h} unpacks.', '{h} calls it here.']],
  scattered: [['SCATTERED'], ['{h} did not make it as a house.']],
  town: [['HOME', 'TOWN LIFE', 'THE NEIGHBORHOOD'], ['{h}: {n} under one roof.', '{n} call this place home.', 'A busy day at {h}.', '{h}, population {n}.']],
  wildtown: [['HOME', 'TOWN LIFE'], ['A {t} town, {n} strong.', '{n} {t} call this home.']],
  founded: [['GROUNDBREAKING', 'A NEW TOWN', 'FIRST STONE'], ['{h} claims a spot.', 'A town is born: {h}.', '{h} starts building.']],
  // ---------- big towns (short takes on the town news) ----------
  bigplans: [['BIG PLANS', 'CIVIC PRIDE', 'THE BUILDING BUG'], ['{h} wants a city. Meet {c}.', 'Walls going up: {c} or bust.', '{h} is thinking big.', 'First came the plans for {c}.']],
  cityup: [['IT’S A CITY', 'OFFICIAL'], ['{c} is a real city now.', 'Welcome to {c}, population {n}.', '{c} made it to the big leagues.']],
  metro: [['METROPOLIS', 'THE BIG TIME'], ['{c}: {n} strong behind enormous walls.', 'Just look at the size of {c}.', 'Nobody builds like {c}.']],
  walkout: [['WALKOUT', 'I QUIT', 'STORMING OUT'], ['The {t} are done with {c}.', 'The {t} walk. Say hello to {h}.', '{c} just lost its {t}.', 'Take this job, say the {t}.']],
  jobswap: [['JOB SWAP', 'REORG', 'NEW DUTIES'], ['The {t} move to {x} in {c}.', 'New job for the {t}: {x}.', '{c} shuffles the chores: {t} get {x}.']],
  fretting: [['LOSING SLEEP', 'CIVIC STRESS', 'WORRIED SICK'], ['{a} cannot let it go: {x}.', 'In {c}, {x}. {a} has noticed.', '{a} and the {t} are fretting over {c}.', 'Somebody tell {a} it will be fine.']],
  dreamover: [['SHELVED', 'DREAM OVER'], ['{c} is just a town again.', 'The big plans for {c} are off.']],
  cityfalls: [['CITY FALLS', 'END OF AN ERA'], ['{c} is gone.', 'Grass gets {c} by the weekend.']],
  skyline: [['DOWNTOWN', 'CITY LIFE', 'RUSH HOUR', 'THE SKYLINE'], ['{c}: {n} residents.', '{n} neighbors, one {c}.', 'A busy day in {c}.', '{c} never really sleeps.', 'Everybody has a job in {c}.']],
  worker: [['ON THE CLOCK', 'DOING THEIR PART', 'CIVIL SERVICE'], ['{a}, {x}, reporting for duty.', '{c} runs on folks like {a}.', '{a} puts in a shift with {x}.', 'Another day on {x} for {a}.']],
  // ---------- the dish ----------
  newtribe: [['A NEW TRIBE', 'SOMETHING NEW', 'EVOLUTION'], ['Meet the {t}. {a} is one.', 'The {t} just became a thing.', '{a} starts something: the {t}.']],
  elder: [['THE ELDER', 'OLD TIMER', 'SEEN IT ALL'], ['{a}: {n} days old, {k} kids.', '{a} has outlived nearly everyone.', 'Respect your elders. This is {a}.']],
  parent: [['PROUD PARENT', 'BIG FAMILY'], ['{a} has {n} kids.', '{n} children and counting: {a}.']],
  hunter: [['MOST WANTED', 'THE TERROR'], ['{a}: {n} catches.', 'Keep your distance from {a}. {n} catches.']],
  giant: [['THE BIG ONE', 'HEAVYWEIGHT'], ['{a} is the biggest around.', 'Make way for {a}.']],
  deep: [['LATEST MODEL', 'FAR DOWN THE LINE'], ['{a} is generation {n}.', '{n} generations led to {a}.']],
  sun: [['SUN BREAK', 'SOAKING IT UP', 'DOING NOTHING'], ['{a} eats sunlight.', '{a} is photosynthesizing. Hard work.', 'No plans, just sun: {a}.']],
  super: [['NOT NORMAL', 'SUPER'], ['{a} has powers.', 'Keep an eye on {a}.']],
  monarch: [['LONG LIVE {a}', 'THE CROWN', 'ROYALTY'], ['{a} wears it well.', 'Bow your heads: {a}.', '{a} and the court.']],
  star: [['YOUR FAVORITE', 'A FAMILIAR FACE', 'CHECKING IN'], ['{a} is {x}.', 'Your immortal, {a}, {x}.']],
  devil: [['DUST DEVIL', 'HOLD ON'], ['Here it comes again.', 'Everything not nailed down is moving.']],
  tree: [['THE WORLD TREE', 'GOLDEN HOUR'], ['Golden fruit, and everyone knows it.', 'Free fruit. Bring elbows.']],
  maze: [['THE MAZE', 'GATES TURNING'], ['The way home just moved.', 'New walls, new problems.']],
  wash: [['WASHED CLEAN', 'SALT BATH'], ['{a} loses a parasite in the salt.', 'A quick dip fixes {a} right up.']],
  realm: [['{x}', 'THE BANNERS'], ['{n} sworn to {x}.', '{x} stands at {n}.']],
  cold: [['COLD SNAP', 'BRR'], ['The dish just got chilly.', 'Bundle up.']],
  hot: [['HEATWAVE', 'SCORCHER'], ['Everyone is sweating.', 'Find some shade.']],
  bloom: [['BLOOM', 'FEAST TIME'], ['Food everywhere.', 'The buffet is open.']],
  drought: [['DROUGHT', 'LEAN TIMES'], ['Food is getting scarce.', 'Eat what you can.']],
  plague: [['PLAGUE', 'SOMETHING’S GOING AROUND'], ['Wash your many hands.', 'It has begun.']],
  spill: [['TOXIC SPILL', 'HAZARD'], ['Do not swim in that.', 'Something nasty just landed.']],
  meteor: [['METEOR', 'FROM ABOVE'], ['Well. That happened.', 'Impact.']],
  iceage: [['ICE AGE', 'DEEP FREEZE'], ['Three long minutes of winter.', 'The big cold is here.']],
  night: [['NIGHTFALL', 'LIGHTS OUT'], ['The plants take the night off.', 'Night shift begins.', 'Sleep with one eye open.']],
  dawn: [['SUNRISE', 'MORNING'], ['Food starts growing again.', 'A new day. Who made it?', 'Rise and graze.']],
  wide: [['THE WHOLE DISH', 'MEANWHILE', 'FROM UP HERE', 'THE BIG PICTURE'], ['Day {n}: {k} creatures, {x}.', '{k} lives in one little dish.', '{x}. {k} mouths.', 'Day {n}, and busy.']],
};

const lately = new Map();                       // so the same words do not come round twice in a row
function fresh(key, list) {
  const used = lately.get(key) || [];
  let open = list.map((_, i) => i).filter(i => !used.includes(i));
  if (!open.length) open = [0];
  const i = open[(Math.random() * open.length) | 0];
  used.push(i); while (used.length > Math.max(0, list.length - 1) || used.length > 4) used.shift();
  lately.set(key, used);
  return list[i];
}
export function wording(key) {
  const [titles, lines] = SAY[key];
  return [fresh('T' + key, titles), fresh('L' + key, lines)];
}
// fill the blanks. `who` says which blanks are creatures (and their colour); everything else goes in as plain text
export function fill(text, vars, who, esc) {
  return text.replace(/\{(\w)\}/g, (_, k) => {
    const v = vars[k]; if (v === undefined || v === null) return '';
    return who && who[k] ? `<b style="color:${who[k]}">${esc(v)}</b>` : esc(v);
  });
}
