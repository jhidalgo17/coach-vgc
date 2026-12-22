// Damage matrix of the 12 most used Pokemon (docs/benchmarks.json), computed with the same engine as the app (docs/calc.js).
// Assumptions are written in the file: each Pokemon uses its most common item/ability/nature/moves (data.json sets) and the
// spread of the first recent top-cut team that has it (those spreads are estimates, spReal=false). Claude reads this instead of calculating.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', 'docs');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'calc.js'), 'utf8') + ';this.L=ChampCalcLib', ctx);
const C = ctx.L;
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'));
const mon = id => D.mons.find(m => m.id === id), mega = (id, it) => D.megas.find(x => x.id === id && x.item === it) || D.megas.find(x => x.base === id && x.item === it);
const N = 12;
const top = Object.entries(D.sets).filter(([, s]) => s.u != null).sort((a, b) => b[1].u - a[1].u).slice(0, N).map(([id]) => id);
const build = id => {
  const s = D.sets[id], m = mon(id); if (!m) return null;
  const t = D.teams.flatMap(t => t.mons).find(x => x.id === id && x.sp);
  const it = s.it && s.it[0], isStone = D.megas.some(x => x.item === it), f = (isStone && mega(id, it)) || m;
  return { id, name: m.en, es: m.es, bs: f.bs, types: f.ty, ability: (isStone && f.ab ? f.ab[0] : s.ab && s.ab[0]) || m.ab[0], item: isStone ? '' : (D.itEn[it] || ''), itemEs: D.items[it] || D.itEn[it] || '', forma: isStone && f.es !== m.es ? f.es : undefined, nature: s.nat && s.nat[0], sp: (t && t.sp) || {},
    moves: (s.mv || []).map(x => x[0]).filter(x => D.moves[x] && D.moves[x].c !== 'S').slice(0, 4), spread: t ? t.sp : null };
};
const side = (b, atk) => ({ name: b.name, bs: b.bs, types: b.types, ability: b.ability, abilityName: D.abEn[b.ability] || b.ability, item: b.item, nature: b.nature, sp: b.sp, boosts: {}, curHPpct: 100 });
const B = top.map(build).filter(Boolean), rows = [];
for (const a of B) for (const d of B) {
  if (a.id === d.id) continue;
  let best = null;
  for (const mv of a.moves) {
    const M = D.moves[mv], spread = ['allAdjacentFoes', 'allAdjacent'].includes(M.tg);
    try {
      const r = C.damage(side(a, true), side(d, false), { name: M.n, bp: M.p || undefined, type: M.t, cat: M.c === 'P' ? 'Physical' : 'Special' }, { spread: spread || undefined });
      if (!best || r.pmax > best.max) best = { move: M.es || M.n, min: +r.pmin.toFixed(1), max: +r.pmax.toFixed(1), ko: r.ko || '' };
    } catch (e) { /* move the engine cannot handle: skipped, not guessed */ }
  }
  if (best && best.max >= 25) rows.push({ atk: a.es, def: d.es, ...best });
}
fs.writeFileSync(path.join(ROOT, 'benchmarks.json'), JSON.stringify({
  fecha: D.v.split('datos del ')[1] || D.v,
  supuestos: 'Cada Pokémon con su objeto, habilidad, naturaleza y movimientos más usados (data.json) y el reparto del primer equipo reciente del top cut que lo lleva (estimado, no confirmado). Un solo objetivo salvo ataques en área (x0,75). Sin clima, campo ni subidas. Daño en % de PS del defensor; solo se listan golpes de 25 % o más. Por encima de 100 % es daño sobrante, no un error (p. ej. debilidad x4). Para cálculos exactos usa la calculadora de la app.',
  pokemon: B.map(b => ({ id: b.es, forma: b.forma, objeto: b.itemEs, naturaleza: b.nature, reparto: b.spread, movs: b.moves.map(m => D.moves[m].es || D.moves[m].n) })),
  daños: rows.sort((x, y) => y.max - x.max),
}));
console.log('benchmarks:', B.length, 'Pokemon,', rows.length, 'filas');
