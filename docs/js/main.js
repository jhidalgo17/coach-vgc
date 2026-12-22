// Coach VGC: events and start-up (loaded last). Plain scripts sharing one scope; app.html loads them in order.
/* ---------- events ---------- */
function bind() {
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.stk; if (k == null) return; ST[k] = e.target.value; renderStats(); });
  $('#dmgD').addEventListener('toggle', () => renderDmgSheet());
  document.addEventListener('click', e => { if (e.target.id === 'stClear') { Object.keys(ST).forEach(k => { ST[k] = ''; }); renderStats(); return; }
    const r = e.target.closest('[data-stf]'); if (!r) return; const [k, v] = r.dataset.stf.split(/:(.*)/s); ST[k] = ST[k] === v ? '' : v; renderStats(); window.scrollTo({ top: $('#v-stats').offsetTop - 60, behavior: 'smooth' }); });
  $$('[data-mode]').forEach(b => b.onclick = () => { S.mode = b.dataset.mode; renderHeader(); save(); });
  $$('[data-fmt]').forEach(b => b.onclick = () => { S.fmt = b.dataset.fmt; renderHeader(); renderPreview(); renderTeams(); save(); });
  $$('[data-group]').forEach(b => b.onclick = () => { const v = b.dataset.group === 'prep' ? (S.lastPrep || 'preview') : (S.lastRev || 'log'); $(`.subtabs [data-view="${v}"]`).click(); });
  $('#playClose').onclick = () => $('#play').close();
  $$('[data-view]').forEach(b => b.onclick = () => { S.view = b.dataset.view; renderHeader(); if (S.view === 'calc') renderCalc(); if (S.view === 'log') renderLog(); if (S.view === 'tour') renderTour(); if (S.view === 'stats') renderStats(); if (S.view === 'team') renderTeam(); if (S.view === 'plan') renderPlanSheet(); if (S.view === 'teams') renderTeams(); scrollTo(0, 0); });
  $('#oppPaste').onclick = () => { $('#oppErr').textContent = ''; $('#pasteDlg').showModal(); $('#oppTxt').focus(); };
  $('#oppLoad').onclick = async e => { e.preventDefault(); let txt = $('#oppTxt').value; if (!txt.trim()) return;
    try { txt = await pasteText(txt); } catch (err) { $('#oppErr').textContent = err.message; return; }
    const errs = loadOppSheet(txt);
    if (!S.opp.length) { $('#oppErr').textContent = 'No he reconocido ningún Pokémon legal. Revisa que cada Pokémon vaya separado por una línea en blanco.'; return; }
    $('#oppTxt').value = ''; $('#pasteDlg').close(); if (S.team.length >= 4) { S.play = null; openPlay(); } toast(errs.length ? `Rival cargado. No reconocí: ${errs.join(', ')}` : 'Hoja del rival cargada'); };
  $('#tq').oninput = renderTeams; $('#tsort').onchange = renderTeams;
  $$('[data-tf]').forEach(b => b.onclick = () => { S.teamFilter = b.dataset.tf; $$('[data-tf]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderTeams(); });
  $('#q').oninput = renderBoard;
  $('#q').onkeydown = e => { if (e.key === 'Enter') { const b = $('#grid .gi[aria-disabled=false]'); if (b) { addOpp(b.dataset.add); $('#q').value = ''; renderBoard(); } } };
  $('#clr').onclick = () => { S.megaUsed = null; S.cur = curNew(); S.opp = []; S.chosen = null; S.cell = null; renderPreview(); save(); };
  $('#demo').onclick = () => { S.megaUsed = null; S.cur = curNew(); S.opp = []; ['indeedeef','farigiraf','rillaboom','sneasler','kingambit','incineroar'].forEach(addOpp); };
  document.addEventListener('click', e => { const t = e.target.closest('[data-mu],[data-goto],[data-add],[data-ox],[data-oe],[data-choose],[data-res],[data-quick],[data-g],[data-gsel],[data-cell],[data-tocalc],[data-tsd],[data-tch],[data-code],[data-tst],[data-tuse],[data-rpme],[data-chres],[data-cm],[data-co],[data-usecode],[data-pcoach],[data-pplan],[data-pstart],[data-pslot],[data-pclear],[data-php],[data-pmega],[data-pfx],[data-pnext],[data-pend],[data-pback],[data-pres],[data-pgo],[data-pmv],[data-pother],[data-pord],[data-play]'); if (!t) return;
    const d = t.dataset;
    if (d.play !== undefined) { openPlay(); return; }
    if (Object.keys(d).some(k => /^p(coach|plan|start|slot|clear|hp|mega|fx|next|end|back|res|go|mv|other|ord)$/.test(k))) { playEvent(d); return; }
    if (d.mu !== undefined) { S.megaUsed = d.mu || null; S.chosen = null; renderPreview(); return; }
    if (d.goto) { const b = document.querySelector(`[data-view="${d.goto}"]`); if (b) b.click(); }
    else if (d.add) { addOpp(d.add); $('#q').value = ''; renderBoard(); }
    else if (d.ox) { S.opp.splice(+d.ox, 1); S.chosen = null; S.cell = null; renderPreview(); save(); }
    else if (d.oe) openOpp(+d.oe);
    else if (d.choose) { S.chosen = +d.choose; const p = S.res.top[S.chosen]; if (!S.cur) S.cur = curNew(); S.cur.brought = [...p.L, ...p.back].map(i => S.team[i].id); S.cur.lead = p.L.map(i => S.team[i].id); renderBoard(); renderPlans(); renderCur(); save(); }
    else if (d.cm) { if (!S.cur) S.cur = curNew(); if ($('#curNote')) S.cur.note = $('#curNote').value; cycle(S.cur.brought, S.cur.lead, d.cm, 4); renderCur(); if ($('#play').open) renderPlay(); save(); }
    else if (d.co) { if (!S.cur) S.cur = curNew(); S.cur.note = $('#curNote').value; cycle(S.cur.oB, S.cur.oL, d.co, 4); renderCur(); save(); }
    else if (d.res) logResult(d.res);
    else if (d.gid) { const g = S.games[+d.g], id = d.gid; if (g.lead.includes(id)) { g.lead = g.lead.filter(x => x !== id); g.brought = g.brought.filter(x => x !== id); } else if (g.brought.includes(id)) { if (g.lead.length < 2) g.lead.push(id); else g.brought = g.brought.filter(x => x !== id); } else if (g.brought.length < 4) g.brought.push(id); renderPreview(); save(); }
    else if (d.gsel) { S.game = +d.gsel; S.chosen = null; renderPreview(); }
    else if (d.cell) { S.cell = d.cell.split(',').map(Number); renderMatrix(); }
    else if (d.tocalc) { const [i, j, r] = d.tocalc.split(','); S.calc = null; calcInit(); S.calc.A = r ? sideFromOpp(+j) : sideFromTeam(+i); S.calc.B = r ? sideFromTeam(+i) : sideFromOpp(+j); S.view = 'calc'; renderHeader(); renderCalc(); scrollTo(0, 0); }
    else if (d.tsd) copy(exportSD(D.teams[+d.tsd].mons));
    else if (d.tch) copy(exportCH(D.teams[+d.tch].mons));
    else if (d.usecode) { S.code = d.usecode; renderMyCode(); save(); }
    else if (d.code) copy(d.code);
    else if (d.tst) teamStats(+d.tst);
    else if (d.tuse) { S.team = JSON.parse(JSON.stringify(D.teams[+d.tuse].mons)); S.code = D.teams[+d.tuse].code || ''; renderMyCode(); S.calc = null; save(); renderPreview(); toast('Equipo cargado en «Mi equipo»'); }
    else if (d.rpme) { RP.me = d.rpme; if (!RP.demo) S.sdName = RP.R.players[d.rpme]; $('#sdName').value = S.sdName; save(); renderReplayOut(); }
    else if (d.chres) { const note = $('#chNote').value.trim(); logResult(d.chres, note); $('#chNote').value = ''; $('#chMsg').textContent = 'Guardado en tu registro' + (S.log[S.log.length - 1].opp.length ? ', con el rival de la Previa.' : '.'); } });
  document.addEventListener('input', e => { if (e.target.id === 'curNote' && S.cur) { S.cur.note = e.target.value; save(); }
    if (e.target.dataset.mpnote) { const k = e.target.dataset.mpnote, mp = S.mplans = S.mplans || {}; const r = PLANR.find(x => x.k === k); mp[k] = Object.assign(mp[k] || {}, { note: e.target.value }, r && !(mp[k] || {}).mons ? { label: r.label, mons: r.mons } : {}); const pn = e.target.nextElementSibling; if (pn) pn.textContent = e.target.value; clearTimeout(window.mpT); window.mpT = setTimeout(save, 600); }
    if (e.target.dataset.gnote) { const g = S.log.find(x => x.gid === e.target.dataset.gnote); if (g) { g.note = e.target.value; clearTimeout(window.gnT); window.gnT = setTimeout(() => updateGame(g), 600); } } if (e.target.id === 'myCodeIn') { S.code = (e.target.value.toUpperCase().match(/[0-9A-Z]{5}/g) || []).slice(0, 2).join(' '); renderMyCode(); save(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && (e.target.dataset.cell || e.target.dataset.tocalc)) e.target.click(); });
  document.addEventListener('change', e => { const t = e.target, d = t.dataset;
    if (d.pothersel) { if (t.value) playEvent({ pmv: d.pothersel + ':' + t.value }); return; }
    if (d.cause) { const g = S.log.find(x => x.gid === d.cause); if (g) { g.cause = t.value; updateGame(g); } return; }
    if (d.cs) { const v = t.value; if (!v) return; S.calc[d.cs] = v[0] === 't' ? sideFromTeam(+v.slice(1)) : sideFromOpp(+v.slice(1)); renderCalc(); return; }
    if (d.c) { const s = S.calc[d.c], f = d.cf;
      if (f === 'id') { const m = findMon(t.value); if (m) { const set = D.sets[m.id]; S.calc[d.c] = { src:'free', id:m.id, it: set ? set.it[0] : '', ab: set ? set.ab[0] : m.ab[0], nat:'hardy', sp:{}, mv: set ? set.mv.map(x => x[0]).filter(x => D.moves[x]) : [], mega:false, boost:0, status:'', hp:100, guess:true }; } }
      else if (f === 'mega') s.mega = t.checked; else if (f === 'it') { s.it = findItem(t.value); s.mega = !!megaForItem(s.id, s.it); }
      else if (f === 'sp') s.sp[d.k] = Math.max(0, Math.min(32, +t.value || 0)); else if (f === 'boost' || f === 'hp') s[f] = +t.value; else s[f] = t.value;
      renderCalc(); return; }
    if (d.cff) { S.calc.F[d.cff] = t.type === 'checkbox' ? t.checked : t.value; calcRun(); return; }
    if (t.id === 'cMove') { S.calc.move = t.value; S.calc.manual = true; calcRun(); return; }
    if (t.id === 'sdName') { S.sdName = t.value; save(); return; }
    if (t.id === 'myCodeIn') { const c = (t.value.toUpperCase().match(/[0-9A-Z]{5}/g) || []).join(' '); S.code = c; renderMyCode(); save(); return; }
    if (t.id === 'rpFile' && t.files[0]) { const fr = new FileReader(); fr.onload = () => runReplay(String(fr.result)); fr.readAsText(t.files[0]); return; }
    if (t.id === 'dmgDir') { S.dmgDir = t.value; renderDmgSheet(); return; }
    if (t.id === 'ovMe' || t.id === 'ovOp' || t.id === 'ovTR') { S.ovs[t.id === 'ovMe' ? 'me' : t.id === 'ovOp' ? 'op' : 'tr'] = t.id === 'ovTR' ? t.checked : t.value; renderOppSpeed(); return; }
    if (t.id === 'spMe' || t.id === 'spOp' || t.id === 'spTR') { S.spd[t.id === 'spMe' ? 'me' : t.id === 'spOp' ? 'op' : 'tr'] = t.id === 'spTR' ? t.checked : t.value; renderSpeed(); return; }
    if (d.t == null) return; const s = S.team[+d.t], f = d.f;
    if (f === 'id') { const m = findMon(t.value); if (m) { const set = D.sets[m.id]; s.id = m.id; s.ab = set ? set.ab[0] : m.ab[0]; s.it = set ? set.it[0] : ''; s.mv = set ? set.mv.map(x => x[0]).filter(x => D.moves[x]).slice(0, 4) : []; } }
    else if (f === 'it') s.it = findItem(t.value); else if (f === 'ab' || f === 'nat') s[f] = t.value;
    else if (f === 'mv') { const m = findMove(t.value); const mv = s.mv.slice(); mv[+d.k] = m || ''; s.mv = mv.filter(Boolean); }
    else if (f === 'sp') s.sp[d.k] = Math.max(0, Math.min(32, +t.value || 0));
    S.calc = null; renderTeam(); renderPreview(); save(); });
  $('#cswap').onclick = () => { const a = S.calc.A; S.calc.A = S.calc.B; S.calc.B = a; renderCalc(); };
  $('#shareTeam').onclick = () => shareLink(false); $('#shareView').onclick = () => shareLink(true); window.addEventListener('hashchange', openShare);
  $('#resetTeam').onclick = () => { if (!S.team.length) return; if (!S.clearArm) { S.clearArm = true; $('#resetTeam').textContent = 'Pulsa otra vez para vaciar'; setTimeout(() => { S.clearArm = false; $('#resetTeam').textContent = 'Vaciar equipo'; }, 3000); return; }
    S.clearArm = false; $('#resetTeam').textContent = 'Vaciar equipo'; S.team = []; S.code = ''; S.calc = null; S.chosen = null; renderTeam(); renderPreview(); save(); };
  $('#expSD').onclick = () => copy(exportSD(S.team)); $('#expFicha').onclick = () => copy(exportCH(S.team)); $('#expPaste').onclick = () => toPokepaste(S.team); $('#myCode').onclick = () => S.code ? copy(S.code) : null;
  $('#doPaste').onclick = async () => { let txt = $('#paste').value; try { txt = await pasteText(txt); } catch (err) { $('#pasteMsg').textContent = err.message; return; } const r = parsePaste(txt); if (r.team.length === 6) { S.team = r.team; S.calc = null; renderTeam(); renderPreview(); save(); $('#pasteMsg').textContent = 'Equipo importado.'; } else $('#pasteMsg').textContent = `Necesito 6 Pokémon legales; he leído ${r.team.length}${r.errs.length ? '. No reconozco: ' + r.errs.join(', ') : ''}.`; };
  $('#newSet').onclick = () => { S.games = newGames(); S.game = 0; S.chosen = null; renderPreview(); save(); };
  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.bnote; if (k == null || !S.games[+k]) return; S.games[+k].note = e.target.value.slice(0, 500); save(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-bnadd]'); if (!b) return; const g = S.games[+b.dataset.bnadd]; if (!g) return; g.note = ((g.note || '').trim() ? g.note.trim() + '. ' : '') + bo3LeadNote(g) + '.'; save(); renderBo3(); });
  $('#wipe').onclick = () => { if (S.log.length && !S.wipeArm) { S.wipeArm = true; $('#wipe').textContent = 'Pulsa otra vez: borra el registro'; setTimeout(() => { S.wipeArm = false; $('#wipe').textContent = 'Borrar'; }, 3000); return; }
    const old = S.log; S.log = []; S.wipeArm = false; $('#wipe').textContent = 'Borrar'; renderLog(); save();
    if (DB && UID) old.forEach(async g => { try { await DB.doc(`data/users/${UID}/state`).collection('games').doc(g.gid).delete(); } catch (e) {} }); };
  const logText = () => (S.log.map(g => `${g.date} | ${g.mode} ${g.fmt}${g.fmt === 'bo3' ? ' P' + g.game : ''} | rival: ${(g.opp || []).map(id => mon(id) ? mon(id).es : id).join(', ')} | lead: ${(g.lead || []).map(id => mon(id).es).join(' + ')} | 4: ${(g.plan || []).map(id => mon(id).es).join(', ')} | fuerza ${g.tier} | ${g.res === 'W' ? 'victoria' : 'derrota'}${g.cause ? ' (' + g.cause + ')' : ''}${g.note ? ' | ' + g.note : ''}`).join('\n') || 'Sin partidas.');
  $('#copyLog').onclick = () => {
    if (!DB || !UID) return copy(logText());
    const pend = S.log.filter(g => !g.synced);
    if (!pend.length) { toast('Ya me has pasado todas tus partidas'); return; }
    S.sendReq = { ts: new Date().toISOString(), gids: pend.map(g => g.gid) }; save(); renderLog();
  };
  $('#rpGo').onclick = async () => { const v = $('#rpText').value.trim(); const m = v.match(/^https?:\/\/replay\.pokemonshowdown\.com\/([\w-]+)/);
    const pk = lvUnpack(v); if (pk === false) { $('#rpOut').className = 'empty'; $('#rpOut').textContent = 'No he podido leer esa partida en directo: vuelve a copiarla con «Copiar partida».'; return; } if (pk) return lvImport(pk);
    if (!m) return runReplay(v);
    if (typeof window.claude !== 'undefined') { $('#rpOut').className = 'empty'; $('#rpOut').innerHTML = 'En esta versión no puedo descargar enlaces. Tres opciones: 1) pégame el enlace en el chat del proyecto y la analizo y guardo yo; 2) abre el enlace, pulsa «Download» y sube el archivo arriba; 3) añade <b>.log</b> al final del enlace, copia todo el texto y pégalo aquí.'; return; }
    $('#rpOut').className = 'empty'; $('#rpOut').textContent = 'Descargando la repetición…'; rpPending.link = m[0];
    try { const r = await fetch(`https://replay.pokemonshowdown.com/${m[1]}.json`); if (!r.ok) throw new Error(r.status); runReplay(JSON.stringify(await r.json())); }
    catch (e) { $('#rpOut').innerHTML = '<div class="empty">No he podido descargar la repetición: revisa que el enlace sea correcto y que tengas conexión. Si sigue fallando, ábrela, pulsa «Download» y sube el archivo, o añade .log al enlace y pega el texto.</div>'; } };
  $('#team').addEventListener('click', e => { const b = e.target.closest('[data-opt]'); if (b) openOpt(+b.dataset.opt); });
  $('#optDlg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.og) { OPT.goal = b.dataset.og; renderOpt(); }
    if (b.id === 'goalAdd') { const t = S.team[OPT.i], g = cleanGoal(Object.assign({ for: t.id }, OPT, { mv: OPT.goal === 'spe' ? '' : OPT.mv })); if (g) { const L = goalsOf(t); if (!L.some(x => JSON.stringify(x) === JSON.stringify(g))) t.goals = L.concat(g).slice(-8); save(); renderOpt(); } return; }
    if (b.dataset.gdel !== undefined) { const t = S.team[OPT.i], L = goalsOf(t); L.splice(+b.dataset.gdel, 1); t.goals = L; save(); renderOpt(); return; }
    if (b.id === 'goalsApply') { const t = S.team[OPT.i]; t.sp = solveGoals(t).sp; S.calc = null; $('#optDlg').close(); save(); renderTeam(); renderPreview(); toast('Reparto aplicado'); return; }
    if (b.id === 'optApply' && OPT.res && OPT.res.sp) { const t = S.team[OPT.i]; t.sp = Object.assign({}, t.sp, OPT.res.sp); if (OPT.res.nat) t.nat = OPT.res.nat; S.calc = null; $('#optDlg').close(); renderTeam(); renderPreview(); save(); toast('Puntos aplicados'); } });
  $('#optDlg').addEventListener('change', e => { const t = e.target;
    if (t.id === 'optT') { const m = findMonEs(t.value); OPT.tgt = m ? m.id : ''; OPT.mv = ''; }
    else if (t.id === 'optTsp') OPT.tsp = t.value; else if (t.id === 'optMv') OPT.mv = t.value; else if (t.id === 'optBulk') OPT.bulk = t.value;
    else if (t.id === 'optScarf') OPT.scarf = t.checked; else if (t.id === 'optTw') OPT.tw = t.checked; else return;
    e.stopPropagation(); setTimeout(renderOpt); });
  $('#planPrint').onclick = () => {
    if (typeof window.claude !== 'undefined' && window.claude.use) {   // the embedded viewer can't open the print dialog: save the sheet as a page to print
      const html = `<!doctype html><meta charset="utf-8"><title>Coach VGC</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 16px}pre{white-space:pre-wrap;font:inherit}</style><pre>${esc(planText())}</pre><script>print()<\/script>`;
      window.claude.use('downloads').then(dl => dl ? dl.save({ filename: 'hoja-de-juego.html', data: html }) : Promise.reject()).catch(() => copy(planText())); return; }
    try { window.print(); } catch (e) { copy(planText()); } };
  $('#planCopy').onclick = () => copy(planText());
  $('#planSrc').onchange = e => { S.planSrc = e.target.value; renderPlanSheet(); };
  $('#planList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const mp = S.mplans = S.mplans || {};
    if (b.dataset.mpkeep) { const k = b.dataset.mpkeep, r = PLANR.find(x => x.k === k) || {}; const cur = mp[k] || {}; mp[k] = Object.assign(cur, { keep: !cur.keep, label: cur.label || r.label || '', mons: cur.mons || r.mons }); save(); renderPlanSheet(); }
    if (b.dataset.mpuse) { const r = PLANR.find(x => x.k === b.dataset.mpuse); if (!r) return; S.opp = oppOf(r.mons).map(o => ({ id: o.id, mega: o.mega, flags: o.flags })); S.chosen = null; S.cell = null; S.view = 'preview'; renderHeader(); renderPreview(); save(); scrollTo(0, 0); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-bk]'); if (!b) return; if (b.dataset.bk === 'save') backupSave(); else $('#bkFile').click(); });
  $('#bkFile').onchange = e => { backupLoad(e.target.files[0]); e.target.value = ''; };
  $('#tourOut').addEventListener('click', e => { const b = e.target.closest('button'); if (b) tourClick(b); });
  $('#tourOut').addEventListener('change', e => { if (e.target.dataset.trf) tourInput(e.target); });
  $('#csvLog').onclick = csvLog; $('#logMore').onclick = () => { LOGALL = !LOGALL; renderLog(); }; $('#rpBulk').onclick = rpImportUser;
  $('#rpDemo').onclick = async () => { try { runReplay(await (await fetch('sample.txt')).text(), true); } catch (e) { toast('No se pudo cargar el ejemplo'); } };
  $('#rpOut').addEventListener('click', e => {
    if (e.target.id === 'rpAI') aiReplay();
    if (e.target.id === 'rpSave' && RP && RP.A && RP.lg) { rpMerge(RP.lg, RP.A); renderReplayOut(); toast('Análisis añadido a tu partida'); return; }
    if (e.target.id === 'rpSave' && RP && RP.A) { const A = RP.A, ids = rpIds;
      saveGame(Object.assign({ gid: gidNew(), ts: Date.now(), date: dateStr(), mode:'showdown', fmt: /bo3/i.test(RP.R.format || '') ? 'bo3' : S.fmt, game:1, opp: ids(A.oppTeam), oppBrought: ids(A.oppBrought), oppLead: ids(A.oppLead), plan: ids(A.myBrought), lead: ids(A.myLead), tier:'—', res: A.won ? 'W' : 'L', cause: A.won ? '' : A.cause, src:'replay', flags: A.flags.map(f => 'T' + f.turn + ' ' + f.text), ai: RP.ai || '' }, rpExtra(RP.R, A), RP.link ? { replay: RP.link } : {}));
      e.target.textContent = 'Guardado'; e.target.disabled = true; renderLog(); } });
  // Team preview timer (90 s): amber at 30 s, red at 10 s; buzzes the phone at 30, 10 and 0 where the Vibration API exists
  window.PT = { tm: null, left: 90 };
  const buzz = pat => { try { if (navigator.vibrate) navigator.vibrate(pat); } catch (e) {} };
  const ptPaint = () => { $('#tleft').textContent = Math.max(0, PT.left); $('#timer').classList.toggle('mid', PT.left <= 30 && PT.left > 10); $('#timer').classList.toggle('warn', PT.left <= 10); };
  const ptStop = (done) => { clearInterval(PT.tm); PT.tm = null; PT.left = 90; ptPaint(); $('#tgo').textContent = 'Empezar 90 s'; $('#tlbl').textContent = done ? '¡Tiempo!' : 'Vista previa'; };
  window.ptTick = () => { PT.left--; ptPaint();
    if (PT.left === 30) { buzz(200); $('#tlbl').textContent = 'Quedan 30 s'; }
    else if (PT.left === 10) { buzz([150, 80, 150]); $('#tlbl').textContent = 'Quedan 10 s'; }
    else if (PT.left <= 0) { buzz([400, 100, 400]); ptStop(true); } };
  $('#tgo').onclick = () => { if (PT.tm) return ptStop(false);
    if (!S.cur) S.cur = curNew(); S.cur.start = S.cur.start || Date.now(); renderCur(); save();
    PT.left = 90; ptPaint(); $('#tlbl').textContent = 'Vista previa'; buzz(30);
    $('#tgo').textContent = 'Reiniciar'; PT.tm = setInterval(ptTick, 1000); };
}
// «There is a new version»: the installed app works offline from its cache; when sw.js on the site names another version, offer a reload
const APP_V = 'coach-vgc-v45';
function updWatch() {
  if (typeof window.claude !== 'undefined' || !/github\.io$|^localhost$/.test(location.hostname)) return;
  const check = async () => { if (!navigator.onLine || $('#upd')) return;
    try { const t = await (await fetch('sw.js', { cache: 'no-store' })).text(), v = (t.match(/const CACHE = '([^']+)'/) || [])[1]; if (v && v !== APP_V) updShow(); } catch (e) {} };
  setTimeout(check, 3000); setInterval(check, 30 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); window.addEventListener('online', check);
}
function updShow() {
  document.body.insertAdjacentHTML('beforeend', '<div id="upd" role="status"><span>Hay una versión nueva de Coach VGC.</span><button class="pri" id="updGo">Actualizar</button><button id="updX" aria-label="Más tarde">✕</button></div>');
  $('#updGo').onclick = async () => { $('#updGo').disabled = true; try { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {} location.reload(); };
  $('#updX').onclick = () => $('#upd').remove();
}
const newGames = () => [0,1,2].map(() => ({ brought:[], lead:[], plan:null, res:null }));
function renderAll() { lvGuard(); if (S.view === 'tour') setTimeout(renderTour); if (S.view === 'stats') setTimeout(renderStats); if (S.view === 'plan') setTimeout(renderPlanSheet); renderHeader(); renderPreview(); renderTeams(); renderLog(); renderTeam(); $('#sdName').value = S.sdName || ''; if (S.view === 'calc') renderCalc(); }

// first visit: one line so someone new knows where to start (only on the opponent view; hidden once closed or once there is a game in the log)
function welcome() {
  let seen = false; try { seen = localStorage.getItem('coach-welcome') === '1'; } catch (e) {}
  if (seen || LV.on || EMBED || S.log.length) return;
  const el = document.createElement('div'); el.id = 'welcome'; el.className = 'card';
  el.innerHTML = `<p class="small" style="margin:0"><b>¿Primera vez?</b> <span>Pega tu equipo en «Mi equipo», marca los seis del rival y pulsa Jugar.</span></p><button id="welcomeX" aria-label="Cerrar">✕</button>`;
  $('#v-preview').prepend(el);
  $('#welcomeX').onclick = () => { try { localStorage.setItem('coach-welcome', '1'); } catch (e) {} el.remove(); };
}
(async () => {
  try { D = await (await fetch('data.json')).json(); } catch (e) { $('#plans').innerHTML = '<div class="empty">No se han podido cargar los datos. Recarga la página.</div>'; return; }
  I18N.patchData(D); if (I18N.lang === 'en') { for (const k in TYES) TYES[k] = k; for (const k in FLAGES) FLAGES[k] = (D.moves[k] && D.moves[k].n) || (D.abEn && D.abEn[k]) || FLAGES[k]; }
  { const o = I18N.lang === 'en' ? 'es' : 'en'; $('#langBtn span').textContent = o.toUpperCase(); $('#langBtn').setAttribute('aria-label', o === 'en' ? 'EN: switch to English' : 'ES: Cambiar a español'); $('#langBtn').onclick = () => I18N.setLang(o); }
  { const f = $('#setDlg form');
    const fill = () => { f.sprites.value = SET.sprites; f.motion.checked = SET.motion; f.theme.value = SET.theme;
      $$('#setDlg .demo').forEach(el => { if (el.dataset.done) return; el.dataset.done = 1; const keep = SET.sprites; SET.sprites = el.dataset.demo;
        el.innerHTML = ['charizard', 'gengar', 'garchomp'].map(id => spr(id, 40)).join(''); SET.sprites = keep; }); };
    $('#setBtn').onclick = () => { fill(); $('#setDlg').showModal(); };
    f.addEventListener('change', () => { const old = SET.sprites; Object.assign(SET, { sprites: f.sprites.value, motion: f.motion.checked, theme: f.theme.value });
      try { localStorage.setItem(SETK, JSON.stringify(SET)); } catch (e) {} applySet(); if (old !== SET.sprites) $('#setDlg').dataset.reload = 1; });
    $('#setDlg').addEventListener('close', () => { if ($('#setDlg').dataset.reload) location.reload(); }); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-arena]'); if (!b) return; const c = $$('#team .card')[+b.dataset.arena]; if (c) { c.scrollIntoView({ behavior: SET.motion ? 'smooth' : 'auto', block: 'start' }); const inp = c.querySelector('input'); if (inp) inp.focus({ preventScroll: true }); } });
  Engine.ensureStab(D);
  S = { mode:'champions', fmt:'bo1', helper:true, view:'preview', team: JSON.parse(JSON.stringify(D.team)), log:[], games:newGames(), game:0, chosen:null, opp:[], sdName:'', teamFilter:'fmt', calc:null, cell:null };
  if (EMBED) await storeAccess(false);
  applyState(loadLocal()); LV.done = lvDone();
  S.game = Math.max(0, S.games.findIndex(g => !g.res)); if (S.games.every(g => g.res)) S.game = 2;
  if (typeof window.claude !== 'undefined') document.body.classList.add('inclaude');
  if (!TURN_HELP) { document.body.classList.add('nohelp'); $('#pcoachSeg').hidden = true; }
  if (typeof window.claude !== 'undefined') $('#rpBulkBox').hidden = true;   // the embedded viewer can't reach Showdown
  document.documentElement.style.setProperty('--sprites', `url(sprites.webp?v=${D.spv || D.rows})`);
  $('#sub').innerHTML = `<span class="desc">Vista previa, calculadora, equipos reales y análisis de repeticiones. </span>${esc(D.v)}`;
  $('#srcLine').textContent = `Uso y sets: ${D.src}. Equipos: ${D.teamsSrc.replace(/^Limitless: (.*)$/, '$1 (Limitless)')}. Regulación ${D.v}.`;
  await I18N.load(); bind(); renderAll(); connect(); lvInit(); welcome(); openShare();
  if ('serviceWorker' in navigator && /github\.io$|^localhost$/.test(location.hostname)) { try { navigator.serviceWorker.register('sw.js'); } catch (e) {} }
  updWatch();
})();
