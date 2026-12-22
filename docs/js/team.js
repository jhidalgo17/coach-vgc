// Coach VGC: my team: points, speed, damage, pasting. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- points optimizer: the fewest points that reach a speed, survive a hit or secure a KO ---------- */
const OPT = { i: 0, goal: 'spe', tgt: '', tsp: 'max', scarf: false, tw: false, mv: '', bulk: 'none' };
const findMonEs = v => D.mons.find(m => norm(m.es) === norm(v) || norm(m.en) === norm(v));
const natUp = (nat, k) => { const b = [100, 100, 100, 100, 100, 100]; return Engine.stats(b, {}, nat)[k] > Engine.stats(b, {}, 'hardy')[k]; };
const dmgMoves = ids => ids.filter(m => D.moves[m] && D.moves[m].p && D.moves[m].c !== 'S');
function setSide(id) { const st = D.sets[id] || {}, it = (st.it || [])[0] || '', m = mon(id), mvs = dmgMoves((st.mv || []).map(x => x[0]));
  return { id, it, ab: (st.ab || [])[0] || m.ab[0], nat: (st.nat || [])[0] || 'hardy', sp: {}, mega: !!megaForItem(id, it), boost: 0, status: '', hp: 100, mvs }; }
function dmg(A, B, mv, single) { const M = D.moves[mv]; try { return ChampCalc.damage(calcSide(A, true), calcSide(B, false), { name: M.n, bp: M.p || undefined, type: M.t, cat: M.c === 'P' ? 'Physical' : 'Special' }, { spread: single ? false : undefined }); } catch (e) { return { error: String(e) }; } }
function optRun() {
  const t = S.team[OPT.i], f = formOf(t), en = I18N.lang === 'en', tx = (a, b) => en ? b : a, stN = k => tx({ atk:'Ataque', def:'Defensa', spa:'Ataque Especial', spd:'Defensa Especial', spe:'Velocidad', hp:'PS' }[k], { atk:'Attack', def:'Defense', spa:'Sp. Atk', spd:'Sp. Def', spe:'Speed', hp:'HP' }[k]), T = mon(OPT.tgt) ? OPT.tgt : '', others = k => SK.filter(x => !k.includes(x)).reduce((a, x) => a + (+t.sp[x] || 0), 0);
  if (!T) return { msg: tx('Elige un Pokémon rival.', 'Pick an opponent Pokémon.') };
  const tm = mon(T), tSet = setSide(T), tf = sideForm(tSet);
  if (OPT.goal === 'spe') {
    const b = tf.bs[5], their = Math.floor({ max: Engine.stat(b, 32, 1), neu: Engine.stat(b, 32, 0), zero: Engine.stat(b, 0, 0), min: Engine.stat(b, 0, -1) }[OPT.tsp] * (OPT.scarf ? 1.5 : 1));
    const mine = (v, nat) => Engine.stats(f.bs, Object.assign({}, t.sp, { spe: v }), nat).spe * (OPT.tw ? 2 : 1), room = 66 - others(['spe']);
    for (let v = 0; v <= Math.min(32, room); v++) if (mine(v, t.nat) > their) return { sp: { spe: v }, txt: tx(`${v} puntos en Velocidad: ${mine(v, t.nat)} contra ${their} de ${tm.es}.`, `${v} points in Speed: ${mine(v, t.nat)} against ${tm.es}'s ${their}.`) };
    const alt = NATS.filter(n => natUp(n, 'spe'));
    for (let v = 0; v <= Math.min(32, room); v++) { const n = alt.find(n => mine(v, n) > their); if (n) return { sp: { spe: v }, nat: n, txt: tx(`Con tu naturaleza no llegas (máximo ${mine(Math.min(32, room), t.nat)} contra ${their}). Con naturaleza ${natEs(n)} y ${v} puntos en Velocidad sí: ${mine(v, n)}.`, `With your nature you can't (at most ${mine(Math.min(32, room), t.nat)} against ${their}). With a ${natEs(n)} nature and ${v} points in Speed you can: ${mine(v, n)}.`) }; }
    return { msg: tx(`No llegas ni con 32 puntos y naturaleza de Velocidad: ${tm.es} va a ${their}.`, `You can't outspeed it even with 32 points and a Speed nature: ${tm.es} runs ${their}.`) };
  }
  if (OPT.goal === 'def') {
    const mv = OPT.mv; if (!mv || !D.moves[mv]) return { msg: tx('Elige el ataque del rival.', 'Pick the opponent\'s attack.') };
    const phys = D.moves[mv].c === 'P', k = phys ? 'def' : 'spd', A = Object.assign({}, tSet, { sp: { [phys ? 'atk' : 'spa']: 32 } });
    const room = 66 - others(['hp', k]); let best = null;
    for (let tot = 0; tot <= Math.min(64, room) && !best; tot++) for (let hp = Math.min(32, tot); hp >= Math.max(0, tot - 32); hp--) {
      const B = Object.assign({}, t, { sp: Object.assign({}, t.sp, { hp, [k]: tot - hp }), boost: 0, status: '', hp: 100 }); const r = dmg(A, B, mv, true); if (r.error) return { msg: r.error };
      if (r.max < r.hp) { best = { hp, d: tot - hp, r }; break; } }
    const atkTxt = tx(`${tm.es} con ${itEs(A.it)}, ${natEs(A.nat)} y 32 en ${stN(phys ? 'atk' : 'spa')}`, `${tm.es} with ${itEs(A.it)}, ${natEs(A.nat)} and 32 in ${stN(phys ? 'atk' : 'spa')}`);
    if (!best) return { msg: tx(`No aguantas ${mvEs(mv)} de ${atkTxt} ni con todos tus puntos libres en PS y ${stN(k)} (${room} sin tocar el resto).`, `You don't survive ${mvEs(mv)} from ${atkTxt} even with all your free points in HP and ${stN(k)} (${room} without touching the rest).`) };
    return { sp: { hp: best.hp, [k]: best.d }, txt: tx(`${best.hp} en PS y ${best.d} en ${stN(k)}: aguantas siempre ${mvEs(mv)} de ${atkTxt} (como mucho ${best.r.max} de ${best.r.hp} PS).`, `${best.hp} in HP and ${best.d} in ${stN(k)}: you always survive ${mvEs(mv)} from ${atkTxt} (at most ${best.r.max} of ${best.r.hp} HP).`) };
  }
  const mv = OPT.mv; if (!mv || !D.moves[mv]) return { msg: tx('Elige tu ataque.', 'Pick your attack.') };
  const phys = D.moves[mv].c === 'P', k = phys ? 'atk' : 'spa', room = 66 - others([k]);
  const B = Object.assign({}, tSet, { sp: OPT.bulk === 'hp' ? { hp: 32 } : OPT.bulk === 'both' ? { hp: 32, [phys ? 'def' : 'spd']: 32 } : {} });
  const bulkTxt = tx({ none: 'sin puntos de volumen', hp: 'con 32 en PS', both: `con 32 en PS y 32 en ${stN(phys ? 'def' : 'spd')}` }[OPT.bulk], { none: 'with no bulk points', hp: 'with 32 in HP', both: `with 32 in HP and 32 in ${stN(phys ? 'def' : 'spd')}` }[OPT.bulk]);
  for (let v = 0; v <= Math.min(32, room); v++) { const A = Object.assign({}, t, { sp: Object.assign({}, t.sp, { [k]: v }), boost: 0, status: '', hp: 100 }); const r = dmg(A, B, mv); if (r.error) return { msg: r.error };
    if (r.min >= r.hp) return { sp: { [k]: v }, txt: tx(`${v} en ${stN(k)}: ${mvEs(mv)} debilita siempre de un golpe a ${tm.es} ${bulkTxt} (${r.min}-${r.max} de ${r.hp} PS).`, `${v} in ${stN(k)}: ${mvEs(mv)} always OHKOs ${tm.es} ${bulkTxt} (${r.min}-${r.max} of ${r.hp} HP).`) }; }
  const A = Object.assign({}, t, { sp: Object.assign({}, t.sp, { [k]: Math.min(32, room) }), boost: 0, status: '', hp: 100 }), r = dmg(A, B, mv);
  return { msg: tx(`${mvEs(mv)} no debilita seguro de un golpe a ${tm.es} ${bulkTxt}, ni con ${Math.min(32, room)} puntos: ${r.min}-${r.max} de ${r.hp} PS${r.ohko > 0 ? `, ${Math.round(r.ohko * 16)} de 16 tiradas lo debilitan` : ''}.`, `${mvEs(mv)} doesn't always OHKO ${tm.es} ${bulkTxt}, even with ${Math.min(32, room)} points: ${r.min}-${r.max} of ${r.hp} HP${r.ohko > 0 ? `, ${Math.round(r.ohko * 16)} of 16 rolls KO` : ''}.`) };
}
// several goals at once: the fewest points in each stat that meet every saved goal
const goalsOf = t => (t.goals || []).filter(g => g.for === t.id);
const goalLabel = g => { const who = mon(g.tgt).es, en = I18N.lang === 'en'; return g.goal === 'spe' ? (en ? `Outspeed ${who}` : `Superar a ${who}`) : g.goal === 'def' ? (en ? `Survive ${mvEs(g.mv)} from ${who}` : `Aguantar ${mvEs(g.mv)} de ${who}`) : (en ? `KO ${who} with ${mvEs(g.mv)}` : `KO a ${who} con ${mvEs(g.mv)}`); };
function solveGoals(t) {
  const G = goalsOf(t), f = formOf(t), sp = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, fail = [], defs = [];
  const me = x => Object.assign({}, t, { sp: Object.assign({}, t.sp, x), boost: 0, status: '', hp: 100 });
  for (const g of G) {
    const tSet = setSide(g.tgt), tf = sideForm(tSet);
    if (g.goal === 'spe') { const their = Math.floor({ max: Engine.stat(tf.bs[5], 32, 1), neu: Engine.stat(tf.bs[5], 32, 0), zero: Engine.stat(tf.bs[5], 0, 0), min: Engine.stat(tf.bs[5], 0, -1) }[g.tsp] * (g.scarf ? 1.5 : 1));
      let v = 0; while (v <= 32 && Engine.stats(f.bs, Object.assign({}, t.sp, { spe: v }), t.nat).spe * (g.tw ? 2 : 1) <= their) v++; if (v > 32) fail.push(g); else sp.spe = Math.max(sp.spe, v); }
    else if (g.goal === 'ko') { const k = D.moves[g.mv].c === 'P' ? 'atk' : 'spa', phys = k === 'atk', B = Object.assign({}, tSet, { sp: g.bulk === 'hp' ? { hp: 32 } : g.bulk === 'both' ? { hp: 32, [phys ? 'def' : 'spd']: 32 } : {} });
      let v = 0; for (; v <= 32; v++) { const r = dmg(me({ [k]: v }), B, g.mv); if (!r.error && r.min >= r.hp) break; } if (v > 32) fail.push(g); else sp[k] = Math.max(sp[k], v); }
    else { const k = D.moves[g.mv].c === 'P' ? 'def' : 'spd', A = Object.assign({}, tSet, { sp: { [k === 'def' ? 'atk' : 'spa']: 32 } });
      const need = []; for (let hp = 0; hp <= 32; hp++) { let lo = 0, hi = 33; while (lo < hi) { const mid = (lo + hi) >> 1, r = dmg(A, me({ hp, [k]: mid }), g.mv, true); if (!r.error && r.max < r.hp) hi = mid; else lo = mid + 1; } need.push(lo); }
      if (need[32] > 32) fail.push(g); else defs.push({ k, need }); }
  }
  let best = null;
  for (let hp = 0; hp <= 32; hp++) { const d = { def: 0, spd: 0 }; defs.forEach(x => { d[x.k] = Math.max(d[x.k], x.need[hp]); }); if (d.def > 32 || d.spd > 32) continue; const tot = hp + d.def + d.spd; if (!best || tot < best.tot) best = { hp, def: d.def, spd: d.spd, tot }; }
  Object.assign(sp, { hp: best.hp, def: best.def, spd: best.spd });
  return { sp, fail, free: 66 - spSum(sp) };
}
function goalsHtml(t) {
  const G = goalsOf(t); if (!G.length) return '';
  const R = solveGoals(t), en = I18N.lang === 'en', pts = SK.map((k, j) => `${R.sp[k]} ${I18N.t(SKES[j])}`).filter((x, j) => R.sp[SK[j]]).join(' / ') || '—';
  const ok = !R.fail.length && R.free >= 0;
  return `<div class="card" id="optGoals" style="display:grid;gap:6px"><b class="small">Tus objetivos</b>${G.map((g, i) => `<div class="lbl" style="flex-wrap:nowrap"><span class="small" data-noi18n>${R.fail.includes(g) ? '✗ ' : '✓ '}${esc(goalLabel(g))}</span><button type="button" data-gdel="${i}" aria-label="Quitar objetivo" style="min-height:32px">✕</button></div>`).join('')}
    <p style="margin:0" data-noi18n><b>${esc(pts)}</b></p>
    <p class="small mut" style="margin:0" data-noi18n>${R.fail.length ? (en ? 'The goals marked ✗ cannot be met with your nature and set.' : 'Los objetivos con ✗ no se pueden cumplir con tu naturaleza y tu set.') : R.free < 0 ? (en ? `All together they need ${66 - R.free} points and you only have 66: drop one.` : `Todos juntos piden ${66 - R.free} puntos y solo tienes 66: quita alguno.`) : (en ? `${R.free} points left to spend as you like.` : `Te sobran ${R.free} puntos para repartir a tu gusto.`)}</p>
    ${ok ? '<button type="button" id="goalsApply" class="pri">Aplicar este reparto</button>' : ''}</div>`;
}
function renderOpt() {
  const t = S.team[OPT.i], dlg = $('#optDlg'), T = mon(OPT.tgt) ? OPT.tgt : '', goal = OPT.goal;
  const mvOpts = goal === 'def' ? (T ? setSide(T).mvs : []) : goal === 'ko' ? dmgMoves(t.mv || []) : [];
  if (mvOpts.length && !mvOpts.includes(OPT.mv)) {   // default: the move that hurts most
    const me = Object.assign({}, t, { boost: 0, status: '', hp: 100 }), foe = T ? setSide(T) : null; let bv = -1; OPT.mv = mvOpts[0];
    if (foe) mvOpts.forEach(m => { const ph = D.moves[m].c === 'P', r = goal === 'def' ? dmg(Object.assign({}, foe, { sp: { [ph ? 'atk' : 'spa']: 32 } }), me, m, true) : dmg(me, foe, m); if (!r.error && r.max / r.hp > bv) { bv = r.max / r.hp; OPT.mv = m; } }); }
  const R = optRun();
  dlg.innerHTML = `<form method="dialog" style="display:grid;gap:10px;min-width:min(520px,86vw)"><div class="lbl" style="flex-wrap:nowrap;gap:8px"><h3 style="margin:0;font-size:18px">Optimizar puntos · ${esc(mon(t.id).es)}</h3><button value="x" aria-label="Cerrar" style="flex:none">✕</button></div>
    <div class="seg" role="group" aria-label="Objetivo">${[['spe', 'Ser más rápido'], ['def', 'Aguantar un golpe'], ['ko', 'Asegurar un KO']].map(([v, l]) => `<button type="button" data-og="${v}" aria-pressed="${goal === v}">${l}</button>`).join('')}</div>
    <label>${goal === 'ko' ? 'Rival al que quieres debilitar' : goal === 'def' ? 'Rival que te ataca' : 'Rival al que quieres superar'}<input list="dlm" id="optT" value="${esc(T ? mon(T).es : '')}" placeholder="p. ej. Garchomp"></label>
    ${goal === 'spe' ? `<label>Su velocidad<select id="optTsp">${[['max', 'Máxima (32 puntos y naturaleza de Velocidad)'], ['neu', '32 puntos, naturaleza neutra'], ['zero', 'Sin puntos'], ['min', 'Mínima (Espacio Raro)']].map(([v, l]) => `<option value="${v}"${OPT.tsp === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="small"><input type="checkbox" id="optScarf"${OPT.scarf ? ' checked' : ''}> Lleva Pañuelo Elección</label><label class="small"><input type="checkbox" id="optTw"${OPT.tw ? ' checked' : ''}> Con tu Viento Afín</label>` : ''}
    ${goal !== 'spe' ? `<label>${goal === 'def' ? 'Su ataque' : 'Tu ataque'}<select id="optMv">${mvOpts.map(m => `<option value="${m}"${m === OPT.mv ? ' selected' : ''}>${esc(mvEs(m))}</option>`).join('') || '<option value="">—</option>'}</select></label>` : ''}
    ${goal === 'ko' ? `<label>Su volumen<select id="optBulk">${[['none', 'Sin puntos de volumen'], ['hp', '32 en PS'], ['both', '32 en PS y 32 en la defensa que golpeas']].map(([v, l]) => `<option value="${v}"${OPT.bulk === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
    <div class="card" id="optOut"><p style="margin:0" data-noi18n>${esc(R.txt || R.msg)}</p>${R.sp ? `<p class="small mut" style="margin:6px 0 0">Los demás puntos no cambian. ${goal === 'spe' ? '' : 'El rival lleva su objeto, habilidad y naturaleza más usados.'}</p>` : ''}</div>
    ${R.sp ? `<button type="button" class="pri" id="optApply">Aplicar a ${esc(mon(t.id).es)}</button>` : ''}
    ${T && (goal === 'spe' || OPT.mv) ? '<button type="button" id="goalAdd">Añadir a mis objetivos</button>' : ''}${goalsHtml(t)}</form>`;
  OPT.res = R;
}
function openOpt(i) { OPT.i = i; const dlg = $('#optDlg'); renderOpt(); if (!dlg.open) dlg.showModal(); }
/* ---------- my team ---------- */
const sixKey = mons => mons.map(x => x.id).sort().join(',');
function renderMyCode() {
  const b = $('#myCode'); b.hidden = !S.code; b.textContent = 'Copiar código ' + (S.code || '');
  if (document.activeElement !== $('#myCodeIn')) $('#myCodeIn').value = S.code || '';
  const k = S.team.length === 6 ? sixKey(S.team) : '', hit = k && !S.code ? [...(D.replicas || []), ...D.teams.filter(t => t.code)].find(t => sixKey(t.mons) === k) : null;
  $('#myCodeHelp').innerHTML = hit ? `Tus seis coinciden con el equipo réplica de <b>${esc(hit.player)}</b>: <button data-usecode="${esc(hit.code)}">Usar ${esc(hit.code)}</button> (comprueba objetos y movimientos al cargarlo).`
    : S.code ? 'En Champions: «Equipos réplica» → introducir código. Pásaselo a quien quieras que juegue tu equipo.'
    : 'Solo sirve para tener a mano el código de tu equipo: en Champions, guarda el equipo como réplica, pega aquí el código que te da el juego y podrás copiarlo y compartirlo cuando quieras. Si cargas un equipo del meta que tenga código, se rellena solo.';
}
// Speed tiers: my team vs the 30 most used. Modifiers follow Showdown: stage drop floors stat/1.5,
// Tailwind/Choice Scarf chain in 4096ths with pokeRound, paralysis floors x0.5 last.
const SPMODS = [['', 'Normal'], ['tw', 'Viento Afín (×2)'], ['scarf', 'Pañuelo Elección (×1,5)'], ['twscarf', 'Viento Afín y Pañuelo (×3)'], ['m1', '−1 Vel. (Tumba Rocas, Viento Hielo, Electrotela)'], ['par', 'Parálisis (×0,5)']];
function speedMod(v, mode, scarf) {
  if (mode === 'm1') v = Math.floor(v * 2 / 3);
  const ch = []; if (mode === 'tw' || mode === 'twscarf') ch.push(8192); if (scarf || mode === 'scarf' || mode === 'twscarf') ch.push(6144);
  if (ch.length) { const m = ch.reduce((a, x) => (a * x + 2048) >> 12, 4096); v = Math.floor((v * m + 2047) / 4096); }
  if (mode === 'par') v = Math.floor(v / 2);
  return v;
}
function renderSpeed() {
  const on = S.helper; $('#spdOn').hidden = !on; $('#spdOff').hidden = on; if (!on) return;
  const P = S.spd || (S.spd = { me:'', op:'', tr:false });
  [['#spMe', P.me], ['#spOp', P.op]].forEach(([q, v]) => { const e = $(q); if (!e.options.length) e.innerHTML = SPMODS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join(''); e.value = v; });
  $('#spTR').checked = P.tr;
  const rows = [];
  S.team.forEach(t => { const f = formOf(t); if (!f) return; const scarf = t.it === 'choicescarf'; const base = statsOf(t).spe;
    rows.push({ me:true, id:(megaForItem(t.id, t.it) || {}).id || t.id, nm:f.es, v:speedMod(base, P.me, scarf), sub:['Tu equipo', natEs(t.nat || 'hardy'), (t.sp.spe || 0) + ' pts'].concat(scarf ? [itEs('choicescarf')] : []) }); });
  const meta = topIds().slice(0, 30).map(id => { const set = D.sets[id] || {}, mg = set.mega ? megaById(set.mega) : null, f = mg || mon(id), b = f.bs[5];
    const hi = speedMod(P.tr ? Engine.stat(b, 0, -1) : Engine.stat(b, 32, 1), P.op), alt = speedMod(P.tr ? Engine.stat(b, 0, 0) : Engine.stat(b, 32, 0), P.op);
    return { me:false, id:f.id, nm:f.es, v:hi, alt, sub:['Base ' + b, (P.tr ? 'neutra con 0 pts ' : 'neutra ') + alt].concat(set.nat ? [`más usada: ${natEs(set.nat[0])} ${set.nat[1]} %`] : []) }; });
  const all = rows.concat(meta).sort((a, b) => P.tr ? a.v - b.v || b.me - a.me : b.v - a.v || b.me - a.me);
  const vals = new Set(meta.map(r => r.v));
  $('#ladder').innerHTML = all.map(r => `<li class="${r.me ? 'me' : ''}${r.me && vals.has(r.v) ? ' tie' : ''}"${r.me ? ' data-me' : ''}><b class="v">${r.v}</b>${spr(r.id, 32)}<span class="nm">${esc(r.nm)}<small>${r.sub.concat(r.me && vals.has(r.v) ? ['empate de velocidad'] : []).map(x => `<span>${esc(x)}</span>`).join(' · ')}</small></span></li>`).join('');
  $('#spdSum').innerHTML = !rows.length ? 'Añade tu equipo arriba para verlo en la escalera.'
    : rows.map(r => `<span><b>${esc(r.nm)}</b> <span>${P.tr ? 'se mueve antes que' : 'adelanta a'} ${meta.filter(m => P.tr ? r.v < m.v : r.v > m.v).length} de 30</span></span>`).join(' · ') + `<span class="mut" style="display:block">${P.tr ? 'En Espacio Raro, contra su velocidad mínima (0 puntos y naturaleza que la baja).' : 'Contra su velocidad máxima.'}</span>`;
}
// Speeds vs this opponent: my six vs their six. Exact when their pasted sheet has points;
// otherwise their max (32 pts, +Spe nature) and, in Trick Room, their min (0 pts, -Spe nature).
function oppSpeed(o, tr) {
  const mg = oMega(o) ? megaById(oMega(o)) : null, f = mg || mon(o.id), b = f.bs[5], h = o.sheet;
  if (h && Object.keys(h.sp || {}).length) { const v = Engine.stats(f.bs, h.sp, h.nat).spe; return { f, b, v, exact:true, scarf: h.it === 'choicescarf' }; }
  const set = D.sets[o.id] || {};
  return { f, b, v: tr ? Engine.stat(b, 0, -1) : Engine.stat(b, 32, 1), alt: Engine.stat(b, tr ? 0 : 32, 0), exact:false, scarf: h ? h.it === 'choicescarf' : false, maybeScarf: !h && set.it && set.it[0] === 'choicescarf' ? set.it[1] : 0, nat: set.nat };
}
function renderOppSpeed() {
  const box = $('#ovsD'); if (!box) return; box.hidden = !S.opp.length || !S.team.length; if (box.hidden) return;
  const P = S.ovs || (S.ovs = { me:'', op:'', tr:false });
  [['#ovMe', P.me], ['#ovOp', P.op]].forEach(([q, v]) => { const e = $(q); if (!e.options.length) e.innerHTML = SPMODS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join(''); e.value = v; });
  $('#ovTR').checked = P.tr;
  const mine = S.team.map(t => { const f = formOf(t); if (!f) return null; const scarf = t.it === 'choicescarf';
    return { me:true, id:(megaForItem(t.id, t.it) || {}).id || t.id, nm:f.es, v:speedMod(statsOf(t).spe, P.me, scarf), sub:[natEs(t.nat || 'hardy'), (t.sp.spe || 0) + ' pts'].concat(scarf ? [itEs('choicescarf')] : []) }; }).filter(Boolean);
  const theirs = S.opp.map(o => { const r = oppSpeed(o, P.tr), sub = ['Base ' + r.b];
    if (r.exact) sub.push('su hoja: exacta'); else { sub.push((P.tr ? 'neutra con 0 pts ' : 'neutra ') + speedMod(r.alt, P.op, r.scarf)); if (r.nat) sub.push(`más usada: ${natEs(r.nat[0])} ${r.nat[1]} %`); }
    if (r.scarf) sub.push(itEs('choicescarf')); else if (r.maybeScarf) sub.push(`con ${itEs('choicescarf')} (${r.maybeScarf} %): ${speedMod(r.v, P.op, true)}`);
    return { me:false, id:r.f.id, nm:r.f.es, v:speedMod(r.v, P.op, r.scarf), sub }; });
  const all = mine.concat(theirs).sort((a, b) => P.tr ? a.v - b.v || b.me - a.me : b.v - a.v || b.me - a.me);
  const vals = new Set(theirs.map(r => r.v));
  $('#ovLadder').innerHTML = all.map(r => `<li class="${r.me ? 'me' : ''}${r.me && vals.has(r.v) ? ' tie' : ''}"${r.me ? ' data-me' : ' data-op'}><b class="v">${r.v}</b>${spr(r.id, 32)}<span class="nm">${esc(r.nm)}<small>${[r.me ? 'Tu equipo' : 'Rival'].concat(r.sub, r.me && vals.has(r.v) ? ['empate de velocidad'] : []).map(x => `<span>${esc(x)}</span>`).join(' · ')}</small></span></li>`).join('');
  const n = theirs.length;
  $('#ovSum').innerHTML = mine.map(r => `<span><b>${esc(r.nm)}</b> <span>${P.tr ? 'se mueve antes que' : 'adelanta a'} ${theirs.filter(m => P.tr ? r.v < m.v : r.v > m.v).length} de ${n}</span></span>`).join(' · ')
    + `<span class="mut" style="display:block">${P.tr ? 'En Espacio Raro, sin hoja con puntos, contra su velocidad mínima (0 puntos y naturaleza que la baja).' : 'Sin hoja con puntos, contra su velocidad máxima.'}</span>`;
}
// Damage sheet: best attack of each attacker vs each defender (neutral field, spread moves ×0.75), from the app's own calc.
function dmgBest(A, B) {
  let best = null;
  for (const mv of A.mv) { const M = D.moves[mv]; if (!M || M.c === 'S') continue;
    let r; try { r = ChampCalc.damage(calcSide(A, true), calcSide(B, false), { name: M.n, bp: M.p || undefined, type: M.t, cat: M.c === 'P' ? 'Physical' : 'Special' }, { spread: ['allAdjacentFoes','allAdjacent'].includes(M.tg) || undefined }); } catch (e) { continue; }
    if (r && !r.error && (!best || r.pmax > best.r.pmax)) best = { mv, r }; }
  return best;
}
const koHits = t => !t ? 0 : /OHKO/.test(t) ? 1 : /2HKO/.test(t) ? 2 : 0;
function renderDmgSheet() {
  const box = $('#dmgD'); if (!box) return; box.hidden = !S.opp.length || !S.team.length || !window.ChampCalc; if (box.hidden || !box.open) return;
  const rev = S.dmgDir === 'op'; $('#dmgDir').value = rev ? 'op' : 'me';
  const me = S.team.map((t, i) => ({ i, s: sideFromTeam(i) })), op = S.opp.map((o, j) => ({ j, s: sideFromOpp(j) }));
  const pic = s => spr(s.mega && megaForItem(s.id, s.it) ? megaForItem(s.id, s.it).id : s.id, 34);
  const rowsL = rev ? op : me, colsL = rev ? me : op; let k1 = 0, k2 = 0;
  const fl = x => Math.floor(x).toLocaleString(I18N.lang === 'en' ? 'en-GB' : 'es-ES');
  const head = `<tr><th class="small mut">${rev ? 'Rival →' : 'Tú →'}</th>${colsL.map(c => `<th>${pic(c.s)}</th>`).join('')}</tr>`;
  const rows = rowsL.map(a => `<tr><th>${pic(a.s)}</th>${colsL.map(d => { const b = dmgBest(a.s, d.s), i = rev ? d.i : a.i, j = rev ? a.j : d.j;
    if (!b) return `<td class="mut">–</td>`; const h = koHits(b.r.ko); if (h === 1) k1++; else if (h === 2) k2++;
    const tip = `${mon(a.s.id).es} · ${mvEs(b.mv)} → ${mon(d.s.id).es}: ${fl(b.r.pmin)}-${fl(b.r.pmax)} % · ${koEs(b.r.ko)}`;
    return `<td class="${h === 1 ? 'k1' : h === 2 ? 'k2' : ''}" data-tocalc="${i},${j}${rev ? ',r' : ''}" tabindex="0" title="${esc(tip)}" aria-label="${esc(tip)}"><b>${fl(b.r.pmax)}%</b>${h ? 'KO' + h : ''}<span class="small mut" style="display:block">${esc(mvEs(b.mv))}</span></td>`; }).join('')}</tr>`).join('');
  $('#dmgSheet').innerHTML = `<table class="mx dm${rev ? ' op' : ''}">${head}${rows}</table>`;
  const n = rowsL.length * colsL.length;
  $('#dmgSum').innerHTML = `<b>${rev ? 'Sus golpes' : 'Tus golpes'}</b>: <span>${k1} KO de un golpe y ${k2} de dos, de ${n} cruces.</span>` + (S.opp.some(o => !o.sheet) ? ' <span class="mut">Sin su hoja, uso sus sets y repartos más habituales.</span>' : '');
}
function renderTeam() {
  renderMyCode(); renderSpeed();
  const ilist = Object.values(D.items).map(n => `<option value="${esc(n)}">`).join(''), vlist = Object.values(D.moves).filter(m => !m.n.startsWith('STAB')).map(m => `<option value="${esc(m.es)}">`).join('');
  if (!$('#dlm')) document.body.insertAdjacentHTML('beforeend', `<datalist id="dlm">${D.mons.map(m => `<option value="${esc(m.es)}">`).join('')}</datalist><datalist id="dli">${ilist}</datalist><datalist id="dlv">${vlist}</datalist>`);
  $('#arena').hidden = !S.team.length;
  $('#arena').innerHTML = S.team.map((t, i) => `<button data-arena="${i}" title="${esc((mon(t.id) || {}).es || '')}">${tspr(t, 96)}<span class="nm">${esc((mon(t.id) || {}).es || '')}</span></button>`).join('');
  if (!S.team.length) { $('#team').innerHTML = `<div class="empty" style="grid-column:1/-1"><p style="margin:0 0 10px">Aún no tienes equipo. Carga uno de los equipos reales del meta y cámbialo a tu gusto, o pega el tuyo arriba.</p><button class="pri" data-goto="teams">Ver equipos del meta</button></div>`; return; }
  $('#team').innerHTML = S.team.map((t, i) => { const m = mon(t.id) || D.mons[0], f = formOf(t), st = statsOf(t), left = 66 - spSum(t.sp);
    return `<div class="card ed6"><div class="h">${tspr(t, 56)}<div style="flex:1"><label>Pokémon<input list="dlm" data-t="${i}" data-f="id" value="${esc(m.es)}"></label></div></div>
      <div class="chips">${f.ty.map(tyChip).join('')}${f !== m ? '<span class="pill" style="background:var(--fill);color:#fff">Mega</span>' : ''}</div>
      <div class="mv4"><label>Objeto<input list="dli" data-t="${i}" data-f="it" value="${esc(itEs(t.it))}"></label>
      <label>Habilidad<select data-t="${i}" data-f="ab">${m.ab.map(a => `<option value="${a}"${a === t.ab ? ' selected' : ''}>${esc(abEs(a))}</option>`).join('')}</select></label>
      <label>Naturaleza<select data-t="${i}" data-f="nat">${NATS.map(n => `<option value="${n}"${n === t.nat ? ' selected' : ''}>${esc(natEs(n))}</option>`).join('')}</select></label><span></span></div>
      <div class="sp6">${SK.map((k, j) => `<label>${SKES[j]}<input type="number" inputmode="numeric" min="0" max="32" data-t="${i}" data-f="sp" data-k="${k}" value="${t.sp[k] || 0}"></label>`).join('')}</div>
      <div class="left${left < 0 || SK.some(k => (t.sp[k] || 0) > 32) ? ' badl' : ''}">Puntos libres: ${left} de 66 <button data-opt="${i}" style="min-height:32px;margin-inline-start:8px">Optimizar puntos</button></div>
      <div class="stl">${SK.map((k, j) => `<span>${SKES[j]}<b>${st[k]}</b></span>`).join('')}</div>
      <div class="mv4">${[0,1,2,3].map(k => `<label>Movimiento ${k+1}<input list="dlv" data-t="${i}" data-f="mv" data-k="${k}" value="${esc(t.mv[k] ? mvEs(t.mv[k]) : '')}"></label>`).join('')}</div></div>`; }).join('');
}
// Species from a paste name: base forms, and Mega forms as Showdown/pokepast write them ("Charizard-Mega-Y", "Mega Charizard Y").
function pasteSpecies(nm) {
  const m = findMon(nm); if (m) return { m, mega:null };
  const n = norm(nm), mg = D.megas.find(x => x.id === n || norm(x.en) === n || norm(x.es) === n); if (!mg) return null;
  const base = D.mons.find(x => (megaForItem(x.id, mg.item) || {}).id === mg.id); return base ? { m:base, mega:mg } : null;
}
// A pokepast.es link becomes its text (the site allows cross-origin reads; claude.ai blocks network requests).
async function pasteText(v) {
  const m = v.trim().match(/^(?:https?:\/\/)?pokepast\.es\/([0-9a-f]+)/i); if (!m) return v;
  if (typeof window.claude !== 'undefined') throw new Error('En esta versión no puedo abrir enlaces: abre el pokepaste, copia el texto del equipo y pégalo aquí.');
  try { const r = await fetch(`https://pokepast.es/${m[1]}/raw`); if (!r.ok) throw 0; return await r.text(); }
  catch (e) { throw new Error('No he podido abrir ese pokepaste. Revisa el enlace o pega el texto del equipo.'); }
}
function parsePaste(txt) {
  const blocks = txt.replace(/\r/g, '').trim().split(/\n\s*\n/); const team = [], errs = [];
  for (const b of blocks.slice(0, 6)) { const L = b.split('\n').map(s => s.trim()).filter(Boolean); if (!L.length) continue;
    const head = L[0].replace(/\((M|F)\)/, '').replace(/^.*\((.+)\)\s*@/, '$1 @'); const [nm, it] = head.split('@').map(s => s && s.trim());
    const sp = pasteSpecies(nm.replace(/\s*\(.*\)\s*$/, '')); if (!sp) { errs.push(nm); continue; } const m = sp.m;
    const t = { id:m.id, it: it ? findItem(it) : (sp.mega ? sp.mega.item : ''), ab:m.ab[0], nat:'hardy', sp:{}, mv:[] };
    for (const l of L.slice(1)) {
      if (/^(Ability|Habilidad):/i.test(l)) { const a = norm(l.split(':')[1]); t.ab = m.ab.find(x => x === a || norm(abEs(x)) === a || norm(D.abEn[x] || '') === a) || t.ab; }
      else if (/Nature$|^Naturaleza:/i.test(l)) t.nat = findNat(l.replace(/Nature|Naturaleza:?/i, '')) || 'hardy';
      else if (/^(EVs|SPs|Puntos):/i.test(l)) { l.split(':')[1].split(/[\/·]/).forEach(p => { const mm = p.trim().match(/^(\d+)\s*(\S+)$|^(\S+)\s+(\d+)$/); if (!mm) return; const v = +(mm[1] || mm[4]), lab = norm(mm[2] || mm[3]); const k = { hp:'hp', ps:'hp', atk:'atk', atq:'atk', def:'def', spa:'spa', atesp:'spa', spd:'spd', defesp:'spd', spe:'spe', vel:'spe' }[lab]; if (k) t.sp[k] = v > 32 ? Math.min(32, Math.round(v / 8)) : v; }); }
      else if (/^-/.test(l)) { const mv = findMove(l.slice(1).split('/')[0]); if (mv && t.mv.length < 4) t.mv.push(mv); }
    }
    team.push(t); }
  return { team, errs };
}
