// Fixed damage and stat cases for the calculator (docs/calc.js) and the stat formula (docs/engine.js).
// The sets are written here, so daily data updates do not move the expected numbers. Each expected roll is also
// checked against the damage formula written out below, independently of the engine's code.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', 'docs');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'calc.js'), 'utf8') + ';this.L=ChampCalcLib', ctx);
const C = ctx.L, Engine = require(path.join(ROOT, 'engine.js'));
let bad = 0; const chk = (ok, msg) => { if (!ok) { bad++; console.log('ISSUE', msg); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Champions stats: HP = base + points + 75; the rest = (base + points + 20) x nature
chk(eq(Engine.stats([108, 130, 95, 80, 85, 102], { hp: 2, atk: 32, spe: 32 }, 'jolly'), { hp: 185, atk: 182, def: 115, spa: 90, spd: 105, spe: 169 }), 'stats: Garchomp Jolly');
chk(eq(Engine.stats([95, 115, 90, 80, 90, 60], { hp: 32, def: 17, spd: 17 }, 'careful'), { hp: 202, atk: 135, def: 127, spa: 90, spd: 139, spe: 80 }), 'stats: Incineroar Careful');

// level 50 formula: base damage, spread, weather, crit, roll, STAB, type chart, final modifiers (4096ths, round half down)
const pr = x => (x % 1 > 0.5 ? Math.ceil(x) : Math.floor(x));
function formula(bp, A, D, o) {
  let base = Math.floor(Math.floor(22 * bp * A / D) / 50) + 2;
  if (o.spread) base = pr(base * 3072 / 4096);
  if (o.weather) base = pr(base * o.weather / 4096);
  if (o.crit) base = Math.floor(base * 1.5);
  return Array.from({ length: 16 }, (_, i) => { let d = Math.floor(base * (85 + i) / 100);
    if (o.stab) d = d * 6144 / 4096; d = Math.floor(pr(d) * (o.eff == null ? 1 : o.eff)); if (o.final) d = pr(d * o.final / 4096); return Math.max(1, d); });
}
const mon = (name, bs, types, o) => Object.assign({ name, bs, types, ability: '', abilityName: '', item: '', nature: 'hardy', sp: {}, boosts: {}, curHPpct: 100 }, o);
const chomp = mon('Garchomp', [108, 130, 95, 80, 85, 102], ['Dragon', 'Ground'], { nature: 'jolly', sp: { atk: 32 } });
const incin = mon('Incineroar', [95, 115, 90, 80, 90, 60], ['Fire', 'Dark'], { nature: 'careful', sp: { hp: 32, def: 17, spd: 17 } });
const zard = mon('Charizard', [78, 84, 78, 109, 85, 100], ['Fire', 'Flying'], { nature: 'modest', sp: { spa: 32 } });
const prim = mon('Primarina', [80, 74, 74, 126, 116, 60], ['Water', 'Fairy'], { nature: 'modest', sp: { hp: 32, spa: 32 } });
const eq4 = { name: 'Earthquake', bp: 100, type: 'Ground', cat: 'Physical' }, claw = { name: 'Dragon Claw', bp: 80, type: 'Dragon', cat: 'Physical' };
const heat = { name: 'Heat Wave', bp: 95, type: 'Fire', cat: 'Special' }, moon = { name: 'Moonblast', bp: 95, type: 'Fairy', cat: 'Special' };
const raiY = mon('Raichu', [60, 100, 55, 160, 80, 130], ['Electric'], { nature: 'timid', sp: { hp: 2, spa: 32, spe: 32 } });
const peli = mon('Pelipper', [60, 50, 100, 95, 70, 65], ['Water', 'Flying'], { nature: 'modest', sp: { hp: 2, spa: 32, spe: 32 } });
const zap = { name: 'Zap Cannon', bp: 120, type: 'Electric', cat: 'Special' };
const cases = [
  ['Mega Raichu Y Zap Cannon into Pelipper (4x: over 500% is right)', raiY, peli, zap, {}, formula(120, 212, 90, { stab: true, eff: 4 })],
  ['Earthquake into Incineroar (STAB, super effective, spread)', chomp, incin, eq4, { spread: true }, formula(100, 182, 127, { spread: true, stab: true, eff: 2 })],
  ['Earthquake, single target', chomp, incin, eq4, { spread: false }, formula(100, 182, 127, { stab: true, eff: 2 })],
  ['Dragon Claw into Incineroar (neutral)', chomp, incin, claw, {}, formula(80, 182, 127, { stab: true })],
  ['Dragon Claw into Primarina (immune)', chomp, prim, claw, {}, new Array(16).fill(0)],
  ['Heat Wave into Primarina in sun', zard, prim, heat, { spread: true, weather: 'Sun' }, formula(95, 177, 136, { spread: true, weather: 6144, stab: true, eff: 0.5 })],
  ['Heat Wave into Garchomp in rain', zard, chomp, heat, { weather: 'Rain' }, formula(95, 177, 105, { spread: true, weather: 2048, stab: true, eff: 0.5 })],
  ['Moonblast into Garchomp (crit)', prim, chomp, moon, { crit: true }, formula(95, 194, 105, { crit: true, stab: true, eff: 2 })],
  ['Moonblast into Incineroar through Light Screen', prim, incin, moon, { lightScreen: true }, formula(95, 194, 139, { stab: true, eff: 1, final: 2732 })],
  ['Life Orb Dragon Claw', Object.assign({}, chomp, { item: 'Life Orb' }), incin, claw, {}, formula(80, 182, 127, { stab: true, final: 5324 })],
];
for (const [name, a, d, mv, field, want] of cases) {
  const r = C.damage(a, d, mv, field);
  chk(eq(Array.from(r.rolls || []), want) || (r.max === Math.max(...want) && r.min === Math.min(...want)), `${name}: got ${r.min}-${r.max}, expected ${Math.min(...want)}-${Math.max(...want)}`);
}

// today's data: every attacking move of every common set must still go through the calculator
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'));
let n = 0;
for (const [id, set] of Object.entries(D.sets)) {
  const m = D.mons.find(x => x.id === id); if (!m) continue;
  for (const [mv] of set.mv || []) { const M = D.moves[mv]; if (!M || M.c === 'S' || !M.p) continue;
    try { const r = C.damage(mon(m.en, m.bs, m.ty, {}), incin, { name: M.n, bp: M.p, type: M.t, cat: M.c === 'P' ? 'Physical' : 'Special' }, {}); chk(Number.isFinite(r.max), `${m.en} ${M.n}: no number`); n++; }
    catch (e) { chk(false, `${m.en} ${M.n}: ${e.message}`); } }
}
console.log(`calc cases: ${cases.length} fixed, ${n} moves from data.json, ${bad} issues`);
process.exit(bad ? 1 : 0);
