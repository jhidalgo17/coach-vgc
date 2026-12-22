// Coach VGC: team preview against the opponent. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- preview ---------- */
function loadOppSheet(txt) {
  const { team, errs } = parsePaste(txt); if (!team.length) return errs;
  S.opp = []; S.megaUsed = null; S.cur = curNew(); S.chosen = null; S.cell = null; S.calc = null;
  for (const t of team) {
    if (S.opp.some(o => o.id === t.id)) continue; const mg = megaForItem(t.id, t.it);
    const flags = new Set(t.mv); flags.add(mg ? mg.ab[0] : t.ab);
    S.opp.push({ id:t.id, mega: mg ? mg.id : null, flags, sheet:{ it:t.it, ab:t.ab, nat:t.nat, sp:t.sp, mv:t.mv } });
  }
  renderPreview(); save(); return errs;
}
function addOpp(id) { if (S.opp.length >= 6 || S.opp.some(o => o.id === id)) return; const s = D.sets[id]; const mega = s && s.mega ? s.mega : null; S.opp.push({ id, mega, flags: Engine.oppDefaults(D, id, mega).flags }); S.chosen = null; renderPreview(); save(); if (S.opp.length === 6 && S.team.length >= 4) { S.play = null; openPlay(); } }
const megaOptions = id => D.megas.filter(x => x.base === id || x.base === id.replace(/eternal$/,'') || (x.base === 'tatsugiri' && id.startsWith('tatsugiri')));
function analyse() {
  if (!S.opp.length || S.team.length < 4) { S.res = null; return; }
  const games = S.fmt === 'bo3' ? S.games.slice(0, S.game).filter(g => g.res) : [];
  const seen = new Set(games.flatMap(g => g.brought));
  const opp = S.opp.map(o => ({ id:o.id, mega:oMega(o), flags:o.flags, item: o.sheet ? o.sheet.it : undefined, baseAb: o.sheet ? o.sheet.ab : undefined, w: !games.length ? 1 : seen.has(o.id) ? 1.35 : 0.75 }));
  try { S.res = Engine.analyse(D, S.team, opp); } catch (e) { console.error(e); S.res = null; }
}
function renderBoard() {
  const plan = S.res && S.helper ? (S.chosen != null ? S.res.top[S.chosen] : S.res.top[0]) : null;
  $('#oppRow').innerHTML = Array.from({length:6}, (_, i) => { const o = S.opp[i]; if (!o) return `<div class="slot"><span class="mut small">${i+1}</span></div>`;
    const m = mon(o.id), mg = oMega(o); return `<div class="slot f${S.megaUsed && S.megaUsed !== o.id && o.mega ? ' nomega' : ''}"><button class="ed" data-oe="${i}" aria-label="Ajustar ${esc(m.es)}">${spr(mg || o.id, 64)}<span class="nm">${esc(m.es)}</span></button><button class="x" data-ox="${i}" aria-label="Quitar ${esc(m.es)}">×</button></div>`; }).join('');
  $('#myRow').innerHTML = !S.team.length ? Array.from({length:6}, () => '<div class="slot"><span class="mut small">—</span></div>').join('') : S.team.map((t, i) => { const m = mon(t.id); let cls = 'slot f'; if (plan) cls += plan.L.includes(i) ? ' lead' : plan.back.includes(i) ? ' back' : ' out';
    return `<div class="${cls}">${tspr(t, 56)}<span class="nm">${esc(m ? m.es : t.id)}</span></div>`; }).join('');
  const oms = S.opp.filter(o => o.mega);
  $('#megaPick').innerHTML = oms.length >= 2 ? `<div class="card" style="display:grid;gap:8px"><b class="small">El rival lleva ${oms.length} megapiedras y solo una puede megaevolucionar. ¿Cuál lo ha hecho?</b><div class="chips">${oms.map(o => `<button data-mu="${o.id}" aria-pressed="${S.megaUsed === o.id}" style="display:flex;align-items:center;gap:4px;${S.megaUsed === o.id ? 'border-color:var(--red);box-shadow:0 0 0 2px var(--red)' : ''}">${spr(o.mega, 32)}${esc(megaById(o.mega).es)}</button>`).join('')}<button data-mu="" style="${!S.megaUsed ? 'border-color:var(--red);box-shadow:0 0 0 2px var(--red)' : ''}">Aún ninguna</button></div><span class="small mut">${S.megaUsed ? 'El resto se calcula sin megaevolucionar.' : 'Mientras no lo sepas, el coach cuenta lo peor: que cualquiera puede megaevolucionar.'}</span></div>` : '';
  const q = norm($('#q').value);
  let list = D.mons.slice().sort((a, b) => usage(b.id) - usage(a.id) || a.es.localeCompare(b.es, 'es'));
  if (q) list = list.filter(m => norm(m.es).includes(q) || norm(m.en).includes(q));
  $('#grid').innerHTML = list.map(m => { const u = usage(m.id); const dis = S.opp.some(o => o.id === m.id) || S.opp.length >= 6;
    return `<button class="gi" data-add="${m.id}" aria-disabled="${dis}" title="${esc(m.es)}${u ? ' · ' + u + ' % de equipos' : ''}">${u ? `<span class="u">${Math.round(u)}%</span>` : ''}${spr(m.id, 52)}<span>${esc(m.es)}</span></button>`; }).join('') || '<p class="mut">Ningún Pokémon legal coincide.</p>';
  $('#pickInfo').textContent = `${list.length} de ${D.mons.length} Pokémon legales. Arriba, los más usados en torneos ${S.fmt === 'bo3' ? 'Bo3' : 'Bo1'} (${D.v}).`;
}
function calib() { const c = { Alta:{n:0,w:0}, Media:{n:0,w:0}, Baja:{n:0,w:0} }; S.log.forEach(g => { if (c[g.tier]) { c[g.tier].n++; if (g.res === 'W') c[g.tier].w++; } }); return c; }
// your own results with that lead (any rival), from the log
function leadRecord(ids) {
  const k = ids.slice().sort().join('+'), G = S.log.filter(g => (g.res === 'W' || g.res === 'L') && pairKey(g.lead) === k); if (!G.length) return '';
  const w = G.filter(g => g.res === 'W').length;
  return `<p class="small" style="margin:0">Con este lead en tu registro: <b style="color:${w * 2 >= G.length ? 'var(--ok)' : 'var(--bad)'}">${w}-${G.length - w}</b></p>`;
}
// what the rival will probably open and bring (Engine.predict, fitted on real team previews)
function renderGuess() {
  const el = $('#guess'), r = S.res, P = r && r.pred;
  if (!P || S.opp.length < 6 || S.team.length < 4) { el.innerHTML = ''; return; }
  const nm = j => esc(r.oppP[j].mon.es), face = (j, px) => { const o = r.oppP[j]; return spr(o.mega ? o.mega.id : o.id, px); }, pc = p => Math.round(100 * p) + ' %';
  const order = r.oppP.map((_, j) => j).sort((a, b) => P.bring[b] - P.bring[a]);
  el.innerHTML = `<div class="card guess"><h3>Lo que probablemente saque</h3>
    <div class="gleads">${P.leads.slice(0, 3).map((q, k) => `<div class="glead${k ? '' : ' first'}">${q.ix.map(j => face(j, k ? 40 : 52)).join('')}<span class="small"><b>${q.ix.map(nm).join(' + ')}</b> · ${pc(q.p)}</span></div>`).join('')}</div>
    <p class="small" style="margin:0"><b>Trae a la partida:</b></p>
    <div class="gbring">${order.map(j => `<div class="${order.indexOf(j) < 4 ? '' : 'out'}" title="${nm(j)}">${face(j, 40)}<span class="small">${pc(P.bring[j])}</span></div>`).join('')}</div>
    <p class="small mut" style="margin:0">Estimación por el papel de cada Pokémon y los duelos, probada con 129 vistas previas reales de Bo3: acierta las dos de salida 1 de cada 5 veces y las tiene entre sus tres primeras la mitad. Los planes de abajo ya la tienen en cuenta.</p></div>`;
}
// a plan against the things that usually cost the most: Trick Room, rain and Rillaboom's terrain
function renderCounter() {
  const el = $('#counter'), r = S.res; if (!r || S.team.length < 4) { el.innerHTML = ''; return; }
  const setters = f => r.oppP.map((o, j) => [o, j]).filter(([o]) => f(o)).map(x => x[1]);
  const T = [];
  const tr = setters(o => o.flags.has('trickroom'));
  if (tr.length) T.push({ name:'Espacio Raro', js:tr, arch:'tr', stop: m => m.moves.filter(x => Engine.TR_ANSWER.includes(x.id)),
    tip:'Frénalo el turno en que lo ponga (Sorpresa, Mofa, Otra Vez) o gasta sus turnos con Protección y cambios. No uses Viento Afín con Espacio Raro activo.' });
  const rain = setters(o => o.ab === 'drizzle');
  if (rain.length) T.push({ name:'Lluvia', js:rain, arch:'rain', stop: m => m.wx && m.wx !== 'rain' ? [{ id:'__wx' }] : [],
    tip:'El clima que manda es el del último en entrar. No dejes tu Mega de sol en el campo si su setter puede volver: guárdala para cuando ya no pueda, o golpéalo antes.' });
  const gr = setters(o => o.ab === 'grassysurge');
  if (gr.length) T.push({ name:'Rillaboom y Campo de Hierba', js:gr, has:'rillaboom', stop: () => [],
    tip:'Su Fitoimpulso tiene prioridad y tu Terremoto hace la mitad. No dejes delante a quien sea débil a Planta y esté tocado; presiónalo en cuanto entre.' });
  const armor = r.oppP.filter(o => ['armortail','dazzling','queenlymajesty'].includes(o.ab)).map(o => o.mon.es);
  const uniq = a => [...new Set(a)];
  el.innerHTML = T.map(t => {
    const G = S.log.filter(g => (g.res === 'W' || g.res === 'L') && (t.arch ? archOf(g.opp).includes(t.arch) : (g.opp || []).includes(t.has)));
    const w = G.filter(g => g.res === 'W').length;
    const by = new Map(); G.forEach(g => { const k = pairKey(g.lead); if (!k) return; const e = by.get(k) || { k, n:0, w:0 }; e.n++; if (g.res === 'W') e.w++; by.set(k, e); });
    const best = [...by.values()].filter(e => e.n >= 3 && e.w * 2 >= e.n).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0];
    const stop = [], hit = [], fear = [];
    r.myP.forEach((m, i) => {
      t.stop(m).forEach(x => stop.push(x.id === '__wx' ? `${m.mon.es} (cambia el clima)` : `${m.mon.es} (${mvEs(x.id)})`));
      const best = t.js.map(j => r.M[i][j].mine).sort((a, b) => b.v - a.v)[0];
      if (best && best.v >= 1.4 && best.mv) hit.push([best.v, `${m.mon.es} (${mvEs(best.mv.id)})`]);
      if (t.js.some(j => r.M[i][j].theirs.v >= 2.2)) fear.push(m.mon.es);
    });
    const line = (label, list) => list.length ? `<p class="small" style="margin:0"><b>${label}:</b> ${uniq(list).map(esc).join(', ')}</p>` : '';
    return `<div class="card counter"><h3>Contra ${esc(t.name)}</h3>
      <p class="small mut" style="margin:0">Lo pone: ${uniq(t.js.map(j => r.oppP[j].mon.es)).map(esc).join(', ')}${G.length ? ` · tu registro: ${w}-${G.length - w}` : ''}</p>
      ${line('Lo cortan', stop)}${line('Le pegan fuerte', hit.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]))}${line('Cuidado', fear)}
      ${best ? `<p class="small" style="margin:0"><b>El lead que mejor te ha ido:</b> ${best.k.split('+').map(id => esc(mon(id).es)).join(' + ')} (${best.w}-${best.n - best.w})</p>` : ''}
      ${t.arch === 'tr' && armor.length && r.myP.some(m => m.ab === 'prankster') ? `<p class="small" style="margin:0;color:var(--bad)">${esc(armor.join(', '))} bloquea tu prioridad: no cuentes con Bromista ni con Sorpresa a su lado.</p>` : ''}
      <p class="small mut" style="margin:0">${esc(t.tip)}</p></div>`;
  }).join('');
}
function renderPlans() {
  const el = $('#plans');
  if (S.team.length < 4) { el.innerHTML = `<div class="empty"><p style="margin:0 0 10px">Primero elige tu equipo: carga uno de los equipos del meta o pega el tuyo.</p><div class="res"><button class="pri" data-goto="teams">Ver equipos del meta</button><button data-goto="team">Pegar mi equipo</button></div></div>`; $('#planNote').textContent = ''; return; }
  if (S.opp.length < 2 || !S.res) { el.innerHTML = `<div class="empty">Añade al menos dos Pokémon del rival (mejor los seis) y aparecerán los tres mejores planes.</div>`; $('#planNote').textContent = ''; return; }
  const r = S.res, best = r.top[0].score, cal = calib();
  el.innerHTML = r.top.map((p, k) => { const pct = Math.max(6, Math.round(100 * p.score / Math.max(best, 0.01)));
    const mine = cal[p.tier]; const rec = mine.n ? `Tu registro con planes de fuerza ${p.tier.toLowerCase()}: ${mine.w}-${mine.n - mine.w} (${Math.round(100*mine.w/mine.n)} %)` : `Aún no tienes partidas con planes de fuerza ${p.tier.toLowerCase()}`;
    const pos = p.why.filter(w => w[0] === '+').slice(0, 4), neg = p.why.filter(w => w[0] === '-').slice(0, 4);
    return `<article class="card plan${S.chosen === k ? ' sel' : ''}"><div class="lbl"><h3>Plan ${k+1}</h3><span class="pill tier t-${p.tier}">Fuerza ${p.tier.toLowerCase()}</span></div>
      <div class="four"><div><small>Abre</small><div class="ld">${p.L.map(i => tspr(S.team[i], 60)).join('')}</div></div><div><small>Detrás</small><div class="bk">${p.back.map(i => tspr(S.team[i], 46)).join('')}</div></div></div>
      <div class="small"><b>${p.L.map(i => esc(mon(S.team[i].id).es)).join(' + ')}</b> · detrás ${p.back.map(i => esc(mon(S.team[i].id).es)).join(' y ')}</div>
      <div class="meter" title="Puntuación relativa al mejor plan"><i style="width:${pct}%"></i></div>
      <ul class="why">${pos.map(w => `<li class="p">${esc(w[1])}</li>`).join('')}${neg.map(w => `<li class="n">${esc(w[1])}</li>`).join('')}${!pos.length && !neg.length ? '<li class="p">Cubre bien a sus seis por tipos y velocidad</li>' : ''}</ul>
      <p class="small mut" style="margin:0">${rec}</p>${leadRecord(p.L.map(i => S.team[i].id))}
      ${S.chosen === k ? `<p class="small" style="margin:0"><b>Elegido.</b> Pulsa «Jugar» y el ayudante empieza con este plan.</p>` : `<button data-choose="${k}">Llevo este plan</button>`}</article>`; }).join('');
  const unk = S.opp.filter(o => !D.sets[o.id]).length;
  $('#planNote').textContent = unk ? `${unk} de sus Pokémon no tienen datos de uso: toca su icono y marca lo que diga su hoja.` : 'Sets según uso de torneos y listas reales; corrígelos con su hoja tocando su icono.';
}
function renderMatrix() {
  const r = S.res; if (!r) { $('#matrix').innerHTML = `<p class="mut">${S.team.length < 4 ? 'Elige tu equipo para ver los duelos.' : 'Añade rivales para ver los duelos.'}</p>`; $('#cellInfo').innerHTML = ''; return; }
  const head = `<tr><td></td>${r.oppP.map(o => `<th>${spr(o.mega ? o.mega.id : o.id, 34)}</th>`).join('')}</tr>`;
  const rows = r.myP.map((m, i) => `<tr><th>${spr(m.mega ? m.mega.id : m.id, 34)}</th>${r.M[i].map((c, j) => { const s = Engine.symbol(c.v); return `<td class="c c-${s}${S.cell && S.cell[0] === i && S.cell[1] === j ? ' on' : ''}" data-cell="${i},${j}" tabindex="0">${s === 'o' ? '○' : s === 'x' ? '✕' : '–'}</td>`; }).join('')}</tr>`).join('');
  $('#matrix').innerHTML = `<table class="mx">${head}${rows}</table>`;
  if (S.cell && r.M[S.cell[0]] && r.M[S.cell[0]][S.cell[1]]) { const [i, j] = S.cell, c = r.M[i][j], m = r.myP[i], o = r.oppP[j];
    $('#cellInfo').innerHTML = `<div class="card" style="display:grid;gap:6px"><b>${esc(m.mon.es)} contra ${esc(o.mon.es)}</b>
      <span>Tu mejor golpe: ${c.mine.mv ? esc(mvEs(c.mine.mv.id)) : 'ninguno útil'} · el suyo: ${c.theirs.mv ? esc(c.theirs.mv.id.startsWith('__') ? 'STAB ' + TYES[c.theirs.mv.t] : mvEs(c.theirs.mv.id)) : 'ninguno útil'}</span>
      <span>Velocidad: tú ${m.spe.max} · él ${o.spe.min}-${o.spe.max}</span><button data-tocalc="${i},${j}">Calcular daño exacto</button></div>`; }
  else $('#cellInfo').innerHTML = '';
}
function renderRules() {
  const r = S.res; const A = [], R = [];
  if (!r) { $('#alerts').innerHTML = ''; $('#rules').innerHTML = '<li class="mut">Añade rivales.</li>'; return; }
  const who = f => r.oppP.filter(o => o.flags.has(f)).map(o => o.mon.es);
  const chip = (t, n) => A.push(`<span class="pill" style="background:var(--badb);color:var(--bad)">${esc(t)}${n ? ' · ' + esc(n) : ''}</span>`);
  const rule = t => R.push(`<li class="alert">${t}</li>`);
  if (r.ctx.psychic) { chip('Campo Psíquico', who('psychicsurge').join(', ')); rule('<b>Campo Psíquico:</b> Sorpresa, Golpe Bajo, Acua Jet y demás prioridad fallan contra objetivos en el suelo. Abre sin depender de ellos.'); }
  ['armortail','dazzling','queenlymajesty'].forEach(a => { const w = who(a); if (w.length) { chip(abEs(a), w.join(', ')); rule(`<b>${esc(abEs(a))} (${esc(w.join(', '))}):</b> bloquea tu prioridad contra él y su compañero.`); } });
  if (r.trSetters) { const w = who('trickroom'); chip('Espacio Raro', w.join(', ')); rule(`<b>Espacio Raro (${esc(w.join(', '))}):</b> si tumbar al setter deja entrar gratis a su atacante, no lo hagas; agota los turnos con Protección y cambios. Ten a mano Mofa, Sorpresa o Sellar.`); }
  if (r.twSetters) { const w = who('tailwind'); chip('Viento Afín', w.join(', ')); rule(`<b>Viento Afín (${esc(w.join(', '))}):</b> dura 4 turnos contando el de uso; si no puedes responder, gasta turnos con Protección.`); }
  if (r.intim) { const w = who('intimidate'); chip('Intimidación', w.join(', ')); rule(`<b>Intimidación (${esc(w.join(', '))}):</b> Competitivo y Tenacidad la castigan; cuenta la bajada en tus cálculos físicos.`); }
  if (r.wideguard) { const w = who('wideguard'); chip('Vasta Guardia', w.join(', ')); rule(`<b>Vasta Guardia (${esc(w.join(', '))}):</b> antes de un ataque en área, mira si la tiene en campo.`); }
  if (r.redirect) { const w = who('followme').concat(who('ragepowder')); chip('Redirección', w.join(', ')); rule(`<b>Redirección (${esc(w.join(', '))}):</b> tus ataques a un solo objetivo irán a él; usa ataques en área o tumba primero al que redirige.`); }
  if (r.ctx.grassy) { chip('Campo de Hierba', who('grassysurge').join(', ')); rule('<b>Campo de Hierba:</b> Terremoto hace la mitad a objetivos en el suelo y su Fitoimpulso tiene prioridad.'); }
  if (r.oppWeather) { chip('Clima', { rain:'lluvia', sand:'arena', snow:'nieve', sun:'sol' }[r.oppWeather]); if (S.team.some(t => t.it === 'charizarditey')) rule('<b>Guerra de clima:</b> gana el último en entrar. Si su setter puede volver a sacar su clima, retrasa la Mega de Charizard Y.'); }
  if (r.commander) { chip('Comandar'); rule('<b>Dondozo + Tatsugiri:</b> en M-D, con Comandar, lo que apunta al hueco de Tatsugiri va a Dondozo y los ataques en área le pegan sin reducción.'); }
  const fo = who('fakeout'); if (fo.length) chip('Sorpresa', fo.join(', '));
  if (who('soundproof').length) rule(`<b>Insonorizar (${esc(who('soundproof').join(', '))}):</b> Vozarrón y demás sonido no le afectan.`);
  if (who('goodasgold').length) rule(`<b>Cuerpo Áureo (${esc(who('goodasgold').join(', '))}):</b> inmune a tus movimientos de estado (Otra Vez, Mofa…).`);
  if (r.oppP.some(o => o.types.includes('Dark')) && S.team.some(t => t.ab === 'prankster')) rule('<b>Bromista:</b> tus movimientos de estado con prioridad no afectan a sus Pokémon de tipo Siniestro.');
  if (S.team.some(t => t.mv.includes('suckerpunch'))) rule('<b>Golpe Bajo:</b> falla si cambian o usan estado. No lo repitas si ya lo han visto.');
  rule('<b>Dos jugadas igual de buenas:</b> elige la que hace algo; Protección «por si acaso» suele regalar el turno.');
  rule('<b>¿Dudas quién es más rápido?</b> Compruébalo con una jugada segura antes de comprometerte.');
  $('#alerts').innerHTML = A.join('') || '<span class="mut small">Nada especial detectado.</span>'; $('#rules').innerHTML = R.join('');
}
// Bo3 notes: one free note per game (kept with the set), with a one-tap line for the lead you marked
function bo3LeadNote(g) { return (I18N.lang === 'en' ? 'Led with ' : 'Abrió con ') + g.lead.map(id => I18N.lang === 'en' ? mon(id).en : mon(id).es).join(' + '); }   // goes into the user's own text, so already in their language
function renderBo3() {
  if (S.fmt !== 'bo3') return;
  const W = S.games.filter(g => g.res === 'W').length, L = S.games.filter(g => g.res === 'L').length;
  $('#games').innerHTML = S.games.map((g, k) => `<div class="g${S.game === k ? ' on' : ''}"><div class="lbl"><b>Partida ${k+1}</b><span class="small">${g.res === 'W' ? '✔ Victoria' : g.res === 'L' ? '✘ Derrota' : (S.game === k ? 'En juego' : '')}</span></div>
    <div class="mini">${S.opp.map(o => { const st = g.lead.includes(o.id) ? 'l' : g.brought.includes(o.id) ? 'b' : ''; return `<button class="${st}" data-g="${k}" data-gid="${o.id}" aria-label="${esc(mon(o.id).es)}: ${st === 'l' ? 'abrió' : st === 'b' ? 'lo trajo' : 'no marcado'}">${spr(o.id, 34)}</button>`; }).join('')}</div>
    ${g.plan ? `<div class="small">Llevaste: ${g.plan.map(id => spr(id, 26)).join('')}</div>` : ''}
    <textarea data-bnote="${k}" rows="3" maxlength="500" aria-label="Notas de la partida ${k+1}" placeholder="Notas: abrió con…, guarda Espacio Raro detrás…">${esc(g.note || '')}</textarea>
    ${g.lead.length === 2 && !(g.note || '').includes(bo3LeadNote(g)) ? `<button class="small" data-bnadd="${k}">+ ${esc(bo3LeadNote(g))}</button>` : ''}<button data-gsel="${k}">${S.game === k ? 'Partida actual' : 'Ir a esta partida'}</button></div>`).join('');
  const T = []; const g0 = S.games.slice(0, S.game).filter(g => g.res);
  if (W === 2 || L === 2) T.push(`<li class="alert"><b>Serie ${W === 2 ? 'ganada' : 'perdida'} ${W}-${L}.</b> Apunta 3 líneas antes de la siguiente.</li>`);
  else if (g0.length) { const last = g0[g0.length - 1];
    T.push(last.res === 'W' ? '<li class="alert"><b>Ganaste la anterior:</b> espera que adapten su vista previa contra tu lead. Si repites, que sea a propósito; el plan 2 es tu alternativa.</li>' : '<li class="alert"><b>Perdiste la anterior:</b> marca la causa (equipo, vista previa, juego o suerte) antes de cambiar nada.</li>');
    const seen = new Set(g0.flatMap(g => g.brought)); if (seen.size) T.push(`<li class="alert"><b>Ya han traído:</b> ${[...seen].map(id => esc(mon(id).es)).join(', ')}. Pesan más, pero pueden traer los seis.</li>`);
    const leads = g0.map(g => g.lead.slice().sort().join()).filter(Boolean); if (leads.length >= 2 && leads.every(l => l === leads[0])) T.push('<li class="alert"><b>Abre siempre igual:</b> prepara la respuesta directa a esa lead.</li>'); }
  else T.push('<li class="alert"><b>Partida 1:</b> juega tu plan más sólido y apunta qué trae y con qué abre.</li>');
  S.games.slice(0, S.game).forEach((g, k) => { if ((g.note || '').trim()) T.push(`<li class="alert"><b>Tus notas de la partida ${k + 1}:</b> ${esc(g.note.trim())}</li>`); });
  $('#bo3tips').innerHTML = T.join('');
}
const curNew = () => ({ brought:[], lead:[], oB:[], oL:[], note:'', start:null });
function cycle(B, L, id, max) { if (L.includes(id)) { L.splice(L.indexOf(id), 1); B.splice(B.indexOf(id), 1); } else if (B.includes(id)) { if (L.length < 2) L.push(id); else B.splice(B.indexOf(id), 1); } else if (B.length < max) B.push(id); }
function renderCur() {
  const el = $('#cur'); if (!S.cur) S.cur = curNew();
  if (!S.opp.length) { el.hidden = true; return; } el.hidden = false;
  const going = S.play && S.play.step > 1;
  el.innerHTML = `<div class="lbl"><h3>${going ? `Partida en curso · turno ${S.play.turn}` : 'Lista para jugar'}</h3></div>
    <p class="small mut" style="margin:0">${going ? 'Sigue donde lo dejaste.' : TURN_HELP ? 'El ayudante te dice qué llevar y, cada turno, qué hacer con tus dos Pokémon. Con «Solo apuntar» registras la partida sin consejos.' : 'Te dice qué cuatro llevar y con quién abrir; durante la partida apuntas quién sale y qué hace, y al acabar se analiza en Repasar.'}</p>
    <button class="pri cta" data-play>${going ? 'Volver a la partida' : 'Jugar esta partida'}</button>`;
}
function renderPreview() { analyse(); renderBoard(); renderCur(); if (S.helper) { renderGuess(); renderPlans(); renderCounter(); renderOppSpeed(); renderDmgSheet(); renderMatrix(); renderRules(); } renderBo3(); }
function openOpp(i) {
  const o = S.opp[i], m = mon(o.id), st = D.sets[o.id], megas = megaOptions(o.id);
  const all = [...new Set([...m.lm.filter(x => FLAGES[x]), ...m.ab])];
  const src = st ? (o.mega && st.alt && st.alt.mega === o.mega ? st.alt : (st.mega && st.alt && !o.mega ? st.alt : st)) : null;
  $('#dlg').innerHTML = `<form method="dialog" style="display:grid;gap:12px"><div style="display:flex;gap:10px;align-items:center">${spr(o.id, 64)}<div><h3>${esc(m.es)}</h3><div class="chips">${m.ty.map(tyChip).join('')}</div></div></div>
    ${megas.length ? `<label>Megaevolución en su hoja<select id="dMega"><option value="">Sin Mega</option>${megas.map(x => `<option value="${x.id}"${o.mega === x.id ? ' selected' : ''}>${esc(x.es)}</option>`).join('')}</select></label>` : ''}
    ${o.sheet ? `<p class="small" style="margin:0"><b>Hoja real:</b> ${esc(itEs(o.sheet.it) || 'sin objeto')} · ${esc(abEs(o.sheet.ab))} · ${o.sheet.mv.map(x => esc(D.moves[x] ? D.moves[x].es : x)).join(', ')}</p>` : src ? `<p class="small mut" style="margin:0">${src.src === 'lists' ? `En ${src.n} listas reales de esta semana` : src.src === 'limitless' ? `Set más usado en torneos (Limitless${src.n ? ', ' + src.n + ' equipos' : ''})` : 'Set más usado (Pikalytics)'}: ${esc(itEs(src.it[0]))} ${src.it[1]} % · ${esc(abEs(src.ab[0]))} · ${src.mv.slice(0,6).map(([x,p]) => esc(mvEs(x)) + ' ' + p + ' %').join(', ')}</p>` : '<p class="small mut" style="margin:0">Sin datos de uso: marca lo que veas en su hoja abierta.</p>'}
    <div><b class="small">Marca lo que lleva según su hoja</b><div class="chips" style="margin-top:6px">${all.map(f => `<label class="pill" style="border:1px solid var(--line);padding:6px 10px;min-height:36px;display:flex;color:var(--ink)"><input type="checkbox" style="width:auto;min-height:0" data-fl="${f}"${o.flags.has(f) ? ' checked' : ''}> ${esc(FLAGES[f] || abEs(f))}</label>`).join('')}</div></div>
    <button value="ok" class="pri">Aplicar</button></form>`;
  const dlg = $('#dlg'); dlg.showModal();
  dlg.onclose = () => { const mg = $('#dMega'); if (mg && mg.value !== (o.mega || '')) { o.mega = mg.value || null; o.flags = Engine.oppDefaults(D, o.id, o.mega).flags; }
    else { const f = new Set(); dlg.querySelectorAll('[data-fl]').forEach(c => { if (c.checked) f.add(c.dataset.fl); }); o.flags = f; } renderPreview(); save(); };
}
const gidNew = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dateStr = ts => { const d = ts ? new Date(ts) : new Date(); return d.toLocaleDateString('es-ES', { day:'2-digit', month:'2-digit' }) + ' ' + d.toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' }); };
