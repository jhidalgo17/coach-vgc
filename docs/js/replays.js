// Coach VGC: replay analysis. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- replays ---------- */
let RP = null, rpPending = {};
function extractLog(txt) { if (/battle-log-data/.test(txt)) { const m = txt.match(/class="battle-log-data">([\s\S]*?)<\/script>/); if (m) return m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'); } try { const j = JSON.parse(txt); if (j.log) return j.log; } catch (e) {} return txt; }
function runReplay(txt, demo) {
  const log = extractLog(txt); if (!/\|player\|/.test(log)) { $('#rpOut').innerHTML = '<div class="empty">No parece un log de Showdown. Sube el archivo descargado o pega el texto del enlace terminado en .log.</div>'; return; }
  const R = Replay.parse(log); const name = norm(S.sdName || '');
  let me = Object.keys(R.players).find(k => norm(R.players[k]) === name);
  RP = { R, me: me || (demo ? 'p1' : null), demo: !!demo, link: rpPending.link || '', gid: rpPending.gid || '' }; rpPending = {}; renderReplayOut();
}
const rpIds = arr => arr.map(n => { const m = monEn(n); return m ? m.id : norm(n); });
// the helper game this replay belongs to: the one just saved with its link, or a recent helper game against the same six
function rpLinked(A) {
  if (RP.demo) return null; if (RP.gid) return S.log.find(g => g.gid === RP.gid) || null;
  const opp = rpIds(A.oppTeam).sort().join();
  return S.log.slice().reverse().find(g => g.hist && g.hist.length && g.src !== 'replay' && g.mode === 'showdown' && Date.now() - g.ts < 3 * 864e5 && g.opp.slice().sort().join() === opp) || null;
}
// compare what the helper advised each turn with what you actually did in the replay
function coachVsYou(g, R, A) {
  const out = []; let n = 0; const idOf = e => (monEn(e.sp) || {}).id;
  (Array.isArray(g.hist) ? g.hist : []).forEach(h => Object.entries((h && h.a) || {}).forEach(([id, adv]) => { if (typeof adv !== 'string' || !adv || !mon(id)) return;
    const T = R.turns.find(t => t.n === h.t); if (!T) return;
    const mine = T.ev.filter(e => e.who && e.who.slice(0, 2) === A.me), fi = mine.findIndex(e => e.t === 'faint');
    const mv = mine.find(e => e.t === 'move' && idOf(e) === id), sw = mine.find((e, k) => e.t === 'switch' && (fi < 0 || k < fi));
    let did = mv ? norm(mv.move) : sw ? '>' + idOf(sw) : null; if (!did) return; n++;
    if (did === adv || (adv[0] === '>' && did[0] === '>')) return;
    out.push({ t: h.t, id, adv, did, fainted: mine.some(e => e.t === 'faint' && idOf(e) === id) }); }));
  return { n, out };
}
const advTxt = v => v[0] === '>' ? `cambiar a ${mon(v.slice(1)).es}` : mvEs(v);
const monEn = n => D.mons.find(x => x.en === n) || D.mons.find(x => x.en === n.replace(/-\*$/,'')) || D.mons.find(x => x.en === n.split('-')[0]);
const enEs = n => { const m = monEn(n); if (m) return m.es; const k = norm(n); return D.moves[k] ? D.moves[k].es : n; };
// the game turn by turn: key turns (KO, Mega, speed or weather control, a serious mistake) stand out
function timelineHtml(R, A) {
  const T = Replay.timeline(R, A); if (!T.length) return '';
  const sp = n => esc(enEs(n)), who = m => m ? 'Tú' : 'Rival';
  const why = w => w.k === 'ko' ? `<span class="tlchip ${w.mine ? 'bad' : 'good'}">${w.mine ? `Cae tu ${sp(w.sp)}` : `Cae su ${sp(w.sp)}`}</span>` : w.k === 'mega' ? `<span class="tlchip">${w.mine ? `Tu Mega: ${sp(w.sp)}` : `Su Mega: ${sp(w.sp)}`}</span>` : `<span class="tlchip">${who(w.mine)}: ${sp(w.move)}</span>`;
  const line = e => `<li class="${e.mine ? 'me' : 'op'}"><small>${who(e.mine)}</small> <span>${e.t === 'move' ? `${sp(e.sp)}: ${sp(e.move)}${e.tsp ? ` → ${sp(e.tsp)}` : ''}` : e.t === 'switch' ? `Entra ${sp(e.sp)}` : e.t === 'mega' ? `${sp(e.sp)} megaevoluciona` : `${sp(e.sp)} se debilita`}</span></li>`;
  return `<h3 style="margin:14px 0 4px">Línea de tiempo</h3><p class="small mut" style="margin:0 0 8px">Los turnos clave van marcados. Toca un turno para ver las jugadas.</p>
    <ol class="tl">${T.map(x => `<li class="${x.key ? 'key' : ''}"><details><summary><b>Turno ${x.turn}</b><span class="tlscore" title="Pokémon que os quedan">${x.mine}–${x.theirs}</span>${x.why.map(why).join('')}${x.errors ? '<span class="tlchip bad">Error tuyo</span>' : ''}</summary><ul>${x.ev.map(line).join('')}${A.flags.filter(f => f.turn === x.turn).map(f => `<li class="note">${esc(f.text)}</li>`).join('')}</ul></details></li>`).join('')}</ol>`;
}
function renderReplayOut() {
  const el = $('#rpOut'); if (!RP) return;
  const { R } = RP;
  if (!RP.me) { el.className = 'card'; el.innerHTML = `<p style="margin:0 0 6px"><b>¿Cuál de los dos jugadores eres tú?</b></p><p class="small mut" style="margin:0 0 10px">Así sé desde qué lado analizar la partida. Lo apunto como tu nombre en Showdown y no te lo vuelvo a preguntar.</p><div class="res">${Object.entries(R.players).map(([k, v]) => `<button data-rpme="${k}">${esc(v)}</button>`).join('')}</div>`; return; }
  const A = Replay.analyse(R, RP.me, enEs); RP.A = A;
  const LG = rpLinked(A), CV = LG ? coachVsYou(LG, R, A) : null;
  RP.lg = LG; RP.diffTxt = CV ? CV.out.map(x => `T${x.t} ${mon(x.id).es}: el ayudante aconsejó ${advTxt(x.adv)}; jugó ${advTxt(x.did)}${x.fainted ? ' y cayó ese turno' : ''}`).join(' | ') : '';
  if (LG && RP.gid && !LG.rpDone) rpMerge(LG, A);
  const sp = n => { const m = monEn(n); return m ? spr(m.id, 40) : esc(n); };
  el.className = 'card'; el.innerHTML = `${RP.demo ? `<p class="small" style="margin:0 0 8px;padding:8px 10px;border-radius:10px;background:var(--pan)"><b>Partida de ejemplo</b> (M-D, Showdown), vista desde ${esc(A.players[A.me])}. Sirve para ver qué te da el análisis; no se guarda en tu registro.</p>` : ''}<div class="lbl"><h3>${A.won ? 'Victoria' : 'Derrota'} · ${A.turns} turnos</h3><span class="pill tier ${A.won ? 't-Alta' : 't-Baja'}">${esc(A.players[A.me])} vs ${esc(A.players[A.opp])}</span></div>
    <div class="two" style="gap:10px;margin:10px 0"><div><small class="mut">Tu lead y tus cuatro</small><div class="chips">${A.myLead.map(sp).join('')}<span class="mut">|</span>${A.myBrought.filter(x => !A.myLead.includes(x)).map(sp).join('')}</div></div>
      <div><small class="mut">Su lead y sus cuatro (de seis)</small><div class="chips">${A.oppLead.map(sp).join('')}<span class="mut">|</span>${A.oppBrought.filter(x => !A.oppLead.includes(x)).map(sp).join('')}</div></div></div>
    <p class="small">KOs: tú ${A.kos.mine} · él ${A.kos.theirs}. <span>${A.firstKO ? `Primer KO en el turno ${A.firstKO.turn}: ${A.firstKO.mine ? 'lo hiciste tú, cayó su' : 'el rival tumbó a tu'} ${esc(enEs(A.firstKO.sp))}.` : ''}</span> <span>${A.myMega != null ? `Megaevolucionaste en el turno ${A.myMega}.` : 'No megaevolucionaste.'}</span> <span>Golpes de mala suerte: ${A.luck.mine} para ti, ${A.luck.theirs} para él.</span></p>
    <div style="display:grid;gap:6px">${A.flags.length ? A.flags.map(f => `<div class="flag sev${f.sev}"><b>T${f.turn}</b><span>${esc(f.text)}</span></div>`).join('') : '<p class="mut">Sin fallos mecánicos detectados (ataques a Protección, prioridad bloqueada, inmunidades, Golpe Bajo fallido…).</p>'}</div>
    ${timelineHtml(R, A)}
    ${CV ? `<h3 style="margin:14px 0 4px">Mis consejos frente a lo que jugaste</h3><p class="small mut" style="margin:0 0 6px">Partida del ${esc(LG.date)}. Comparo turno a turno; si pulsaste «Siguiente turno» de más o de menos, puede desajustarse.</p>
      ${CV.n ? (CV.out.length ? `<div style="display:grid;gap:6px">${CV.out.map(x => `<div class="flag sev${x.fainted ? 2 : 1}"><b>T${x.t}</b><span>${esc(`${mon(x.id).es}: te aconsejé ${advTxt(x.adv)}; jugaste ${advTxt(x.did)}${x.fainted ? ' y cayó ese turno' : ''}.`)}</span></div>`).join('')}</div>` : `<p class="small">${esc(`Seguiste mis consejos en los ${CV.n} casos que pude comparar.`)}</p>`) : '<p class="small mut">No he podido comparar ningún turno (¿abriste el ayudante sin consejos?).</p>'}` : ''}
    ${!A.won ? `<p class="small" style="margin-top:10px">Causa probable según los datos: <b>${esc(A.cause)}</b>. Revísala tú: el log no ve tus intenciones.</p>` : ''}
    <div class="res" style="margin-top:10px">${RP.demo ? '' : LG ? (LG.rpDone ? '<span class="small mut">Ya está unida a tu partida del registro.</span>' : `<button class="pri" id="rpSave">${esc(`Añadir a mi partida del ${LG.date}`)}</button>`) : '<button class="pri" id="rpSave">Guardar en mi registro</button>'}${sampler ? '<button id="rpAI">Analizar con Claude</button>' : ''}</div><div id="rpAIout"></div>`;
}
const ridOf = g => g.rid || ((g.replay || '').match(/[a-z0-9]+-\d+(?:-[a-z0-9]+pw)?/) || [''])[0];
const rpExtra = (R, A) => { const o = { rival: A.players[A.opp], ots: !!(R.sheet[A.opp] && R.sheet[A.opp].length) }; if (A.myTeam && A.myTeam.length) o.mine = rpIds(A.myTeam); if (R.ratings && R.ratings[A.me]) o.elo = R.ratings[A.me]; return o; };
function rpMerge(g, A) {
  g.flags = A.flags.map(f => 'T' + f.turn + ' ' + f.text); Object.assign(g, rpExtra(RP.R, A)); if (RP.link) g.replay = RP.link;
  if (A.oppBrought.length) g.oppBrought = rpIds(A.oppBrought); if (A.oppLead.length) g.oppLead = rpIds(A.oppLead); if (RP.diffTxt) g.coachDiff = RP.diffTxt; if (!g.res) g.res = A.won ? 'W' : 'L';
  g.rpDone = true; if (RP.ai) g.ai = RP.ai; updateGame(g); renderLog();
}
async function aiReplay() {
  const out = $('#rpAIout'); const A = RP.A; const txt = Replay.summary(RP.R, A, enEs);
  const prompt = `Eres un entrenador de Pokémon VGC (Champions, Reg M-D, dobles). Analiza esta partida desde el punto de vista de "YO". Responde en español de España, con nombres de movimientos y objetos como en el juego en España, en este formato:\n1) Tres errores concretos (turno, jugada, qué era mejor y por qué).\n2) Causa principal de ${A.won ? 'la victoria' : 'la derrota'}: equipo, vista previa, juego o suerte.\n3) Dos ajustes para la próxima.\nNo inventes daños ni porcentajes.\n\nAvisos automáticos: ${A.flags.map(f => 'T' + f.turn + ' ' + f.text).join(' | ') || 'ninguno'}\n${RP.diffTxt ? `Diferencias con lo que aconsejó el ayudante durante la partida: ${RP.diffTxt}\n` : ''}\n${txt}`;
  out.innerHTML = '<p class="ai">Pensando…</p>'; const p = out.firstChild;
  try { const r = await sampler(prompt, { onText: ({ text }) => { p.textContent = text; } }); p.textContent = r.text; RP.ai = r.text; if (RP.lg && RP.lg.rpDone) { RP.lg.ai = r.text; updateGame(RP.lg); } }
  catch (e) { p.textContent = e && e.code === 'rate_limited' ? 'Demasiadas consultas seguidas; prueba en un rato.' : 'No se pudo consultar a Claude desde la página.'; }
}
