// Coach VGC: damage calculator. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- calculator ---------- */
const NATS = ['hardy','lonely','brave','adamant','naughty','bold','relaxed','impish','lax','timid','hasty','jolly','naive','modest','mild','quiet','rash','calm','gentle','sassy','careful'];
function sideFromTeam(i) { const t = S.team[i]; return { src:'team', id:t.id, it:t.it, ab:t.ab, nat:t.nat || 'hardy', sp:Object.assign({}, t.sp), mv:t.mv.slice(), mega: !!megaForItem(t.id, t.it), boost:0, status:'', hp:100, guess:false }; }
function sideFromOpp(j) {
  const o = S.opp[j], m = mon(o.id), st = D.sets[o.id];
  const src = st ? (o.mega && st.alt && st.alt.mega === o.mega ? st.alt : (st.mega && st.alt && !o.mega ? st.alt : st)) : null;
  const mega = o.mega ? megaById(o.mega) : null; const bs = (mega || m).bs; const phys = bs[1] >= bs[3];
  if (o.sheet) { const h = o.sheet, sp = Object.keys(h.sp || {}).length ? Object.assign({}, h.sp) : sheetSpread(o.id, h, phys); return { src:'opp', id:o.id, it:h.it, ab: mega ? mega.ab[0] : h.ab, nat: h.nat !== 'hardy' ? h.nat : (phys ? 'adamant' : 'modest'), sp, mv:h.mv.filter(x => D.moves[x]), mega: !!mega, boost:0, status:'', hp:100, guess: !Object.keys(h.sp || {}).length }; }
  const real = D.teams.flatMap(t => t.mons).find(x => x.id === o.id && (!mega || x.it === mega.item));
  const mv = src ? src.mv.filter(([, p]) => p >= 25).map(([x]) => x).filter(x => D.moves[x]) : Object.keys(D.moves).filter(k => m.ty.includes(D.moves[k].t) && D.moves[k].p >= 80 && !k.startsWith('__')).slice(0, 4);
  return { src:'opp', id:o.id, it: mega ? mega.item : (real ? real.it : src ? src.it[0] : ''), ab: mega ? mega.ab[0] : (src ? src.ab[0] : m.ab[0]), nat: real ? real.nat : (src && src.nat ? src.nat[0] : phys ? 'adamant' : 'modest'), sp: real ? Object.assign({}, real.sp) : (phys ? { hp:2, atk:32, spe:32 } : { hp:2, spa:32, spe:32 }), mv, mega: !!mega, boost:0, status:'', hp:100, guess:true };
}
// open team sheets show no points: use a real team's spread for the same set, else read the nature (Calm/Bold… = bulky)
const NAT_UP = { bold:'def', impish:'def', lax:'def', relaxed:'def', calm:'spd', careful:'spd', gentle:'spd', sassy:'spd' };
function sheetSpread(id, h, phys) {
  const all = D.teams.flatMap(t => t.mons).filter(x => x.id === id && x.sp), r = all.find(x => x.it === h.it && x.nat === h.nat) || all.find(x => x.nat === h.nat) || (NAT_UP[h.nat] ? null : all.find(x => x.it === h.it));
  if (r) return Object.assign({}, r.sp);
  const up = NAT_UP[h.nat]; if (up) return { hp:32, [up]:32, [phys ? 'atk' : 'spa']:2 };
  return phys ? { hp:2, atk:32, spe:32 } : { hp:2, spa:32, spe:32 };
}
function freeSide(id) { const set = D.sets[id], m = mon(id); return { src:'free', id, it: set ? set.it[0] : '', ab: set ? set.ab[0] : m.ab[0], nat: set && set.nat ? set.nat[0] : 'hardy', sp: m.bs[1] >= m.bs[3] ? { hp:2, atk:32, spe:32 } : { hp:2, spa:32, spe:32 }, mv: set ? set.mv.map(x => x[0]).filter(x => D.moves[x]).slice(0, 4) : [], mega: !!(set && set.mega), boost:0, status:'', hp:100, guess:true }; }
const topIds = () => D.mons.slice().sort((a, b) => usage(b.id) - usage(a.id)).map(m => m.id);
function calcInit() { if (S.calc) return; const t = topIds(); S.calc = { A: S.team.length ? sideFromTeam(0) : freeSide(t[0]), B: S.opp[0] ? sideFromOpp(0) : S.team.length > 1 ? sideFromTeam(1) : freeSide(t[1]), move: null, F: { weather:'', terrain:'', helpingHand:false, reflect:false, lightScreen:false, auroraVeil:false, crit:false, single:false, friendGuard:false } }; }
function sideForm(s) { return s.mega ? (megaForItem(s.id, s.it) || mon(s.id)) : mon(s.id); }
function renderSide(key) {
  const s = S.calc[key], m = mon(s.id), f = sideForm(s), st = Engine.stats(f.bs, s.sp, s.nat), left = 66 - spSum(s.sp);
  const srcOpts = `<option value="">Cargar…</option>${S.team.map((t, i) => `<option value="t${i}">Mi ${esc(mon(t.id).es)}</option>`).join('')}${S.opp.map((o, j) => `<option value="o${j}">Rival: ${esc(mon(o.id).es)}</option>`).join('')}`;
  const abList = (s.mega && megaForItem(s.id, s.it) ? megaForItem(s.id, s.it).ab : m.ab);
  $('#c' + key).innerHTML = `<div class="lbl"><b>${key === 'A' ? 'Atacante' : 'Defensor'}</b><select data-cs="${key}" aria-label="${key === 'A' ? 'Atacante' : 'Defensor'}" style="width:auto">${srcOpts}</select></div>
    <div class="h">${spr(s.mega && megaForItem(s.id, s.it) ? megaForItem(s.id, s.it).id : s.id, 56)}<div style="flex:1;display:grid;gap:4px"><input list="dlm" data-c="${key}" data-cf="id" value="${esc(m.es)}" aria-label="Pokémon"><div class="chips">${f.ty.map(tyChip).join('')}${megaForItem(s.id, s.it) ? `<label class="pill" style="display:flex;color:var(--ink);border:1px solid var(--line)"><input type="checkbox" style="width:auto;min-height:0" data-c="${key}" data-cf="mega"${s.mega ? ' checked' : ''}> Mega</label>` : ''}</div></div></div>
    ${s.guess ? '<p class="small" style="margin:0;color:var(--warn)">Reparto supuesto (las hojas abiertas no publican los puntos): ajústalo si lo sabes.</p>' : ''}
    <div class="mv4"><label>Naturaleza<select data-c="${key}" data-cf="nat">${NATS.map(n => `<option value="${n}"${n === s.nat ? ' selected' : ''}>${esc(natEs(n))}</option>`).join('')}</select></label>
      <label>Objeto<input list="dli" data-c="${key}" data-cf="it" value="${esc(itEs(s.it))}"></label>
      <label>Habilidad<select data-c="${key}" data-cf="ab">${abList.map(a => `<option value="${a}"${a === s.ab ? ' selected' : ''}>${esc(abEs(a))}</option>`).join('')}</select></label>
      <label>${key === 'A' ? 'Cambios Atq/AtEsp' : 'Cambios Def/DefEsp'}<select data-c="${key}" data-cf="boost">${[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map(b => `<option value="${b}"${b === s.boost ? ' selected' : ''}>${b > 0 ? '+' + b : b}</option>`).join('')}</select></label>
      <label>Estado<select data-c="${key}" data-cf="status"><option value="">Sano</option><option value="brn"${s.status === 'brn' ? ' selected' : ''}>Quemado</option><option value="psn"${s.status === 'psn' ? ' selected' : ''}>Envenenado</option><option value="par"${s.status === 'par' ? ' selected' : ''}>Paralizado</option></select></label>
      <label>PS actuales %<input type="number" min="1" max="100" data-c="${key}" data-cf="hp" value="${s.hp}"></label></div>
    <div class="sp6">${SK.map((k, i) => `<label>${SKES[i]}<input type="number" inputmode="numeric" min="0" max="32" data-c="${key}" data-cf="sp" data-k="${k}" value="${s.sp[k] || 0}"></label>`).join('')}</div>
    <div class="left${left < 0 ? ' badl' : ''}">Puntos libres: ${left} de 66</div>
    <div class="stl">${SK.map((k, i) => `<span>${SKES[i]}<b>${st[k]}</b></span>`).join('')}</div>`;
}
function renderCalc() {
  if (!S.helper) return; calcInit();
  renderSide('A'); renderSide('B');
  const A = S.calc.A; const mvs = A.mv.filter(x => D.moves[x] && D.moves[x].c !== 'S');
  autoField();
  if (!S.calc.move || !mvs.includes(S.calc.move) && !S.calc.manual) S.calc.move = bestMove(mvs) || mvs[0] || null;
  const others = Object.keys(D.moves).filter(k => !k.startsWith('__') && D.moves[k].c !== 'S' && !mvs.includes(k)).sort((a, b) => mvEs(a).localeCompare(mvEs(b), 'es'));
  $('#cMove').innerHTML = `<optgroup label="Sus movimientos">${mvs.map(k => `<option value="${k}"${k === S.calc.move ? ' selected' : ''}>${esc(mvEs(k))} · ${TYES[D.moves[k].t]} · ${D.moves[k].p || 'var.'}</option>`).join('')}</optgroup><optgroup label="Otros">${others.map(k => `<option value="${k}"${k === S.calc.move ? ' selected' : ''}>${esc(mvEs(k))}</option>`).join('')}</optgroup>`;
  const F = S.calc.F;
  const ck = (k, t) => `<label><input type="checkbox" data-cff="${k}"${F[k] ? ' checked' : ''}> ${t}</label>`;
  $('#cField').innerHTML = `<label>Clima<select data-cff="weather" style="min-height:36px"><option value="">Ninguno</option>${[['Sun','Sol'],['Rain','Lluvia'],['Sand','Arena'],['Snow','Nieve']].map(([v, t]) => `<option value="${v}"${F.weather === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>Campo<select data-cff="terrain" style="min-height:36px"><option value="">Ninguno</option>${[['Grassy','Hierba'],['Psychic','Psíquico'],['Electric','Eléctrico'],['Misty','Niebla']].map(([v, t]) => `<option value="${v}"${F.terrain === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    ${ck('helpingHand','Refuerzo')}${ck('crit','Crítico')}${ck('reflect','Reflejo')}${ck('lightScreen','Pantalla de Luz')}${ck('auroraVeil','Velo Aurora')}${ck('friendGuard','Compiescolta')}${ck('single','Solo un objetivo')}`;
  calcRun();
}
function calcOne(mv) { const M = D.moves[mv], F = S.calc.F; const spread = ['allAdjacentFoes','allAdjacent'].includes(M.tg);
  try { return ChampCalc.damage(calcSide(S.calc.A, true), calcSide(S.calc.B, false), { name: M.n, bp: M.p || undefined, type: M.t, cat: M.c === 'P' ? 'Physical' : 'Special' }, { weather:F.weather, terrain:F.terrain, helpingHand:F.helpingHand, reflect:F.reflect, lightScreen:F.lightScreen, auroraVeil:F.auroraVeil, crit:F.crit, friendGuard:F.friendGuard, spread: spread ? !F.single : undefined }); } catch (e) { return { error: String(e) }; } }
function bestMove(mvs) { let b = null, bv = -1; for (const m of mvs) { const r = calcOne(m); if (!r.error && r.max > bv) { bv = r.max; b = m; } } return b; }
function autoField() { const key = S.calc.A.id + S.calc.A.ab + S.calc.B.id + S.calc.B.ab + S.calc.A.mega + S.calc.B.mega; if (S.calc.fieldKey === key) return; S.calc.fieldKey = key;
  const abs = [S.calc.A, S.calc.B].map(s => s.mega && megaForItem(s.id, s.it) ? megaForItem(s.id, s.it).ab[0] : s.ab);
  const W = { drought:'Sun', drizzle:'Rain', sandstream:'Sand', snowwarning:'Snow', megasol:'Sun' }, TT = { grassysurge:'Grassy', psychicsurge:'Psychic', electricsurge:'Electric', mistysurge:'Misty' };
  const w = abs.map(a => W[a]).find(Boolean), t = abs.map(a => TT[a]).find(Boolean); S.calc.F.weather = w || ''; S.calc.F.terrain = t || ''; S.calc.autoNote = (w || t) ? 'Clima/campo puestos por las habilidades; cámbialos si no aplica.' : ''; }
function calcSide(s, isAtk) {
  const f = sideForm(s), m = mon(s.id); const isStone = D.megas.some(x => x.item === s.it);
  const b = Object.assign({}, s.boosts || {}); if (s.boost) { const c = (k, v) => { b[k] = Math.max(-6, Math.min(6, (b[k] || 0) + v)); }; if (isAtk) { c('atk', s.boost); c('spa', s.boost); } else { c('def', s.boost); c('spd', s.boost); } }
  return { name: m.en, bs: f.bs, types: f.ty, ability: s.ab, abilityName: D.abEn[s.ab] || s.ab, item: isStone ? '' : (D.itEn[s.it] || ''), nature: s.nat, sp: s.sp, boosts: b, status: s.status, curHPpct: s.hp };
}
const ordN = n => I18N.lang !== 'en' ? n + '.º' : n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th','st','nd','rd'][n % 10] || 'th');
const koEs = t => !t ? '' : I18N.lang === 'en' ? t : t.replace(/(\d)\.(\d)/g,'$1,$2').replace(/guaranteed OHKO/,'KO seguro de un golpe').replace(/guaranteed (\d)HKO/,'KO seguro en $1 golpes').replace(/([\d.]+)% chance to OHKO/,'$1 % de KO de un golpe').replace(/([\d.]+)% chance to (\d)HKO/,'$1 % de KO en $2 golpes').replace(/possible (\d)HKO/,'KO posible en $1 golpes').replace(/possibly the worst case/,'peor caso').replace(/after ([^,]+)/g,'tras $1').replace(/Grassy Terrain recovery/,'la curación del Campo de Hierba').replace(/Leftovers recovery/,'Restos').replace(/Sitrus Berry recovery/,'Baya Zidra');
function calcRun() {
  const o = $('#cOut'); const mv = S.calc.move; if (!mv || !window.ChampCalc) { o.innerHTML = '<p class="mut">Elige un movimiento de daño.</p>'; return; }
  const M = D.moves[mv]; const F = S.calc.F;
  const spread = ['allAdjacentFoes','allAdjacent'].includes(M.tg);
  const r = calcOne(mv);
  if (r.error) { o.innerHTML = `<p class="mut">No se pudo calcular: ${esc(r.error)}</p>`; return; }
  const fl = x => (Math.floor(x * 10) / 10).toLocaleString(I18N.lang === 'en' ? 'en-GB' : 'es-ES'), cur = 100 * r.cur / r.hp;
  const a = mon(S.calc.A.id).es, d = mon(S.calc.B.id).es;
  const spA = r.atkStats.spe, spB = r.defStats.spe;
  o.innerHTML = `<div class="lbl"><span><b>${esc(a)}</b> · ${esc(mvEs(mv))} → <b>${esc(d)}</b>${spread && !F.single ? ' <span class="small mut">(en área, ×0,75)</span>' : ''}</span><button id="cCopy" style="min-height:36px">Copiar</button></div>
    <div class="big">${fl(r.pmin)}–${fl(r.pmax)} %</div>
    <div class="hp" aria-hidden="true"><i style="width:${Math.max(0, cur - r.pmax)}%"></i><u style="left:${Math.max(0, cur - r.pmax)}%;width:${Math.min(cur, r.pmax - r.pmin)}%"></u></div>
    <div><b>${esc(koEs(r.ko) || 'Sin KO en 4 golpes')}</b> · ${r.min}-${r.max} PS de ${r.cur}/${r.hp}${r.ohko > 0 && r.ohko < 1 ? ` · ${Math.round(r.ohko * 16)} de 16 tiradas debilitan` : ''}</div>
    <div class="small mut">Tiradas: ${r.rolls.join(', ')}</div>
    <div class="small">Velocidad: ${esc(a)} ${spA} · ${esc(d)} ${spB} → ${spA > spB ? esc(a) + ' se mueve antes' : spA < spB ? esc(d) + ' se mueve antes' : 'empate'} (sin Viento Afín ni Espacio Raro)</div>
    ${[S.calc.A, S.calc.B].some(s => (s.mega && megaForItem(s.id, s.it) ? megaForItem(s.id, s.it).ab[0] : s.ab) === 'specialorder') ? '<div class="small" style="color:var(--warn)">La habilidad Special Order no entra en el cálculo: el daño real puede ser distinto.</div>' : ''}${r.approx.length ? `<div class="small" style="color:var(--warn)">Aproximado: ${esc(r.approx.join('; '))}</div>` : ''}${S.calc.autoNote ? `<div class="small mut">${esc(S.calc.autoNote)}</div>` : ''}
    <table class="st"><thead><tr><th>Sus ataques</th><th>Daño</th><th>KO</th></tr></thead><tbody>${S.calc.A.mv.filter(x => D.moves[x] && D.moves[x].c !== 'S').map(x => { const q = calcOne(x); return q.error ? '' : `<tr${x === mv ? ' style="font-weight:700"' : ''}><td><button data-pickmv="${x}" style="min-height:32px;border:0;padding:0;background:none;text-decoration:underline">${esc(mvEs(x))}</button></td><td>${fl(q.pmin)}–${fl(q.pmax)} %</td><td>${esc(koEs(q.ko) || '—')}</td></tr>`; }).join('')}</tbody></table>`;
  $$('[data-pickmv]').forEach(b => b.onclick = () => { S.calc.move = b.dataset.pickmv; S.calc.manual = true; $('#cMove').value = S.calc.move; calcRun(); });
  $('#cCopy').onclick = () => copy(`${a} ${mvEs(mv)} → ${d}: ${fl(r.pmin)}-${fl(r.pmax)} % (${r.min}-${r.max}/${r.hp}) · ${koEs(r.ko)}`);
}
