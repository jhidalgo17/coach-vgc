// Coach VGC: game sheet, backup, tournament notebook. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- game sheet: my team + a plan for each opponent (print / PDF) ---------- */
const sixK = ids => ids.slice().sort().join(',');
const oppOf = mons => mons.map(m => { const id = m.id || m, it = m.it || '', mg = it ? megaForItem(id, it) : null, s = D.sets[id], mega = 'mega' in Object(m) ? m.mega : mg ? mg.id : !it && s && s.mega ? s.mega : null; return { id, mega, flags: Engine.oppDefaults(D, id, mega).flags, w: 1 }; });
function planRivals() {
  const src = S.planSrc || 'meta', mp = S.mplans || {}, out = [], seen = new Set();
  const add = (ids, label, mons) => { mons = (mons || ids).map(m => typeof m === 'string' ? { id: m } : 'mega' in m ? { id: m.id, mega: m.mega } : { id: m.id, it: m.it || '' }); const k = sixK(ids); if (ids.length < 4 || seen.has(k) || !ids.every(id => mon(id))) return; seen.add(k); out.push({ k, ids, label, mons }); };
  if (S.opp.length >= 4) add(S.opp.map(o => o.id), 'Tu rival de ahora', S.opp.map(o => ({ id: o.id, mega: o.mega || null })));
  Object.entries(mp).forEach(([k, v]) => { if (v.keep) add(k.split(','), v.label || '', v.mons); });
  if (src === 'meta') D.teams.slice().sort((a, b) => (+a.place || 99) - (+b.place || 99) || (+b.players || 0) - (+a.players || 0)).slice(0, 8).forEach(t => add(t.mons.map(m => m.id), `${t.player} · ${ordN(+t.place || 0)} ${I18N.lang === 'en' ? 'at' : 'en'} ${t.ev}`, t.mons));
  if (src === 'log') { const m = new Map(); S.log.forEach(g => { if ((g.opp || []).length < 6) return; const k = sixK(g.opp), e = m.get(k) || { ids: g.opp, n: 0, rival: g.rival || '' }; e.n++; m.set(k, e); });
    [...m.values()].sort((a, b) => b.n - a.n).slice(0, 8).forEach(e => add(e.ids, `${e.rival ? e.rival + ' · ' : ''}${e.n === 1 ? '1 partida' : e.n + ' partidas'}`)); }
  return out;
}
function planRecord(ids) { const set = new Set(ids); const G = S.log.filter(g => (g.res === 'W' || g.res === 'L') && (g.opp || []).filter(x => set.has(x)).length >= 4); return { n: G.length, w: G.filter(g => g.res === 'W').length }; }
function renderPlanSheet() {
  const T = S.team, nm = id => mon(id) ? mon(id).es : id;
  $('#planSrc').value = S.planSrc || 'meta';
  $('#planTeam').innerHTML = T.length < 4 ? '<div class="empty">Primero elige tu equipo en «Mi equipo» o en «Equipos».</div>' : `<div class="card"><h3 style="margin:0 0 8px">Tu equipo</h3><div class="ts">${T.map(t => `<div><div style="display:flex;align-items:center;gap:6px">${tspr(t, 40)}<b>${esc(nm(t.id))}</b></div><div class="small">${esc([itEs(t.it), abEs(t.ab), t.nat ? natEs(t.nat) : ''].filter(Boolean).join(' · '))}</div><div class="small mut">${esc((t.mv || []).map(mvEs).join(' / '))}</div>${spSum(t.sp || {}) ? `<div class="small mut">${esc(SK.filter(k => t.sp[k]).map(k => `${t.sp[k]} ${(I18N.lang === 'en' ? SKSD : SKES)[SK.indexOf(k)]}`).join(' · '))}</div>` : ''}</div>`).join('')}</div></div>`;
  if (T.length < 4) { $('#planList').innerHTML = ''; return; }
  const R = planRivals(), mp = S.mplans || {};
  if (!R.length) { $('#planList').innerHTML = '<div class="empty">No hay rivales para esta hoja: añade uno en «Rival», guarda alguno o cambia la lista de arriba.</div>'; return; }
  $('#planList').innerHTML = `<div class="mp-g">${R.map(r => { let p = null; try { p = Engine.analyse(D, T, oppOf(r.mons)).top[0]; } catch (e) {}
    const rec = planRecord(r.ids), note = (mp[r.k] || {}).note || '', keep = !!(mp[r.k] || {}).keep;
    const pos = p ? p.why.filter(w => w[0] === '+').slice(0, 2) : [], neg = p ? p.why.filter(w => w[0] === '-').slice(0, 2) : [];
    return `<div class="card mp"><div class="lbl"><span class="small"><b>${esc(r.label || 'Rival guardado')}</b></span>${p ? `<span class="pill tier t-${p.tier}">Fuerza ${p.tier.toLowerCase()}</span>` : ''}</div>
      <div class="six">${r.ids.map(id => spr(id, 34)).join('')}</div>
      ${p ? `<div><small class="mut">Lead</small> <span class="st-sp">${p.L.map(i => tspr(T[i], 34)).join('')}</span> <small class="mut">Atrás</small> <span class="st-sp">${p.back.map(i => tspr(T[i], 34)).join('')}</span></div><div class="small" data-noi18n>${esc(p.L.map(i => nm(T[i].id)).join(' + '))} · ${I18N.lang === 'en' ? 'back' : 'atrás'} ${esc(p.back.map(i => nm(T[i].id)).join(I18N.lang === 'en' ? ' and ' : ' y '))}</div>` : ''}
      ${pos.length || neg.length ? `<div class="small">${pos.map(w => `<div><span aria-hidden="true">✓ </span><span>${esc(w[1])}</span></div>`).join('')}${neg.map(w => `<div class="mut"><span aria-hidden="true">✗ </span><span>${esc(w[1])}</span></div>`).join('')}</div>` : ''}
      <div class="small mut">${rec.n ? `Tu registro contra equipos parecidos: ${rec.w}-${rec.n - rec.w}` : 'Sin partidas contra equipos parecidos'}</div>
      <textarea data-mpnote="${esc(r.k)}" placeholder="Tu plan: qué hacer el turno 1, a quién apuntar, qué no hacer…" aria-label="Tu plan">${esc(note)}</textarea><div class="pnote small">${esc(note)}</div>
      <div class="res noprint"><button data-mpkeep="${esc(r.k)}">${keep ? 'Quitar de la hoja' : 'Guardar en la hoja'}</button><button data-mpuse="${esc(r.k)}">Preparar este rival</button></div></div>`; }).join('')}</div>`;
  PLANR = R;
}
let PLANR = [];
function planText() {
  const T = S.team, nm = id => mon(id) ? mon(id).es : id, mp = S.mplans || {};
  const L = [`${I18N.lang === 'en' ? 'GAME SHEET' : 'HOJA DE JUEGO'} · ${D.v}`, '', ...T.map(t => `${nm(t.id)} @ ${itEs(t.it)} · ${abEs(t.ab)}${t.nat ? ' · ' + natEs(t.nat) : ''} · ${(t.mv || []).map(mvEs).join(' / ')}`), ''];
  PLANR.forEach(r => { let p = null; try { p = Engine.analyse(D, T, oppOf(r.mons)).top[0]; } catch (e) {}
    L.push(`${r.label ? r.label + ': ' : ''}${r.ids.map(nm).join(', ')}`); if (p) L.push(`  Lead ${p.L.map(i => nm(T[i].id)).join(' + ')} · ${I18N.lang === 'en' ? 'back' : 'atrás'} ${p.back.map(i => nm(T[i].id)).join(' / ')}`);
    const n = (mp[r.k] || {}).note; if (n) L.push('  ' + n.replace(/\n/g, '\n  ')); L.push(''); });
  return L.join('\n');
}
/* ---------- backup: everything that lives only in this browser, as one file ---------- */
// ask the browser not to clear the site's data when it runs out of space
let persistAsked = false;
function keepData() { if (persistAsked || typeof window.claude !== 'undefined') return; persistAsked = true; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} }
function saveFile(name, data, type) {
  if (typeof window.claude !== 'undefined' && window.claude.use) { window.claude.use('downloads').then(dl => dl ? dl.save({ filename: name, data }) : Promise.reject()).catch(() => copy(data)); return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } catch (e) { copy(data); }
}
function backupSave() {
  keepData();
  const d = { app: 'coach-vgc', v: 1, date: new Date().toISOString(), data: { mode: S.mode, fmt: S.fmt, team: S.team, code: S.code || '', sdName: S.sdName || '', mplans: S.mplans || {}, tours: S.tours || [], log: S.log }, settings: SET };
  saveFile(`coach-vgc-copia-${d.date.slice(0, 10)}.json`, JSON.stringify(d), 'application/json');
}
// a backup file can come from anyone: keep only data of the expected shape
const bkId = v => typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v), bkStr = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', bkList = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const bkIds = (v, n) => bkList(v, n || 6).filter(x => bkId(x) && mon(x));
const bkKey = v => typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) && !/^(constructor|prototype)$/.test(v);
function cleanGoal(g) { return g && ['spe', 'def', 'ko'].includes(g.goal) && mon(g.tgt) && bkId(g.for) ? { for: g.for, goal: g.goal, tgt: g.tgt, tsp: ['max', 'neu', 'zero', 'min'].includes(g.tsp) ? g.tsp : 'max', scarf: !!g.scarf, tw: !!g.tw, mv: bkId(g.mv) && D.moves[g.mv] ? g.mv : '', bulk: ['none', 'hp', 'both'].includes(g.bulk) ? g.bulk : 'none' } : null; }
function cleanMember(t) {
  if (!t || !mon(t.id)) return null;
  const sp = {}; SK.forEach(k => { const v = Math.round(+((t.sp || {})[k])); if (v > 0) sp[k] = Math.min(32, v); });
  const o = { id: t.id, it: bkId(t.it) ? t.it : '', ab: bkId(t.ab) ? t.ab : mon(t.id).ab[0], nat: NATS.includes(t.nat) ? t.nat : '', sp, mv: bkList(t.mv, 4).map(x => bkId(x) && D.moves[x] ? x : '') };
  const goals = bkList(t.goals, 8).map(cleanGoal).filter(Boolean); if (goals.length) o.goals = goals;
  return o;
}
function cleanTour(t) {
  if (!t || !bkKey(t.id)) return null;
  return { id: t.id, name: bkStr(t.name, 60), ts: +t.ts || 0, fmt: t.fmt === 'bo1' ? 'bo1' : 'bo3', mine: bkIds(t.mine), rounds: bkList(t.rounds, 20).map(r => ({ rival: bkStr(r && r.rival, 40), opp: bkIds(r && r.opp), cause: CAUSES.includes(r && r.cause) ? r.cause : '', note: bkStr(r && r.note, 2000),
    games: bkList(r && r.games, 3).map(g => ({ res: g && (g.res === 'W' || g.res === 'L') ? g.res : '', four: bkIds(g && g.four, 4), lead: bkIds(g && g.lead, 2), oFour: bkIds(g && g.oFour, 4), oLead: bkIds(g && g.oLead, 2), note: bkStr(g && g.note, 500), ts: +(g && g.ts) || 0 })) })) };
}
function cleanBackup(o) {
  if (!o || o.app !== 'coach-vgc' || !o.data) return null; const d = o.data;
  const mp = {}; Object.entries(d.mplans || {}).slice(0, 200).forEach(([k, v]) => { if (!/^[a-z0-9-]+(,[a-z0-9-]+)+$/.test(k) || !v) return; const e = { keep: !!v.keep, note: bkStr(v.note, 2000), label: bkStr(v.label, 120) };
    const mons = bkList(v.mons, 6).filter(m => m && mon(m.id)).map(m => 'mega' in m ? { id: m.id, mega: bkId(m.mega) && megaById(m.mega) ? m.mega : null } : { id: m.id, it: bkId(m.it) ? m.it : '' }); if (mons.length) e.mons = mons; mp[k] = e; });
  return { mode: d.mode === 'showdown' ? 'showdown' : 'champions', fmt: d.fmt === 'bo3' ? 'bo3' : 'bo1', team: bkList(d.team, 6).map(cleanMember).filter(Boolean), code: bkStr(d.code, 20), sdName: bkStr(d.sdName, 40), mplans: mp,
    tours: bkList(d.tours, 100).map(cleanTour).filter(Boolean), log: bkList(d.log, 5000).filter(g => g && typeof g.gid === 'string' && g.gid).map(cleanGame), date: bkStr(o.date, 10) };
}
function backupLoad(file) {
  if (!file) return; if (file.size > 20e6) return toast('El archivo es demasiado grande');
  file.text().then(txt => { let b = null; try { b = cleanBackup(JSON.parse(txt)); } catch (e) {}
    if (!b) return toast('Ese archivo no es una copia de Coach VGC');
    const have = new Set(S.log.map(g => g.gid)), add = b.log.filter(g => !have.has(g.gid));
    $('#setDlg').close();
    const dlg = $('#dlg'); dlg.innerHTML = `<form method="dialog" style="display:grid;gap:10px"><h3 style="margin:0">Restaurar copia</h3>
      <p style="margin:0">Copia del ${esc(b.date)}: ${add.length} partidas nuevas, ${b.team.length} Pokémon de equipo y ${b.tours.length} torneos.</p>
      <p class="small mut" style="margin:0">El equipo y las notas de la copia sustituyen a los de ahora. Tus partidas actuales no se borran.</p>
      <div class="res"><button value="no">Cancelar</button><button class="pri" value="ok">Restaurar</button></div></form>`;
    dlg.onclose = () => { if (dlg.returnValue !== 'ok') return;
      if (b.team.length) S.team = b.team;
      Object.assign(S, { mode: b.mode, fmt: b.fmt, code: b.code || S.code, sdName: b.sdName || S.sdName });
      S.mplans = Object.assign({}, S.mplans, b.mplans);
      const tm = new Map((S.tours || []).map(t => [t.id, t])); b.tours.forEach(t => tm.set(t.id, t)); S.tours = [...tm.values()].sort((a, c) => a.ts - c.ts);
      add.forEach(g => saveGame(g)); S.log.sort((a, c) => (a.ts || 0) - (c.ts || 0));
      S.chosen = null; S.calc = null; save(); renderAll(); toast('Copia restaurada'); };
    dlg.returnValue = ''; dlg.showModal();
  }).catch(() => toast('No se pudo leer el archivo'));
}

/* ---------- tournament mode: in-person rounds, noted between games, no advice ---------- */
const CAUSES = ['equipo', 'vista previa', 'juego', 'suerte'];
let TR_ROUND = null;   // the round being edited
const curTour = () => (S.tours || []).find(t => t.id === S.tour);
const roundScore = r => { const w = r.games.filter(g => g.res === 'W').length, l = r.games.filter(g => g.res === 'L').length; return { w, l }; };
const roundRes = (t, r) => { const { w, l } = roundScore(r), need = t.fmt === 'bo3' ? 2 : 1; return w >= need ? 'W' : l >= need ? 'L' : ''; };
const newRound = () => ({ rival: '', opp: [], cause: '', note: '', games: [newTGame()] });
const newTGame = () => ({ res: '', four: [], lead: [], oFour: [], oLead: [], note: '', ts: 0 });
// the log is rebuilt from the tournament, so statistics include these games
function tourSync(t) {
  const want = [];
  t.rounds.forEach((r, i) => r.games.forEach((g, k) => { if (!g.res) return;
    want.push({ gid: `t-${t.id}-${i}-${k}`, ts: g.ts, date: dateStr(g.ts), mode: 'champions', fmt: t.fmt, game: k + 1, opp: r.opp.slice(), mine: t.mine.slice(), oppBrought: g.oFour.slice(), oppLead: g.oLead.slice(), plan: g.four.slice(), lead: g.lead.slice(), tier: '—', res: g.res,
      cause: g.res === 'L' ? r.cause : '', note: [g.note, k === 0 ? r.note : ''].filter(Boolean).join(' · '), src: 'torneo', rival: r.rival, tour: t.id }); }));
  const ids = new Set(want.map(g => g.gid)), mine = g => g.tour === t.id, gone = S.log.filter(g => mine(g) && !ids.has(g.gid)), old = new Map(S.log.filter(mine).map(g => [g.gid, g]));
  S.log = S.log.filter(g => !mine(g)).concat(want).sort((a, b) => (a.ts || 0) - (b.ts || 0)); save(); if (want.length) keepData();
  if (!DB || !UID) return; const col = DB.doc(`data/users/${UID}/state`).collection('games');
  gone.forEach(g => col.doc(g.gid).delete().catch(() => {})); want.forEach(g => { if (JSON.stringify(old.get(g.gid)) !== JSON.stringify(g)) col.doc(g.gid).set(g).catch(() => {}); });
}
const tourRecord = t => { const R = t.rounds.map(r => roundRes(t, r)), G = t.rounds.flatMap(r => r.games); return { w: R.filter(x => x === 'W').length, l: R.filter(x => x === 'L').length, gw: G.filter(g => g.res === 'W').length, gl: G.filter(g => g.res === 'L').length }; };
function tourText(t) {
  const c = tourRecord(t), nm = id => mon(id) ? mon(id).es : id, en = I18N.lang === 'en', res = { W: en ? 'Win' : 'Victoria', L: en ? 'Loss' : 'Derrota', '': en ? 'Unfinished' : 'Sin terminar' };
  const L = [`${t.name} · ${c.w}-${c.l} (${en ? 'games' : 'partidas'} ${c.gw}-${c.gl})`];
  t.rounds.forEach((r, i) => { const s = roundScore(r); L.push(`${en ? 'Round' : 'Ronda'} ${i + 1}: ${res[roundRes(t, r)]} ${s.w}-${s.l}${r.rival ? ' vs ' + r.rival : ''}${r.opp.length ? ' (' + r.opp.map(nm).join(', ') + ')' : ''}`);
    if (r.cause && roundRes(t, r) === 'L') L.push(`  ${en ? 'Cause' : 'Causa'}: ${en ? I18N.t(r.cause) : r.cause}`); if (r.note) L.push('  ' + r.note); r.games.forEach((g, k) => { if (g.note) L.push(`  ${en ? 'G' : 'P'}${k + 1}: ${g.note}`); }); });
  return L.join('\n');
}
function tourPick(r, g, k, side) {
  const t = curTour(), ids = side === 'me' ? t.mine : r.opp, four = side === 'me' ? g.four : g.oFour, lead = side === 'me' ? g.lead : g.oLead;
  return `<div><small class="mut">${side === 'me' ? 'Llevé' : 'Rival trajo'}</small><div class="trpick">${ids.map(id => `<button type="button" data-tp="${k}:${side}:${id}" class="${lead.includes(id) ? 'ld' : ''}" aria-pressed="${four.includes(id)}" title="${esc(mon(id).es)}">${spr(id, 40)}</button>`).join('') || '<span class="small mut">Añade sus Pokémon arriba.</span>'}</div></div>`;
}
function renderTour() {
  const el = $('#tourOut'), t = curTour(), tours = S.tours || [];
  if (!t) {
    el.innerHTML = `<div class="card tr-b" style="margin-bottom:12px"><label style="flex:1 1 220px">Nombre del torneo<input id="trName" maxlength="60" placeholder="p. ej. Liga local de Barcelona"></label>
      <label>Formato<select id="trFmt"><option value="bo3">Bo3</option><option value="bo1">Bo1</option></select></label><button class="pri" id="trNew"${S.team.length < 4 ? ' disabled' : ''}>Empezar torneo</button></div>
      ${S.team.length < 4 ? '<div class="empty">Primero elige tu equipo en «Mi equipo» o en «Equipos».</div>' : '<p class="small mut">Se guarda con el equipo que tienes ahora en «Mi equipo».</p>'}
      ${tours.slice().reverse().map(x => { const c = tourRecord(x); return `<div class="card lbl" style="margin-bottom:8px"><span><b data-noi18n>${esc(x.name)}</b> <span class="small mut">${esc(dateStr(x.ts).slice(0, 5))} · ${c.w}-${c.l}</span></span><button data-tropen="${esc(x.id)}">Abrir</button></div>`; }).join('')}`;
    return;
  }
  if (TR_ROUND == null || !t.rounds[TR_ROUND]) TR_ROUND = t.rounds.length - 1;
  const c = tourRecord(t), r = t.rounds[TR_ROUND];
  let h = `<div class="lbl" style="flex-wrap:wrap"><h3 style="margin:0"><span data-noi18n>${esc(t.name)}</span> · ${c.w}-${c.l}</h3><div class="tr-b"><button data-tract="copy">Copiar resumen</button><button data-tract="close">Cerrar torneo</button><button data-tract="del">Borrar torneo</button></div></div>
    <div class="chips" style="margin:8px 0">${t.rounds.map((x, i) => { const rr = roundRes(t, x); return `<button data-trr="${i}" aria-pressed="${i === TR_ROUND}" style="${i === TR_ROUND ? 'border-color:var(--red);box-shadow:0 0 0 2px var(--red)' : ''}">R${i + 1}${rr ? ` · ${rr === 'W' ? 'V' : 'D'}` : ''}</button>`; }).join('')}<button class="pri" data-tract="round">Nueva ronda</button></div>`;
  if (r) {
    h += `<div class="card" style="display:grid;gap:10px"><div class="tr-b"><label style="flex:1 1 200px">Rival (nombre)<input data-trf="rival" maxlength="40" value="${esc(r.rival)}"></label><label style="flex:1 1 200px">Añadir Pokémon suyo<input list="dlm" data-trf="add" placeholder="p. ej. Garchomp"${r.opp.length >= 6 ? ' disabled' : ''}></label>${S.opp.length ? '<button data-tract="useopp">Usar el de la pestaña Rival</button>' : ''}</div>
      <div class="trpick">${r.opp.map(id => `<button type="button" data-trx="${id}" aria-pressed="true" title="Quitar ${esc(mon(id).es)}">${spr(id, 40)}</button>`).join('')}</div>
      ${r.games.map((g, k) => `<div class="tg"><b class="small">Partida ${k + 1}</b>${tourPick(r, g, k, 'me')}${tourPick(r, g, k, 'op')}
        <div class="tr-b"><div class="seg lite" role="group" aria-label="Resultado"><button type="button" data-tres="${k}:W" aria-pressed="${g.res === 'W'}">Victoria</button><button type="button" data-tres="${k}:L" aria-pressed="${g.res === 'L'}">Derrota</button></div><input data-trf="gnote:${k}" style="flex:1 1 220px" maxlength="500" aria-label="Nota" placeholder="Qué pasó" value="${esc(g.note)}"></div></div>`).join('')}
      ${roundRes(t, r) === 'L' ? `<label>Por qué perdiste<select data-trf="cause"><option value="">—</option>${CAUSES.map(x => `<option value="${x}"${r.cause === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}
      <label>Qué ajustar<textarea data-trf="note" rows="2" maxlength="2000">${esc(r.note)}</textarea></label></div>`;
  }
  el.innerHTML = h + trSummary(t);
}
function trSummary(t) {
  const c = tourRecord(t); if (!(c.w + c.l)) return '';
  const lost = t.rounds.map((x, i) => [x, i]).filter(([x]) => roundRes(t, x) === 'L');

    const faced = new Map(); t.rounds.forEach(x => x.games.forEach(g => { if (g.res === 'L') (g.oFour.length ? g.oFour : x.opp).forEach(id => faced.set(id, (faced.get(id) || 0) + 1)); }));
    const top = [...faced].sort((a, b) => b[1] - a[1]).slice(0, 5);
    return `<div class="card" id="trSum" style="margin-top:12px;display:grid;gap:8px"><h3 style="margin:0">Resumen</h3><p style="margin:0"><b>${c.w}-${c.l}</b> <span class="small mut">Partidas ${c.gw}-${c.gl}</span></p>
      ${lost.length ? lost.map(([x, i]) => `<div class="small"><b>Ronda ${i + 1}</b> <span data-noi18n>${x.rival ? 'vs ' + esc(x.rival) : ''}</span> <span>${x.cause || 'sin causa marcada'}</span>${x.note ? `<div class="mut" data-noi18n>${esc(x.note)}</div>` : ''}</div>`).join('') : '<p class="small" style="margin:0">Sin rondas perdidas.</p>'}
      ${top.length ? `<p class="small" style="margin:0"><b>Lo que más viste en tus derrotas</b></p><div class="trpick">${top.map(([id, n]) => `<span title="${esc(mon(id).es)}">${spr(id, 32)}<small>×${n}</small></span>`).join('')}</div>` : ''}</div>`;
  }
function tourClick(b) {
  const t = curTour(), d = b.dataset;
  if (b.id === 'trNew') { const name = $('#trName').value.trim() || `Torneo ${dateStr().slice(0, 5)}`, x = { id: gidNew(), name, ts: Date.now(), fmt: $('#trFmt').value, mine: S.team.map(m => m.id), rounds: [newRound()] };
    (S.tours = S.tours || []).push(x); S.tour = x.id; TR_ROUND = 0; save(); return renderTour(); }
  if (d.tropen) { S.tour = d.tropen; TR_ROUND = null; save(); return renderTour(); }
  if (!t) return; const r = t.rounds[TR_ROUND];
  if (d.tract === 'close') { S.tour = null; save(); return renderTour(); }
  if (d.tract === 'copy') return copy(tourText(t));
  if (d.tract === 'round') { t.rounds.push(newRound()); TR_ROUND = t.rounds.length - 1; save(); return renderTour(); }
  if (d.tract === 'del') { if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Pulsa otra vez: se borra con sus partidas'; return; } t.rounds = []; tourSync(t); S.tours = S.tours.filter(x => x !== t); S.tour = null; save(); return renderTour(); }
  if (d.trr !== undefined) { TR_ROUND = +d.trr; return renderTour(); }
  if (!r) return;
  if (d.tract === 'useopp') { r.opp = S.opp.map(o => o.id); r.games.forEach(g => { g.oFour = g.oFour.filter(x => r.opp.includes(x)); g.oLead = g.oLead.filter(x => r.opp.includes(x)); }); }
  else if (d.trx) { r.opp = r.opp.filter(x => x !== d.trx); r.games.forEach(g => { g.oFour = g.oFour.filter(x => x !== d.trx); g.oLead = g.oLead.filter(x => x !== d.trx); }); }
  else if (d.tp) { const [k, side, id] = d.tp.split(':'), g = r.games[+k]; if (side === 'me') cycle(g.four, g.lead, id, 4); else cycle(g.oFour, g.oLead, id, 4); }
  else if (d.tres) { const [k, res] = d.tres.split(':'), g = r.games[+k]; g.res = g.res === res ? '' : res; g.ts = g.ts || Date.now();
    if (!roundRes(t, r) && t.fmt === 'bo3' && r.games.length < 3 && r.games.every(x => x.res)) r.games.push(newTGame());
    while (r.games.length > 1 && !r.games[r.games.length - 1].res && !r.games[r.games.length - 1].four.length && (roundRes(t, r) || !r.games[r.games.length - 2].res)) r.games.pop(); }
  else return;
  tourSync(t); renderTour();
}
function tourInput(el) {
  const t = curTour(), r = t && t.rounds[TR_ROUND], f = el.dataset.trf; if (!r) return;
  if (f === 'add') { const m = findMonEs(el.value); if (!m || r.opp.includes(m.id) || r.opp.length >= 6) return; r.opp.push(m.id); tourSync(t); renderTour(); const n = $('#tourOut [data-trf="add"]'); if (n && !n.disabled) n.focus(); return; }
  if (f === 'rival') r.rival = el.value.trim(); else if (f === 'note') r.note = el.value.trim(); else if (f === 'cause') r.cause = el.value; else if (f.startsWith('gnote:')) r.games[+f.slice(6)].note = el.value.trim();
  tourSync(t); if (f === 'cause') return renderTour();
  const sum = $('#trSum'); if (sum) sum.outerHTML = trSummary(t);
}
