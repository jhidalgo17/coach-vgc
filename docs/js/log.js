// Coach VGC: game log, importing games, stats. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- log ---------- */
function renderLog() {
  const c = calib(), pend = S.log.filter(g => !g.synced).length;
  $('#sendInfo').innerHTML = DB && UID ? (S.sendReq && S.sendReq.gids.length ? `<b>${S.sendReq.gids.length === 1 ? '1 partida lista' : S.sendReq.gids.length + ' partidas listas'} para Claude.</b> En un chat del proyecto Pokémon escribe «revisa mis partidas»: las paso a tu hoja de matchups y te digo qué patrones veo.` : pend ? `${pend === 1 ? '1 partida' : pend + ' partidas'} sin pasar a tu hoja. Pulsa «Enviar a Claude».` : S.log.length ? 'Todas tus partidas están ya en tu hoja.' : '') : '';
  $('#cal').innerHTML = ['Alta','Media','Baja'].map(t => `<div><span class="pill tier t-${t}">Fuerza ${t.toLowerCase()}</span><b>${c[t].n ? Math.round(100*c[t].w/c[t].n) + ' %' : '—'}</b><span class="small mut">${c[t].w}-${c[t].n - c[t].w} en ${c[t].n} partidas</span></div>`).join('');
  const LOGN = LOGALL ? Infinity : 60; $('#logMore').hidden = S.log.length <= 60; $('#logMore').textContent = LOGALL ? 'Ver solo las últimas 60' : `Ver las ${S.log.length} partidas`;
  $('#log tbody').innerHTML = S.log.slice().reverse().slice(0, LOGN).map(g => `<tr><td data-l="Fecha">${esc(g.date)}</td><td data-l="Juego">${g.mode === 'showdown' ? 'Showdown' : 'Champions'} ${g.fmt === 'bo3' ? 'Bo3 P' + esc(g.game) : 'Bo1'}${g.src === 'replay' ? ' · repetición' : g.src === 'import' ? ' · importada' : g.src === 'torneo' ? ' · torneo' : g.src === 'apuntar' ? ' · solo apuntar' : ''}${g.rival ? ' · vs ' + esc(g.rival) : ''}${g.elo ? ` · ${esc(g.elo)}` : ''}${g.replay && RP_URL.test(g.replay) ? ` <a href="${esc(g.replay)}" target="_blank" rel="noopener" title="Ver la repetición">▶</a>` : ''}</td>
    <td data-l="Rival"><span style="display:flex;flex-wrap:wrap">${(g.opp || []).map(id => `<span style="${g.oppBrought && g.oppBrought.length && !g.oppBrought.includes(id) ? 'opacity:.35' : ''}">${spr(id, 28)}</span>`).join('')}</span></td><td data-l="Llevé"><span style="display:flex;flex-wrap:wrap">${(g.plan || []).map(id => `<span style="${g.lead && g.lead.includes(id) ? 'outline:2px solid var(--red);border-radius:6px' : ''}">${spr(id, 28)}</span>`).join('') || '<span class="mut small">sin marcar</span>'}</span></td><td data-l="Fuerza">${esc(g.tier || '—')}</td>
    <td data-l="Resultado">${g.res === 'W' ? '<b style="color:var(--ok)">Victoria</b>' : '<b style="color:var(--bad)">Derrota</b>'}${g.synced ? ' <span class="small mut" title="Ya está en tu hoja">✓ hoja</span>' : ''}<details class="gnote"${g.note ? ' open' : ''}><summary class="small mut">${g.note ? 'Nota' : 'Añadir nota'}</summary><textarea data-gnote="${esc(g.gid)}" rows="2" aria-label="Nota">${esc(g.note || '')}</textarea></details></td>
    <td data-l="Causa">${g.res === 'L' ? `<select data-cause="${esc(g.gid)}" aria-label="Causa"><option value="">—</option>${['equipo','vista previa','juego','suerte'].map(x => `<option value="${x}"${g.cause === x ? ' selected' : ''}>${x}</option>`).join('')}</select>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">Elige un plan, juega y marca el resultado, o guarda una repetición.</td></tr>';
}

let LOGALL = false;
// CSV for Excel / Google Sheets: one row per game, names in the current language
function csvLog() {
  const N = ids => (ids || []).map(id => mon(id) ? mon(id).es : id).join(' / ');
  const en = I18N.lang === 'en', head = en ? ['Date', 'Game', 'Format', 'Game no.', 'Opponent', 'ELO', 'Result', 'Cause', 'Your lead', 'Your four', 'Your six', 'Their lead', 'Their four', 'Their six', 'Open sheets', 'Replay', 'Note', 'Flags']
    : ['Fecha', 'Juego', 'Formato', 'Partida', 'Rival', 'ELO', 'Resultado', 'Causa', 'Tu lead', 'Tus cuatro', 'Tus seis', 'Su lead', 'Sus cuatro', 'Sus seis', 'Hojas abiertas', 'Repetición', 'Nota', 'Avisos'];
  const rows = S.log.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)).map(g => [g.ts ? (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${d.toTimeString().slice(0, 5)}`)(new Date(g.ts)) : g.date, g.mode === 'showdown' ? 'Showdown' : 'Champions', g.fmt === 'bo3' ? 'Bo3' : 'Bo1', g.fmt === 'bo3' ? g.game : '', g.rival || '', g.elo || '',
    g.res === 'W' ? (en ? 'Win' : 'Victoria') : g.res === 'L' ? (en ? 'Loss' : 'Derrota') : '', g.cause || '', N(g.lead), N(g.plan), N(g.mine), N(g.oppLead), N(g.oppBrought), N(g.opp), gOts(g) ? (en ? 'Yes' : 'Sí') : 'No', g.replay || '', g.note || '', (g.flags || []).join(' | ')]);
  const q = v => { v = String(v == null ? '' : v); if (/^[=+@\t\r]|^-[^\s\d]/.test(v)) v = "'" + v;   // a name or note can't become a spreadsheet formula
    return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const txt = '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n');
  const fname = `coach-vgc-registro-${new Date().toISOString().slice(0, 10)}.csv`;
  if (typeof window.claude !== 'undefined' && window.claude.use) {   // embedded viewer: files are saved through its downloads capability
    window.claude.use('downloads').then(dl => dl ? dl.save({ filename: fname, data: txt }) : Promise.reject()).catch(() => copy(txt)); return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  catch (e) { copy(txt); }
}
// bulk import: every public VGC replay of a Showdown user that is not in the log yet
const RPI = { busy: false, stop: false };
function rpGameFrom(j, name) {
  const log = j.log || ''; if (!/\|player\|/.test(log)) return null;
  const R = Replay.parse(log); if (!R.winner) return null;
  const me = Object.keys(R.players).find(k => norm(R.players[k]) === norm(name)); if (!me) return null;
  const A = Replay.analyse(R, me, enEs), ids = rpIds, ts = (j.uploadtime || 0) * 1000 || Date.now();
  return Object.assign({ gid: gidNew(), ts, date: dateStr(ts), mode:'showdown', fmt: /bo3/i.test(j.format || R.format || '') ? 'bo3' : 'bo1', game:1, opp: ids(A.oppTeam), oppBrought: ids(A.oppBrought), oppLead: ids(A.oppLead), plan: ids(A.myBrought), lead: ids(A.myLead), tier:'—',
    res: A.won ? 'W' : 'L', cause: A.won ? '' : A.cause, src:'import', flags: A.flags.map(f => 'T' + f.turn + ' ' + f.text), replay: 'https://replay.pokemonshowdown.com/' + j.id, rid: j.id, rpDone: true }, rpExtra(R, A));
}
const bo3Number = () => bo3Sets(S.log).forEach(x => x.games.forEach((g, i) => { if (g.src === 'import') g.game = i + 1; }));
async function rpImportUser() {
  const msg = $('#rpBulkMsg'), btn = $('#rpBulk'), name = (S.sdName || '').trim();
  if (RPI.busy) { RPI.stop = true; return; }
  if (!name) { msg.textContent = 'Escribe primero tu nombre en Showdown.'; $('#sdName').focus(); return; }
  RPI.busy = true; RPI.stop = false; btn.textContent = 'Parar';
  const base = 'https://replay.pokemonshowdown.com/', have = new Set(S.log.map(ridOf).filter(Boolean)), list = [], added = [];
  let before = 0, bad = 0;
  try {
    for (let p = 0; p < 20 && !RPI.stop; p++) {
      msg.textContent = `Buscando tus repeticiones… ${list.length}`;
      const r = await fetch(`${base}search.json?user=${encodeURIComponent(name)}${before ? '&before=' + before : ''}`); if (!r.ok) throw new Error(r.status);
      const page = await r.json(); if (!Array.isArray(page) || !page.length) break;
      list.push(...page); if (page.length < 51) break; before = page[page.length - 1].uploadtime;
    }
    const todo = list.filter(x => x && typeof x.id === 'string' && /^[\w-]{1,120}$/.test(x.id) && !x.private && /vgc/i.test(x.format || x.id) && !have.has(x.id)).reverse();
    for (let i = 0; i < todo.length && !RPI.stop; i++) {
      msg.textContent = `Analizando ${i + 1} de ${todo.length}…`;
      try { const r = await fetch(base + todo[i].id + '.json'); if (!r.ok) throw new Error(r.status); const g = rpGameFrom(await r.json(), name); if (g) { added.push(g); have.add(g.rid); } else bad++; } catch (e) { bad++; }
    }
    const en = I18N.lang === 'en';
    msg.textContent = !list.length ? 'No encuentro repeticiones públicas de ese usuario.' : en ? `${added.length === 1 ? '1 new game' : added.length + ' new games'} in your log${bad ? ` (${bad} could not be read)` : ''}.${RPI.stop ? ' You stopped the import.' : ''}`
      : `${added.length === 1 ? '1 partida nueva' : added.length + ' partidas nuevas'} en tu registro${bad ? ` (${bad} sin poder leer)` : ''}.${RPI.stop ? ' Has parado la importación.' : ''}`;
  } catch (e) { msg.textContent = 'No he podido conectar con Showdown. Revisa la conexión y vuelve a probar.'; }
  if (added.length) { S.log.push(...added); S.log.sort((a, b) => (a.ts || 0) - (b.ts || 0)); bo3Number(); save(); renderLog(); if (DB && UID) added.forEach(g => updateGame(g)); }
  RPI.busy = false; btn.textContent = 'Importar mis repeticiones';
}
// sessions: games less than 2 hours apart
function sessionsOf(games) {
  const out = []; let cur = null;
  games.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach(g => { if (!(cur && (g.ts || 0) - cur.last < 2 * 3600e3)) { cur = { k: g.gid, games: [] }; out.push(cur); } cur.games.push(g); cur.last = g.ts || 0; });
  return out;
}
/* ---------- stats (dashboard) ---------- */
// the mistakes the replay analysis finds, grouped (each game keeps them as «T3 sentence»)
const MISTAKES = [
  [/^Doble ataque/, 'Doble ataque a quien se protege', 'Si puede protegerse, reparte: un ataque a cada hueco o ataque en área.'],
  [/que se protegió/, 'Atacar a una Protección', 'Piensa cuándo le toca protegerse: el primer turno de un Pokémon amenazado es el más probable.'],
  [/^Golpe Bajo/, 'Golpe Bajo fallido', 'No lo repitas si ya lo han visto: esperarán con Protección, cambio o estado.'],
  [/inmune/, 'Atacar a un inmune', 'Revisa tipo y habilidad del que entra antes de elegir objetivo.'],
  [/dos turnos seguidos/, 'Protección dos turnos seguidos', 'La segunda falla casi siempre: cambia o ataca.'],
  [/Campo Psíquico bloqueó|quedó bloqueada/, 'Prioridad bloqueada', 'Con Campo Psíquico o Cola Armadura delante, abre sin depender de prioridad.'],
  [/dañó a tu compañero/, 'Dañar a tu compañero', 'Antes de un ataque que da a todos, mira quién está a tu lado.'],
  [/tumbó a tus dos/, 'Perder dos de golpe', 'Contra ataques en área: Protección con uno o abre con quien lo resista.'],
  [/golpe supereficaz ese mismo turno/, 'Cambio castigado', 'Al cambiar, cuenta el ataque que más daño le haría al que entra.']];
const ST = { res:'', lead:'', opp:'', elo:'', fmt:'', ots:'', team:'', ses:'', arch:'' };
const sixOf = g => (g.mine || []).slice().sort().join('+');
const pairKey = a => (a || []).slice(0, 2).slice().sort().join('+');
const gOts = g => g.ots != null ? g.ots : g.fmt === 'bo3' && g.mode === 'showdown';
// Bo3 sets: consecutive Bo3 games against the same six (and the same player when known), within 3 hours
function bo3Sets(games) {
  const sets = []; let cur = null;
  games.filter(g => g.fmt === 'bo3').slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach(g => {
    const six = (g.opp || []).slice().sort().join();
    if (cur && cur.six === six && (!g.rival || !cur.rival || g.rival === cur.rival) && (g.ts || 0) - cur.last < 3 * 3600e3 && cur.games.length < 3 && cur.w < 2 && cur.l < 2) { cur.games.push(g); }
    else { cur = { six, rival: g.rival || '', games: [g], w: 0, l: 0 }; sets.push(cur); }
    cur.last = g.ts || 0; if (g.res === 'W') cur.w++; else if (g.res === 'L') cur.l++; if (g.rival) cur.rival = g.rival; });
  return sets;
}
// Opponent archetypes from their six, using each Pokémon's most used set (ability, or Mega ability; moves used by 25 %+)
const ARCH = [['rain','Lluvia'],['sun','Sol'],['sand','Arena'],['snow','Nieve'],['tr','Espacio Raro'],['tw','Viento Afín']];
function archOf(ids) {
  const W = { Rain:'rain', Sun:'sun', Sand:'sand', Snow:'snow' }, out = new Set();
  (ids || []).forEach(id => { const st = D.sets[id]; if (!st) return; const mg = st.mega ? megaById(st.mega) : null;
    const ab = mg ? mg.ab[0] : st.ab && st.ab[0]; if (WEATHER_AB[ab]) out.add(W[WEATHER_AB[ab]]);
    (st.mv || []).forEach(([m, p]) => { if (p >= 25 && m === 'trickroom') out.add('tr'); if (p >= 25 && m === 'tailwind') out.add('tw'); }); });
  return ARCH.map(([k]) => k).filter(k => out.has(k));
}
function renderStats() {
  const WL = I18N.lang === 'en' ? ['W', 'L'] : ['V', 'D'];
  const all = S.log.filter(g => g.res === 'W' || g.res === 'L');
  const leads = [...new Set(all.map(g => pairKey(g.lead)).filter(Boolean))], opps = [...new Set(all.flatMap(g => g.opp || []))].sort((a, b) => mon(a).es.localeCompare(mon(b).es));
  const sel = (k, lbl, opts) => `<label>${lbl}<select data-stk="${k}"><option value="">Todas</option>${opts.map(([v, t]) => `<option value="${esc(v)}"${ST[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const pairNm = k => k.split('+').map(id => mon(id).es).join(' + ');
  const SES = sessionsOf(all), sesOf = new Map(); SES.forEach(x => x.games.forEach(g => sesOf.set(g.gid, x.k)));
  const teams = [...new Set(all.map(sixOf).filter(Boolean))], sesLbl = x => `${x.games[0].date || ''} · ${x.games.length === 1 ? '1 partida' : x.games.length + ' partidas'}`;
  $('#stF').innerHTML = sel('res', 'Resultado', [['W', 'Victorias'], ['L', 'Derrotas']]) + sel('fmt', 'Formato', [['bo1', 'Bo1'], ['bo3', 'Bo3']]) + sel('ots', 'Hojas', [['1', 'Abiertas (OTS)'], ['0', 'Cerradas (CTS)']])
    + sel('lead', 'Tu lead', leads.map(k => [k, pairNm(k)])) + sel('opp', 'Pokémon rival', opps.map(id => [id, mon(id).es])) + sel('arch', 'Arquetipo rival', ARCH)
    + (teams.length > 1 ? sel('team', 'Tu equipo', teams.map(k => [k, pairNm(k).replace(/ \+ /g, ', ')])) : '') + (SES.length > 1 ? sel('ses', 'Sesión', SES.slice(-20).reverse().map(x => [x.k, sesLbl(x)])) : '')
    + `<label>ELO mínimo<input data-stk="elo" type="number" inputmode="numeric" min="0" step="50" value="${esc(ST.elo)}" placeholder="—"></label>${Object.values(ST).some(Boolean) ? '<button id="stClear">Quitar filtros</button>' : ''}`;
  { const d = $('#stFD'); if (!d.dataset.init) { d.dataset.init = 1; d.open = innerWidth > 600; } if (Object.values(ST).some(Boolean)) d.open = true; }   // phones: filters folded so your numbers come first
  const G = all.filter(g => (!ST.res || g.res === ST.res) && (!ST.fmt || g.fmt === ST.fmt) && (!ST.ots || String(+gOts(g)) === ST.ots) && (!ST.lead || pairKey(g.lead) === ST.lead)
    && (!ST.opp || (g.opp || []).includes(ST.opp)) && (!ST.elo || (g.elo || 0) >= +ST.elo) && (!ST.team || sixOf(g) === ST.team) && (!ST.ses || sesOf.get(g.gid) === ST.ses) && (!ST.arch || archOf(g.opp).includes(ST.arch)));
  if (!G.length) { $('#stOut').innerHTML = `<div class="empty">${all.length ? 'Ninguna partida con estos filtros.' : 'Aún no hay partidas en tu registro. Juega con el script de Showdown, guarda repeticiones o apunta tus partidas, y aquí verás tus números.'}</div>`; return; }
  const pc = (w, n) => n ? Math.round(100 * w / n) + ' %' : '—', wr = a => ({ n: a.length, w: a.filter(g => g.res === 'W').length });
  const t = wr(G), o = wr(G.filter(gOts)), c = wr(G.filter(g => !gOts(g)));
  const seq = G.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)); let streak = 0, best = 0, run = 0;
  seq.forEach(g => { run = g.res === 'W' ? run + 1 : 0; best = Math.max(best, run); });
  for (let k = seq.length - 1; k >= 0 && seq[k].res === seq[seq.length - 1].res; k--) streak++;
  const elos = seq.filter(g => g.elo), elo = elos.length ? elos[elos.length - 1].elo : null, eloD = elos.length > 1 ? elo - elos[0].elo : 0;
  const kpi = (v, l, sub) => `<div><span class="small mut">${l}</span><b>${v}</b>${sub ? `<span class="small mut">${sub}</span>` : ''}</div>`;
  let h = `<div class="st-k">${kpi(pc(t.w, t.n), 'Victorias', `${t.w}-${t.n - t.w} en ${t.n}`)}${kpi(pc(o.w, o.n), 'Con hojas abiertas', `${o.w}-${o.n - o.w}`)}${kpi(pc(c.w, c.n), 'Con hojas cerradas', `${c.w}-${c.n - c.w}`)}`
    + kpi(`${streak} ${seq[seq.length - 1].res === 'W' ? WL[0] : WL[1]}`, 'Racha actual', `mejor: ${best} victorias`) + (elo ? kpi(elo, 'ELO', eloD ? `${eloD > 0 ? '+' : ''}${eloD} desde la primera` : '') : '') + `</div>`;
  // MVP: of your Pokémon brought in at least 3 games (and a fifth of them), the one with the best win rate; ties go to the most played
  { const m = new Map(); G.forEach(g => (g.plan || []).forEach(id => { const e = m.get(id) || { id, n: 0, w: 0 }; e.n++; if (g.res === 'W') e.w++; m.set(id, e); }));
    const mv = [...m.values()].filter(e => mon(e.id) && e.n >= Math.max(3, Math.ceil(G.length / 5))).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0];
    if (mv) h += `<div class="mvp"><div class="who">${spr(mv.id, 112)}</div><div><span class="tag">MVP</span><h3>${esc(mon(mv.id).es)}</h3><p>${pc(mv.w, mv.n)} de victorias en ${mv.n} partidas</p><p class="small">El Pokémon que más ganas cuando lo llevas.</p></div></div>`; }
  // habits: win rate by time of day (morning 6-14, afternoon 14-20, night 20-6), when at least two of them have 3 games
  { const F3 = [['Mañana', h => h >= 6 && h < 14], ['Tarde', h => h >= 14 && h < 20], ['Noche', h => h >= 20 || h < 6]];
    const B = F3.map(([l, f]) => Object.assign({ l }, wr(G.filter(g => g.ts && f(new Date(g.ts).getHours())))));
    if (B.filter(b => b.n >= 3).length >= 2) { const top = B.filter(b => b.n >= 3).sort((a, b) => b.w / b.n - a.w / a.n)[0];
      h += `<div class="card" style="margin:0 0 12px"><h3 style="margin:0 0 6px">Tus hábitos</h3><p class="small mut" style="margin:0 0 8px">Cuándo juegas mejor (hora de tu dispositivo, con 3 partidas o más).</p><div class="hab">${B.map(b => `<div${b === top ? ' class="best"' : ''}><span class="small mut">${b.l}</span><b>${pc(b.w, b.n)}</b><span class="small mut">${b.n} partidas</span></div>`).join('')}</div></div>`; } }
  // tables: rows with games, record, win % bar; a row can set a filter
  const table = (title, rows, key, note) => !rows.length ? '' : `<div class="card"><h3 style="margin:0 0 6px">${title}</h3>${note ? `<p class="small mut" style="margin:0 0 6px">${note}</p>` : ''}<table class="st-t"><tbody>${rows.map(r => `<tr${key ? ` data-stf="${key}:${esc(r.k)}"` : ''}><td>${r.html}</td><td class="n">${r.w}-${r.n - r.w}</td><td class="n">${pc(r.w, r.n)}</td><td><div class="st-bar"><i style="width:${Math.round(100 * r.w / r.n)}%"></i></div></td></tr>`).join('')}</tbody></table></div>`;
  const group = (keyOf, many) => { const m = new Map(); G.forEach(g => (many ? keyOf(g) : [keyOf(g)]).forEach(k => { if (!k) return; const e = m.get(k) || { k, n: 0, w: 0 }; e.n++; if (g.res === 'W') e.w++; m.set(k, e); })); return [...m.values()]; };
  const sprs = ids => `<span class="st-sp">${ids.map(id => spr(id, 28)).join('')}</span>`;
  const L = group(g => pairKey(g.lead)).sort((a, b) => b.n - a.n).slice(0, 8).map(r => Object.assign(r, { html: sprs(r.k.split('+')) + ' <span class="small">' + esc(pairNm(r.k)) + '</span>' }));
  const bestL = group(g => pairKey(g.lead)).filter(r => r.n >= 3).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n).slice(0, 3).map(r => Object.assign(r, { html: sprs(r.k.split('+')) + ' <span class="small">' + esc(pairNm(r.k)) + '</span>' }));
  const M = group(g => g.oppBrought && g.oppBrought.length ? g.oppBrought : g.opp, true).filter(r => r.n >= 2).map(r => Object.assign(r, { html: sprs([r.k]) + ' <span class="small">' + esc(mon(r.k).es) + '</span>' }));
  const good = M.slice().sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n).slice(0, 6), bad = M.slice().sort((a, b) => a.w / a.n - b.w / b.n || b.n - a.n).slice(0, 6);
  const AR = group(g => archOf(g.opp), true).sort((a, b) => b.n - a.n).map(r => { const lab = ARCH.find(x => x[0] === r.k)[1];
    const bl = (() => { const m = new Map(); G.filter(g => archOf(g.opp).includes(r.k)).forEach(g => { const k = pairKey(g.lead); if (!k) return; const e = m.get(k) || { k, n: 0, w: 0 }; e.n++; if (g.res === 'W') e.w++; m.set(k, e); });
      return [...m.values()].filter(e => e.n >= 2).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0]; })();
    return Object.assign(r, { html: `<span class="small"><b>${esc(lab)}</b></span>` + (bl ? ` <span class="small mut" title="${esc(pairNm(bl.k))}: ${bl.w}-${bl.n - bl.w}">· lead ${sprs(bl.k.split('+'))}${bl.w}-${bl.n - bl.w}</span>` : '') }); });
  const R = group(g => g.rival).sort((a, b) => b.n - a.n).slice(0, 8).map(r => Object.assign(r, { html: esc(r.k) }));
  const F = group(g => (g.plan || []).slice().sort().join('+')).filter(r => r.k).sort((a, b) => b.n - a.n).slice(0, 5).map(r => Object.assign(r, { html: sprs(r.k.split('+')) }));
  const TM = teams.length > 1 || ST.team ? group(sixOf).sort((a, b) => b.n - a.n).slice(0, 8).map(r => Object.assign(r, { html: sprs(r.k.split('+')) })) : [];
  const RG = G.filter(g => g.flags), ER = MISTAKES.map(([re, label, tip]) => { const hit = RG.filter(g => g.flags.some(f => re.test(String(f).replace(/^T\d+ /, ''))));
    return { label, tip, n: hit.length, lost: hit.filter(g => g.res === 'L').length }; }).filter(e => e.n >= 2).sort((a, b) => b.n - a.n).slice(0, 5);
  if (ER.length) h += `<div class="card errs" style="margin:0 0 12px"><h3 style="margin:0 0 6px">Errores que repites</h3><p class="small mut" style="margin:0 0 8px">Los que ve el análisis automático, en ${RG.length} partidas analizadas.</p>${ER.map(e => `<div class="err"><p style="margin:0"><b>${esc(e.label)}</b> <span class="small mut">en ${e.n} partidas, ${e.lost} derrotas</span></p><p class="small" style="margin:0">${esc(e.tip)}</p></div>`).join('')}</div>`;
  h += `<div class="st-g">${table('Tus leads más jugados', L, 'lead')}${table('Tus leads que mejor funcionan', bestL, 'lead', 'Con 3 partidas o más.')}`
    + table('Matchups buenos', good, 'opp', 'Pokémon rivales que trajeron a la partida (2 partidas o más).') + table('Matchups malos', bad, 'opp', 'Los que más te cuestan: prepara un plan contra ellos.')
    + table('Contra cada arquetipo', AR, 'arch', 'Según los sets más usados de sus seis (clima por habilidad; Espacio Raro y Viento Afín si al menos un 25 % los lleva). Al lado, el lead que mejor te va contra él (2 partidas o más).')
    + table('Rivales que más te encuentras', R, '') + table('Tus cuatro más usados', F, '') + table('Tus equipos', TM, 'team', 'Cada seis distinto que has usado; pulsa para ver solo ese.') + `</div>`;
  // sessions: blocks of games less than 2 hours apart
  const SG = sessionsOf(G);
  if (SG.length > 1 || ST.ses) h += `<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px">Tus sesiones</h3><p class="small mut" style="margin:0 0 6px">Partidas con menos de 2 horas entre una y otra. Pulsa una para ver solo esa sesión.</p><table class="st-t"><tbody>${SG.slice(-8).reverse().map(x => { const r = wr(x.games), e = x.games.filter(g => g.elo), d = e.length > 1 ? e[e.length - 1].elo - e[0].elo : 0;
    return `<tr data-stf="ses:${esc(sesOf.get(x.games[0].gid) || x.k)}"><td><span class="small">${esc(x.games[0].date || '')}</span> <span class="small mut">${x.games.length === 1 ? '1 partida' : x.games.length + ' partidas'}</span></td><td>${x.games[0].mine ? sprs(x.games[0].mine) : ''}</td><td class="n">${r.w}-${r.n - r.w}</td><td class="n">${pc(r.w, r.n)}</td><td class="n">${d ? `${d > 0 ? '+' : ''}${d} ELO` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  // Bo3 by sets
  const sets = bo3Sets(G);
  const done = sets.filter(x => x.w === 2 || x.l === 2);   // only finished sets count; a set with games missing from the log is listed but not counted
  if (sets.length) { const g1w = done.filter(x => x.games[0].res === 'W'), g1l = done.filter(x => x.games[0].res === 'L'), won = x => x.w === 2;
    h += `<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px">Bo3 por sets</h3><div class="st-k">${kpi(pc(done.filter(won).length, done.length), 'Sets ganados', `${done.filter(won).length} de ${done.length}`)}${kpi(pc(g1w.length, done.length), 'Ganas la G1', '')}${kpi(pc(g1w.filter(won).length, g1w.length), 'Cierras tras ganar la G1', `${g1w.filter(won).length} de ${g1w.length}`)}${kpi(pc(g1l.filter(won).length, g1l.length), 'Remontas tras perder la G1', `${g1l.filter(won).length} de ${g1l.length}`)}</div>`
      + sets.slice(-8).reverse().map(x => `<div class="st-set"><b style="color:${won(x) ? 'var(--ok)' : x.l === 2 ? 'var(--bad)' : 'var(--mut)'}">${x.w}-${x.l}</b>${x.rival ? `<span class="small">${esc(x.rival)}</span>` : ''}<span style="display:flex">${x.six.split(',').map(id => spr(id, 24)).join('')}</span><span class="small mut">${x.games.map(g => (g.res === 'W' ? WL[0] : WL[1])).join(' · ')} · ${esc(x.games[0].date || '')}</span></div>`).join('') + `</div>`; }
  $('#stOut').innerHTML = h;
}
