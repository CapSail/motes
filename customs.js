// Every dish has its own customs, rolled when it starts. They are why two dishes grow up so differently.
//   warm    how crowded neighbors settle things: high leans to moving in together, low leans to war
//   wander  how readily a house splits and sends people off to found colonies
//   gut     what the local stomach favors: low rewards plain plant eating, high lets anyone eat anything
//   dream   how readily a colony sets out to build a city (city.js): at the low end it nearly never happens
// Rolled from the dish's seed with dice of its own, so it never disturbs the dish's.
export function rollCustoms(seed) {
  let s = (Math.abs(Math.floor(seed)) * 2654435761) >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const spread = () => Math.round((0.04 + 0.92 * r()) * 100) / 100;
  return { warm: spread(), wander: spread(), gut: Math.round((2 + r()) * 100) / 100, dream: spread() };
}
export const OLD_GUT = 3;      // dishes from before customs, challenges and Two Kingdoms keep the stomachs they were balanced on

export function customsName(c) {
  const warm = c.warm >= 0.55 ? 1 : c.warm <= 0.45 ? -1 : 0, far = c.wander >= 0.5;
  if (!warm) return far ? 'Restless country' : 'Mixed bag';
  if (warm > 0) return far ? 'Open frontier' : 'Melting pot';
  return far ? 'Scattered clans' : 'Feud country';
}
export function customsText(c) {
  const meet = c.warm >= 0.55 ? 'Crowded neighbors tend to move in together.' : c.warm <= 0.45 ? 'Crowded neighbors tend to fight it out.' : 'Crowded neighbors could go either way.';
  const go = c.wander >= 0.66 ? ' Houses split early and scatter colonies.' : c.wander <= 0.33 ? ' People mostly stay where they were raised.' : ' Now and then a house sends off a colony.';
  const eat = c.gut <= 2.35 ? ' Plain plant eating pays well here.' : c.gut >= 2.7 ? ' Eating a bit of everything pays well here.' : '';
  const big = c.dream >= 0.68 ? ' Big plans are in the water: expect a city.' : c.dream <= 0.32 ? ' Folks like their towns small.' : '';
  return meet + go + eat + big;
}
