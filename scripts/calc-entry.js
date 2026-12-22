// Champions damage calc: @smogon/calc 0.12 engine + Champions stats/species/moves from Showdown's champions mod.
const { calculate, Generations, Pokemon, Move, Field } = require('@smogon/calc');
const gen = Generations.get(9);
const NAT = {
  adamant: ['atk', 'spa'], bold: ['def', 'atk'], brave: ['atk', 'spe'], calm: ['spd', 'atk'], careful: ['spd', 'spa'], gentle: ['spd', 'def'],
  hasty: ['spe', 'def'], impish: ['def', 'spa'], jolly: ['spe', 'spa'], lax: ['def', 'spd'], lonely: ['atk', 'def'], mild: ['spa', 'def'],
  modest: ['spa', 'atk'], naive: ['spe', 'spd'], naughty: ['atk', 'spd'], quiet: ['spa', 'spe'], rash: ['spa', 'spd'], relaxed: ['def', 'spe'],
  sassy: ['spd', 'spe'], timid: ['spe', 'atk'], hardy: [], serious: [], docile: [], bashful: [], quirky: []
};
const KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
function champStats(bs, sp, nature) {
  const n = NAT[nature] || [];
  const out = {};
  KEYS.forEach((k, i) => {
    const s = sp[k] || 0;
    if (k === 'hp') { out.hp = bs[0] + s + 75; return; }
    let v = bs[i] + s + 20;
    if (n[0] === k) v = Math.floor(Math.floor(v * 110) / 100); else if (n[1] === k) v = Math.floor(Math.floor(v * 90) / 100);
    out[k] = v;
  });
  return out;
}
const NAT_NAME = n => n ? n[0].toUpperCase() + n.slice(1) : 'Hardy';
const ABIL_FIX = { dragonize: 'Aerilate', megasol: 'Drought' }; // closest engine equivalents; flagged as approximate

const toEV = sp => { const e = {}; KEYS.forEach(k => { e[k] = Math.min(252, 8 * (sp[k] || 0)); }); return e; };
function mkMon(o) {
  // o: {name, bs:[6], types:[], ability, abilityName, item, nature, sp:{}, boosts:{}, status, curHPpct}
  const approx = [];
  let ab = o.abilityName || '';
  if (ABIL_FIX[o.ability]) { approx.push(o.abilityName + ' aproximada como ' + ABIL_FIX[o.ability]); ab = ABIL_FIX[o.ability]; }
  let p;
  try {
    p = new Pokemon(gen, o.name, { level: 50, ability: ab || undefined, item: o.item || undefined, nature: NAT_NAME(o.nature), evs: toEV(o.sp || {}), boosts: o.boosts || {}, status: o.status || '',
      overrides: { baseStats: { hp: o.bs[0], atk: o.bs[1], def: o.bs[2], spa: o.bs[3], spd: o.bs[4], spe: o.bs[5] }, types: o.types } });
  } catch (e) {
    p = new Pokemon(gen, 'Smeargle', { level: 50, ability: ab || undefined, item: o.item || undefined, nature: NAT_NAME(o.nature), evs: toEV(o.sp || {}), boosts: o.boosts || {}, status: o.status || '',
      overrides: { baseStats: { hp: o.bs[0], atk: o.bs[1], def: o.bs[2], spa: o.bs[3], spd: o.bs[4], spe: o.bs[5] }, types: o.types } });
    approx.push('especie no reconocida por el motor: se usan sus stats y tipos');
  }
  const st = champStats(o.bs, o.sp || {}, o.nature);
  KEYS.forEach(k => { if (p.rawStats[k] !== st[k]) approx.push('stat ' + k + ' ' + p.rawStats[k] + '≠' + st[k]); });
  p.originalCurHP = Math.max(1, Math.round(st.hp * (o.curHPpct == null ? 100 : o.curHPpct) / 100));
  return { p, approx, stats: st };
}

function damage(A, B, mv, F) {
  const a = mkMon(A), d = mkMon(B);
  const field = new Field({ gameType: 'Doubles', weather: F.weather || undefined, terrain: F.terrain || undefined,
    attackerSide: { isHelpingHand: !!F.helpingHand, isTailwind: !!F.tailwind },
    defenderSide: { isReflect: !!F.reflect, isLightScreen: !!F.lightScreen, isAuroraVeil: !!F.auroraVeil, isFriendGuard: !!F.friendGuard } });
  const move = new Move(gen, mv.name, { isCrit: !!F.crit, overrides: Object.assign({ basePower: mv.bp, type: mv.type, category: mv.cat }, F.spread === false && { target: 'normal' }), isSpread: F.spread === undefined ? undefined : F.spread });
  // the override above survives the engine's internal copy of the move; setting move.target alone did not
  let res;
  try { res = calculate(gen, a.p, d.p, move, field); } catch (e) { return { error: String(e.message || e) }; }
  let rolls = res.damage; if (typeof rolls === 'number') rolls = [rolls]; if (Array.isArray(rolls[0])) rolls = rolls.map(r => r.reduce((s, x) => s + x, 0));
  const approx = a.approx.concat(d.approx);
  if (A.ability === 'toxicboost' && A.status && /psn|tox/.test(A.status) && mv.cat === 'Physical') { rolls = rolls.map(x => Math.floor(x * 2 / 1.5)); approx.push('Ímpetu Tóxico de Champions (×2) aplicado sobre el ×1,5 del motor'); }
  const hp = d.stats.hp, cur = d.p.originalCurHP;
  let desc = '';
  try { desc = res.desc(); } catch (e) { desc = ''; }
  let ko = '';
  try { ko = res.kochance(); ko = ko && ko.text; } catch (e) { ko = ''; }
  return { rolls, min: rolls[0], max: rolls[rolls.length - 1], hp, cur, pmin: 100 * rolls[0] / hp, pmax: 100 * rolls[rolls.length - 1] / hp,
    ko, desc, approx, atkStats: a.stats, defStats: d.stats, ohko: rolls.filter(x => x >= cur).length / rolls.length };
}
module.exports = { damage, champStats, NAT };
if (typeof window !== 'undefined') window.ChampCalc = module.exports;
