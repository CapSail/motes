// The plug board. A rule system is a plain object with any of the hooks below. Plug it in once (see the end of sim.js)
// and the engine calls it; nothing else in the engine needs to know it exists.
//
//   step(w, dt)           every sim step
//   land(w)               about once a second, after towns have been counted
//   look(w, m)            a creature is about to look around
//   see(w, m, o, d2)      ...and has noticed another creature
//   steer(w, m, ch, sh)   its instincts have had their say; add yours (use toward/homeward from eco.js)
//   kin(m, o)             true = never bite, false = fair game, undefined = no opinion
//   pair(m, o)            true / false / undefined, as above, for having young together
//   homeFor(w, m)         a town to move into, false for "none, it is on the road", undefined for no opinion
//   raid(w, m, ln)        true if m may damage what family ln owns, guards or no guards
//   friendly(m, ln)       true if m should leave family ln's property alone
//   save(w, out)          add your state to a saved dish
//   load(w, saved)        read it back (saved is undefined for dishes from before you)
//   dug(w, m)             a creature broke through a cell of earth
//   died(w, m, why)       a creature has just died
export const SYSTEMS = [];
export const plug = s => { SYSTEMS.push(s); return s; };

const each = name => (a, b, c, d) => { for (const s of SYSTEMS) if (s[name]) s[name](a, b, c, d); };
const first = name => (a, b, c) => { for (const s of SYSTEMS) if (s[name]) { const v = s[name](a, b, c); if (v !== undefined) return v; } };

export const hooks = {
  step: each('step'), land: each('land'), look: each('look'), see: each('see'), steer: each('steer'), save: each('save'), load: each('load'),
  dug: each('dug'), died: each('died'),
  kin: first('kin'), pair: first('pair'), homeFor: first('homeFor'), raid: first('raid'), friendly: first('friendly'),
};
