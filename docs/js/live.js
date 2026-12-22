// Coach VGC: games read from Showdown. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- live from Showdown: docs/live.user.js posts each battle's protocol lines here (page opened with ?live=1) ---------- */
// Reads the battle as it happens: your team (from Showdown's request), their six at team preview, who is on the field,
// HP, KOs, moves used and their order, Tailwind, Trick Room, weather, terrain and Megas. Each turn it fills the helper
// and keeps the advice it showed; at the end the game goes to your log and is analysed like a replay.
const LV_OK = o => o === 'https://play.pokemonshowdown.com' || /^https:\/\/[\w-]+\.psim\.us$/.test(o);
const lvDone = () => { try { return JSON.parse(store.getItem('vgc-coach-live-done') || '{}'); } catch (e) { return {}; } };
const LV = { on: /[?&]live\b/.test(location.search), st: null, peer: null, last: 0, prev: null, done: lvDone() };
const lvNew = room => ({ room, n:0, me:'', names:{}, poke:{ p1:[], p2:[] }, req:null, team0:null, turn:0, act:{}, hp:{}, ko:{}, nick:{}, ev:[], spdMod:{}, noOrd:false,
  tw:{}, tr:null, weather:'', terrain:'', megas:{}, sheet:{}, bst:{}, seen:{ p1:[], p2:[] }, lead:{ p1:[], p2:[] }, split:0, tier:'', winner:null, log:[], noItem:{}, myName:'', teamFrom:'' });
const lvMon = sp => { const s = String(sp || '').replace(/-\*$/, '').replace(/-Mega(-[XYZ])?$/, ''); if (!s) return null; return findMon(s) || monEn(s) || D.mons.find(m => m.id.startsWith(norm(s))) || null; };
const lvOpp = id => { let j = S.opp.findIndex(o => o.id === id); if (j < 0) j = S.opp.findIndex(o => id.startsWith(o.id) || o.id.startsWith(id)); return j; };
const lvHp = s => { const v = String(s || '').split(' ')[0]; if (/fnt/.test(s) || v === '0') return 0; const [a, b] = v.split('/').map(parseFloat); return b ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 100; };
function lvWho(st, ident) {
  const sd = String(ident || '').slice(0, 2); if (!/^p[12]$/.test(sd)) return null;
  const id = st.nick[sd + ident.slice(3)] || (lvMon(ident.split(': ').slice(1).join(': ')) || {}).id;
  return id ? { sd, id, k: sd + ':' + id } : null;
}
// your six from Showdown's request; spreads are worked back from the real stats (HP = base + points + 75; rest = (base + points + 20) × nature)
function lvSpread(bs, hpMax, st) {
  const hp = hpMax ? Math.max(0, Math.min(32, hpMax - bs[0] - 75)) : 0; let best = null;
  for (const nat of NATS) { const o = { hp }; let ok = true, tot = 0;
    for (const k of ['atk','def','spa','spd','spe']) { if (st[k] == null) { ok = false; break; } let f = -1;
      for (let v = 0; v <= 32; v++) if (Engine.stats(bs, { [k]: v }, nat)[k] === st[k]) { f = v; break; }
      if (f < 0) { ok = false; break; } o[k] = f; tot += f; }
    if (ok && (!best || tot < best.tot)) best = { nat, o, tot }; }
  const sp = best ? best.o : { hp }; return { nat: best ? best.nat : 'hardy', sp: Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) };
}
function lvTeam(pk) {
  return (pk || []).map(p => { const m = lvMon(String(p.details || '').split(',')[0]); if (!m) return null;
    const hpMax = +(String(p.condition || '').split(' ')[0].split('/')[1] || 0);
    return Object.assign({ id:m.id, it:p.item || '', ab:p.baseAbility || p.ability || m.ab[0], mv:(p.moves || []).map(x => findMove(x)).filter(x => x && D.moves[x]).slice(0, 4) }, lvSpread(m.bs, hpMax, p.stats || {}));
  }).filter(Boolean).slice(0, 6);
}
const LV_STATS = ['atk','def','spa','spd','spe'];
const LV_WEATHER = { SunnyDay:'Sun', DesolateLand:'Sun', RainDance:'Rain', PrimordialSea:'Rain', Sandstorm:'Sand', Snowscape:'Snow', Snow:'Snow', Hail:'Snow' };
// one protocol line; returns 'preview', 'turn' or 'end' when the helper has to catch up
function lvLine(st, line) {
  if (st.split === 1) { st.split = 0; return null; } if (st.split === 2) st.split = 1;   // |split|: keep the exact line, drop the public copy
  const p = line.split('|').slice(1), t = p[0]; if (!st.bst) st.bst = {};
  if (t === 'request') { try { const r = JSON.parse(p.slice(1).join('|')); if (r && r.side) { st.me = r.side.id; st.req = r; if (!st.team0) st.team0 = r.side.pokemon; if (r.teamPreview && st.pv) return 'sheet'; } } catch (e) {} return null; }   // Showdown sends the request right after |teampreview|: re-read the teams
  if (t === 'split') { st.split = 2; return null; }
  st.log.push(line);
  if (t === 'player') { if (p[2]) st.names[p[1]] = p[2]; }
  else if (t === 'tier') st.tier = p[1] || '';
  else if (t === 'poke') { if (st.poke[p[1]]) st.poke[p[1]].push(p[2].split(',')[0]); }
  else if (t === 'showteam') { st.sheet[p[1]] = p.slice(2).join('|').split(']').map(x => x.split('|')).filter(x => x[0] || x[1]).map(x => ({ species: x[1] || x[0], it: norm(x[2] || ''), ab: norm(x[3] || ''), nat: norm(x[5] || '') || 'hardy', mv: (x[4] || '').split(',').map(m => findMove(m)).filter(Boolean) })); if (st.pv) return 'sheet'; }
  else if (t === 'teampreview') { st.pv = true; return 'preview'; }
  else if (t === 'switch' || t === 'drag' || t === 'replace') {
    const pos = p[1].slice(0, 3), sd = pos.slice(0, 2), m = lvMon(p[2].split(',')[0]); if (!m) return null;
    const out = st.act[pos] && !st.ko[sd + ':' + st.act[pos]] ? st.act[pos] : null;
    if (st.act[pos]) delete st.bst[sd + ':' + st.act[pos]];   // stat stages go away on switching out
    st.nick[sd + p[1].slice(3)] = m.id; st.act[pos] = m.id; const k = sd + ':' + m.id; delete st.bst[k]; if (p[3]) st.hp[k] = lvHp(p[3]); st.ko[k] = false; delete st.spdMod[k];
    if (st.seen[sd] && !st.seen[sd].includes(m.id)) st.seen[sd].push(m.id); if (st.turn === 0 && st.lead[sd] && st.lead[sd].length < 2) st.lead[sd].push(m.id);
    st.ev.push({ t:'switch', sd, id:m.id, out });
  }
  else if (t === 'move') { if (!/\[from\]/.test(line)) { const w = lvWho(st, p[1]); if (w) st.ev.push({ t:'move', sd:w.sd, id:w.id, mv:p[2] }); } }
  else if (t === '-damage' || t === '-heal' || t === '-sethp') { const w = lvWho(st, p[1]); if (w && p[2]) st.hp[w.k] = lvHp(p[2]); }
  else if (t === 'faint') { const w = lvWho(st, p[1]); if (w) { st.ko[w.k] = true; delete st.bst[w.k]; st.hp[w.k] = 0; if (w.sd === st.me && st.turn > 0) return 'faint'; } }
  else if (t === '-enditem' && !/\[eat\]|\[weaken\]/.test(line)) { const w = lvWho(st, p[1]); if (w) st.noItem[w.k] = true; }
  else if (t === 'detailschange' || t === '-mega') { const w = lvWho(st, p[1]); if (w && (t === '-mega' || /-Mega/.test(p[2]))) st.megas[w.sd] = w.id; }
  else if (t === '-boost' || t === '-unboost' || t === '-setboost') { const w = lvWho(st, p[1]), k = p[2];   // stat stages (Intimidate, Snarl, Stamina, Commander…)
    if (w && LV_STATS.includes(k)) { const b = st.bst[w.k] = st.bst[w.k] || {}, n = +p[3] || 0; b[k] = Math.max(-6, Math.min(6, t === '-setboost' ? n : (b[k] || 0) + (t === '-boost' ? n : -n))); if (!b[k]) delete b[k]; if (k === 'spe' && st.spdMod[w.k] == null) st.spdMod[w.k] = st.ev.length; } }
  else if (t === '-clearboost') { const w = lvWho(st, p[1]); if (w) delete st.bst[w.k]; }
  else if (t === '-clearallboost') st.bst = {};
  else if (t === '-clearnegativeboost' || t === '-clearpositiveboost') { const w = lvWho(st, p[1]), b = w && st.bst[w.k]; if (b) Object.keys(b).forEach(k => { if (t === '-clearnegativeboost' ? b[k] < 0 : b[k] > 0) delete b[k]; }); }
  else if (t === '-status' && p[2] === 'par') { const w = lvWho(st, p[1]); if (w && st.spdMod[w.k] == null) st.spdMod[w.k] = st.ev.length; }
  else if (t === '-activate' && /Quick Claw|Quick Draw|After You|Quash|Instruct|Custap/.test(line)) st.noOrd = true;
  else if (t === '-sidestart' && /Tailwind/.test(p[2])) { st.tw[p[1].slice(0, 2)] = st.turn; st.noOrd = true; }
  else if (t === '-sideend' && /Tailwind/.test(p[2])) st.tw[p[1].slice(0, 2)] = null;
  else if (t === '-fieldstart') { if (/Trick Room/.test(p[1])) { st.tr = st.turn; st.noOrd = true; } const m = (p[1] || '').match(/(Grassy|Psychic|Electric|Misty) Terrain/); if (m) st.terrain = m[1]; }
  else if (t === '-fieldend') { if (/Trick Room/.test(p[1])) st.tr = null; if (/Terrain/.test(p[1])) st.terrain = ''; }
  else if (t === '-weather') st.weather = LV_WEATHER[p[1]] || '';
  else if (t === 'turn') { st.next = +p[1]; return 'turn'; }
  else if (t === 'win' || t === 'tie') { st.winner = t === 'win' ? p[1] : ''; return 'end'; }
  return null;
}
// your six: Showdown's request has the exact sets (spreads from the stats); an open team sheet (Bo3) has item, ability and moves
function lvMyTeam(st, me) {
  let mine = lvTeam(st.team0), from = mine.length ? 'req' : '';
  if (!mine.length && st.sheet[me]) { from = 'sheet';
    mine = st.sheet[me].map(h => { const m = lvMon(h.species); if (!m) return null; const old = S.team.find(t => t.id === m.id) || {};
      return { id:m.id, it:h.it, ab: m.ab.includes(h.ab) || (D.megas.some(x => x.base === m.id)) ? h.ab : m.ab[0], nat: old.nat || h.nat || 'hardy', sp: old.sp || {}, mv: h.mv.filter(x => D.moves[x]).slice(0, 4) }; }).filter(Boolean); }
  if (!from) return;
  st.teamFrom = from;
  const same = mine.map(t => t.id).sort().join() === S.team.map(t => t.id).sort().join();
  if (mine.length >= 4 && (!same || from === 'req' || S.team.some(t => { const n = mine.find(x => x.id === t.id); return n && (n.it !== t.it || n.mv.join() !== t.mv.join()); }))) {
    if (same) S.team = S.team.map(t => mine.find(x => x.id === t.id)); else S.team = mine;   // same order keeps the helper's indices
    S.code = ''; S.calc = null; }
}
// their open team sheet (Bo3 formats show both): real item, ability and moves for the calcs
function lvOppSheet(st, op) {
  (st.sheet[op] || []).forEach(h => { const m = lvMon(h.species), o = m && S.opp.find(x => x.id === m.id); if (!o) return; const mg = megaForItem(o.id, h.it);
    o.mega = mg ? mg.id : null; o.sheet = { it:h.it, ab:h.ab, nat:h.nat, sp:{}, mv:h.mv.filter(x => D.moves[x]) }; o.flags = new Set(o.sheet.mv); o.flags.add(mg ? mg.ab[0] : h.ab); });
}
// a new battle (team preview): your team, their six, then the helper's step 1 with the plans
function lvSetup(st, me, op) {
  S.mode = 'showdown'; S.fmt = /bo3/i.test(st.tier + ' ' + st.room) ? 'bo3' : 'bo1';
  lvMyTeam(st, me);
  const ids = st.poke[op].map(s => (lvMon(s) || {}).id).filter(Boolean);
  if (ids.length && ids.slice().sort().join() !== S.opp.map(o => o.id).sort().join()) {
    S.opp = []; S.chosen = null; S.cell = null; if (S.fmt === 'bo3') { S.games = newGames(); S.game = 0; }
    ids.forEach(id => { if (S.opp.some(o => o.id === id)) return; const s = D.sets[id], mega = s && s.mega ? s.mega : null; S.opp.push({ id, mega, flags: Engine.oppDefaults(D, id, mega).flags }); });
  }
  lvOppSheet(st, op);
  if (st.names[me]) S.sdName = st.names[me];
  S.megaUsed = null; S.cur = curNew(); S.cur.start = Date.now(); S.view = 'preview';
  renderAll(); S.play = playNew(); S.play.lv = { room: st.room }; lvOpen();
}
// the site just records (the game is in Review when it ends)
function lvOpen() { if (TURN_HELP) return openPlay(); if (!S.cur) S.cur = curNew(); renderPlay(); save(); lvGuard(); }
// while a Showdown game is on, this site only records: the rest of the app waits until it ends, and the screen shows what any Pokédex shows
function lvGuard() {
  const on = !TURN_HELP && !!(S.play && S.play.lv); let el = $('#lvRec');
  document.body.classList.toggle('lvrec', on);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { document.body.insertAdjacentHTML('beforeend', '<div id="lvRec" role="status"></div>'); el = $('#lvRec'); }
  const en = I18N.lang === 'en', K = en ? SKSD : SKES;
  el.innerHTML = `<h2 class="pt">Grabando tu partida</h2><p class="small mut">Mientras juegas, Coach VGC solo apunta. Al acabar, la partida queda analizada en Repasar.</p>
    ${S.opp.length ? `<h3>Su equipo</h3><p class="small mut">Datos de la Pokédex: tipos y estadísticas base.</p><div class="lvr">${S.opp.map(o => { const m = mon(o.id); return `<div class="lvm">${spr(o.id, 40)}<div><b data-noi18n>${esc(en ? m.en : m.es)}</b><div class="chips">${m.ty.map(tyChip).join('')}</div><div class="small mut" data-noi18n>${m.bs.map((v, i) => K[i] + ' ' + v).join(' · ')}</div></div></div>`; }).join('')}</div>` : ''}
    <button id="lvStop" style="margin-top:12px">Dejar de grabar esta partida</button>`;
}
// what was played this turn: moves used and, for same-priority pairs, who moved first (skipped if anyone's Speed was changed)
function lvMarks(st, me) {
  const P = S.play, first = {}; P.tm = {}; P.ord = {};
  st.ev.forEach((e, n) => { if (e.t !== 'move') return; const i = e.sd === me ? S.team.findIndex(t => t.id === e.id) : lvOpp(e.id); if (i < 0) return;
    const key = (e.sd === me ? 'm' : 'o') + i, mv = findMove(e.mv); if (!mv || !D.moves[mv] || P.tm[key]) return; P.tm[key] = mv; first[key] = n; });
  const op = me === 'p1' ? 'p2' : 'p1';
  P.osw = st.ev.filter(e => e.t === 'switch' && e.sd === op && e.out).map(e => e.out);   // their switches this turn (for what they tend to do)
  if (st.noOrd) return;
  // Speed Boost, Icy Wind… only count if they came before the second mover acted; P.bst still has the stages the order was played with
  const mod = (k, n) => st.spdMod[k] != null && st.spdMod[k] <= n;
  ordPairs().forEach(({ j, i, k }) => { const a = first['o' + j], b = first['m' + i]; if (a == null || b == null) return;
    if (mod(op + ':' + S.opp[j].id, Math.max(a, b)) || mod(me + ':' + S.team[i].id, Math.max(a, b))) return; P.ord[k] = a < b ? 'o' : 'm'; });
}
// the field as Showdown has it now
function lvApply(st, me, op) {
  const P = S.play, prev = { me: P.me.slice(), op: P.op.slice() }, N = st.turn;
  const ti = id => S.team.findIndex(t => t.id === id);
  P.me = ['a','b'].map(x => { const id = st.act[me + x], i = id ? ti(id) : -1; return i >= 0 && !st.ko[me + ':' + id] ? i : null; });
  P.op = ['a','b'].map(x => { const id = st.act[op + x], j = id ? lvOpp(id) : -1; return j >= 0 && !st.ko[op + ':' + id] ? j : null; });
  Object.keys(st.hp).forEach(k => { const [sd, id] = k.split(':'), i = sd === me ? ti(id) : lvOpp(id); if (i < 0) return; const key = (sd === me ? 'm' : 'o') + i; P.hp[key] = st.hp[k]; P.ko[key] = !!st.ko[k]; });
  ['me','op'].forEach(side => P[side].forEach(x => { if (x != null && !prev[side].includes(x)) P.onField[(side === 'me' ? 'm' : 'o') + x] = 0; }));
  prev.op.forEach(j => { if (j != null && !P.op.includes(j)) delete P.lock['o' + j]; });
  prev.me.forEach(i => { if (i != null && !P.me.includes(i)) delete P.lock['m' + i]; });
  P.noItem = P.noItem || {}; Object.keys(st.noItem).forEach(k => { const [sd, id] = k.split(':'), i = sd === me ? ti(id) : lvOpp(id); if (i < 0) return; const key = (sd === me ? 'm' : 'o') + i; P.noItem[key] = true; delete P.lock[key]; });
  P.op.forEach(j => { if (j != null && !P.seen.includes(S.opp[j].id)) P.seen.push(S.opp[j].id); });
  P.tw.me = st.tw[me] != null ? Math.max(0, st.tw[me] + 4 - N) : 0; P.tw.op = st.tw[op] != null ? Math.max(0, st.tw[op] + 4 - N) : 0;
  P.tr = st.tr != null ? Math.max(0, st.tr + 5 - N) : 0;
  P.fieldAuto = false; P.weather = st.weather; P.terrain = st.terrain;
  P.bst = {}; Object.keys(st.bst || {}).forEach(k => { const [sd, id] = k.split(':'), i = sd === me ? ti(id) : lvOpp(id); if (i >= 0 && Object.keys(st.bst[k]).length) P.bst[(sd === me ? 'm' : 'o') + i] = Object.assign({}, st.bst[k]); });
  if (st.megas[op]) { const j = lvOpp(st.megas[op]); if (j >= 0) { P.opMega = S.opp[j].id; S.megaUsed = P.opMega; } }
  if (st.megas[me]) P.myMega = true;
  const req = st.req && !st.req.teamPreview ? st.req.side.pokemon.slice(0, 4).map(x => (lvMon(String(x.details).split(',')[0]) || {}).id) : [];
  const br = st.seen[me].concat(req, S.cur.brought).filter((id, n, a) => id && ti(id) >= 0 && a.indexOf(id) === n).slice(0, 4);
  if (br.length) S.cur.brought = br; if (st.lead[me].length) S.cur.lead = st.lead[me].slice();
  P.turn = N; P.lv.turn = N;
}
// one of yours fainted: which benched teammate to bring in (hits their actives hardest, takes their hits best)
function lvRepl(st, me, op) {
  const P = S.play, ti = id => S.team.findIndex(t => t.id === id), F = { weather: st.weather, terrain: st.terrain };
  const pool = st.seen[me].concat(S.cur.brought).filter((id, n, a) => a.indexOf(id) === n);
  const act = ['a','b'].map(x => st.act[me + x]).filter(id => id && !st.ko[me + ':' + id]);
  const cands = pool.filter(id => ti(id) >= 0 && !st.ko[me + ':' + id] && !act.includes(id));
  const foes = ['a','b'].map(x => st.act[op + x]).filter(id => id && !st.ko[op + ':' + id]).map(id => { const j = lvOpp(id); if (j < 0) return null; const f = playSide('op', j); f.hp = st.hp[op + ':' + id] ?? 100; return f; }).filter(Boolean);
  if (!cands.length) { P.lvRepl = null; return; }
  if (!foes.length) { P.lvRepl = { id: cands[0], txt: '' }; return; }
  const best = cands.map(id => { const s = playSide('me', ti(id)); s.hp = st.hp[me + ':' + id] ?? 100;
    const out = foes.map(f => { const h = bestHit(s, f, F); return h ? Math.min(100, h.r.pmax / Math.max(1, f.hp) * 100) + h.r.ohko * 50 : 0; });
    const inc = Math.max(0, ...foes.map(f => { const h = bestHit(f, s, F); return h ? Math.min(100, h.r.pmax / Math.max(1, s.hp) * 100) : 0; }));
    const k = out.indexOf(Math.max(...out));
    return { id, v: out.reduce((a, b) => a + b, 0) - inc * 0.8 + (playAb(s) === 'intimidate' ? 10 : 0), tgt: foes[k].id, hit: foes.length ? bestHit(s, foes[k], F) : null, inc }; }).sort((a, b) => b.v - a.v)[0];
  P.lvRepl = { id: best.id, tgt: best.tgt, ko: best.hit ? best.hit.r.ohko >= 0.9 : false, pct: best.hit ? Math.round(Math.min(100, best.hit.r.pmax)) : 0, inc: Math.round(best.inc) };
}
const lvReplTxt = r => `Te han debilitado un Pokémon: saca a ${mon(r.id).es}.` + (r.tgt ? ` ${r.ko ? `Puede dejar KO a ${mon(r.tgt).es}` : `Le hace hasta un ${r.pct} % a ${mon(r.tgt).es}`}; ${r.inc >= 100 ? 'ojo, lo que hay en el campo puede debilitarlo' : `lo peor que recibe es un ${r.inc} %`}.` : '');
// the advice on screen at the start of the turn, kept for the turn record
function lvSnap() {
  const P = S.play; P.lvAdv = null; if (!P.coach || !P.me.some(x => x != null) || !P.op.some(x => x != null)) return;
  try { const a = {}; playAdvice().me.forEach(z => { if (z && z.pick) a['m' + z.i] = z.pick.switchTo ? '>' + z.pick.switchTo.i : z.pick.mv; }); P.lvAdv = a; } catch (e) { console.error(e); }
}
function lvCommit(st, kind) {
  const who = n => Object.keys(st.names).find(k => n && norm(st.names[k]) === norm(n));
  const me = st.me || who(st.myName) || who(S.sdName) || '';
  if (!me) { lvInfo('Partida de otros jugadores: solo apunto las tuyas.'); return; }
  st.me = me; const op = me === 'p1' ? 'p2' : 'p1';
  if (kind === 'sheet' && S.play && S.play.lv && S.play.lv.room === st.room && S.play.step === 1) { lvMyTeam(st, me); lvOppSheet(st, op); S.cur.brought = []; S.cur.lead = []; S.chosen = null; renderAll(); lvOpen(); return lvInfo(); }
  if (kind === 'preview' || kind === 'sheet' || !S.play || !S.play.lv || S.play.lv.room !== st.room) { lvSetup(st, me, op); if (kind === 'preview' || kind === 'sheet') return lvInfo(); }
  const P = playFix(S.play), n = st.next || st.turn + 1;
  if (st.team0 && st.teamFrom !== 'req' && !P.hist.length) { lvMyTeam(st, me); analyse(); }
  if (kind === 'faint') { lvRepl(st, me, op); renderPlay(); save(); return; }
  P.lvRepl = null;
  if (P.step === 1 || (kind === 'turn' && n === 1)) { if (P.step === 1) playEvent({ pstart:'' }); }
  else if (P.step === 2) { lvMarks(st, me); playEvent({ pnext:'' }); }
  st.ev = []; st.noOrd = false; st.spdMod = {}; if (kind === 'turn') st.turn = n;
  if (kind === 'end') return lvEnd(st, me, op);
  lvApply(st, me, op); lvSnap(); renderPlay(); save(); lvInfo();
}
function lvEnd(st, me, op) {
  const P = S.play; LV.done[st.room] = Date.now(); LV.prev = { room: st.room, n: st.n }; LV.st = null;   // never log the same battle twice, even after a reload
  try { store.setItem('vgc-coach-live-done', JSON.stringify(Object.fromEntries(Object.entries(LV.done).sort((a, b) => b[1] - a[1]).slice(0, 50)))); } catch (e) {}
  if (!P) return;
  S.cur.oB = Array.from(new Set(P.seen.concat(st.seen[op].map(id => { const j = lvOpp(id); return j >= 0 ? S.opp[j].id : null; }).filter(Boolean))));
  S.cur.oL = st.lead[op].map(id => { const j = lvOpp(id); return j >= 0 ? S.opp[j].id : null; }).filter(Boolean);
  S.cur.hist = P.hist; S.cur.rp = ''; S.lastCoach = P.coach; S.play = null; if ($('#play').open) $('#play').close(); lvGuard();
  const g = logResult(st.winner && st.winner === st.names[me] ? 'W' : 'L', st.winner === '' ? 'Empate' : ''); g.live = 1; updateGame(g);
  S.view = 'replays'; renderHeader(); rpPending = { gid: g.gid }; runReplay(st.log.join('\n'));
  LV.pack = lvPack({ g, log: st.log.join('\n'), me: st.names[me] || '' });
  lvInfo('Partida apuntada en tu registro y analizada en Repasar.');
  const el = $('#lvInfo'); if (el) el.insertAdjacentHTML('beforeend', ' <button id="lvCopy" class="pri">Copiar partida</button><span class="small mut"> Para llevarla a otro dispositivo: Repasar → Repeticiones, pégala y pulsa «Analizar».</span>' + lvSessionHtml(g.gid));
}
// a finished live game travels to another device by copy and paste: tag + base64 JSON
const LV_TAG = 'COACHVGC1:';
const lvPack = o => LV_TAG + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const lvUnpack = v => { if (!v.startsWith(LV_TAG)) return null; try { const o = JSON.parse(decodeURIComponent(escape(atob(v.slice(LV_TAG.length).replace(/\s/g, ''))))); return o && o.g && o.g.gid ? o : false; } catch (e) { return false; } };
// a «Copiar partida» code can come from anyone: keep only plain data of the expected shape
function cleanGame(o) {
  const ID = v => typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v), str = (v, n) => typeof v === 'string' ? v.slice(0, n || 200) : undefined;
  const num = v => typeof v === 'number' && isFinite(v) ? v : undefined, ids = v => Array.isArray(v) ? v.filter(ID).slice(0, 6) : undefined;
  const plain = v => { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return undefined; } };
  const g = {
    gid: str(o.gid, 60), ts: num(o.ts), date: str(o.date, 40), mode: o.mode === 'showdown' ? 'showdown' : 'champions', fmt: o.fmt === 'bo3' ? 'bo3' : 'bo1',
    game: num(o.game), res: o.res === 'W' || o.res === 'L' ? o.res : undefined, src: str(o.src, 20), rival: str(o.rival, 40), elo: num(o.elo), tier: ['Alta', 'Media', 'Baja'].includes(o.tier) ? o.tier : undefined,
    cause: str(o.cause, 40), note: str(o.note, 2000), ai: str(o.ai, 8000), rid: typeof o.rid === 'string' && /^[\w-]{1,120}$/.test(o.rid) ? o.rid : undefined,
    replay: typeof o.replay === 'string' && RP_URL.test(o.replay) ? o.replay : undefined, ots: typeof o.ots === 'boolean' ? o.ots : undefined, rpDone: o.rpDone === true || undefined,
    opp: ids(o.opp) || [], plan: ids(o.plan), mine: ids(o.mine), lead: ids(o.lead), oppLead: ids(o.oppLead), oppBrought: ids(o.oppBrought),
    flags: Array.isArray(o.flags) ? o.flags.filter(f => typeof f === 'string').map(f => f.slice(0, 300)).slice(0, 60) : undefined,
    coachDiff: str(o.coachDiff, 3000), turns: num(o.turns),
    hist: Array.isArray(o.hist) ? plain(o.hist.filter(h => h && typeof h === 'object' && typeof h.t === 'number').slice(0, 60)) : undefined };
  Object.keys(o).forEach(k => { if (!(k in g) && !/^(__proto__|constructor|prototype|synced)$/.test(k)) { const v = o[k]; if (typeof v === 'number' && isFinite(v) || typeof v === 'boolean') g[k] = v; else if (typeof v === 'string') g[k] = v.slice(0, 500); } });
  Object.keys(g).forEach(k => g[k] === undefined && delete g[k]);
  return g;
}
function lvImport(o) {
  o = Object.assign({}, o, { g: cleanGame(o.g), me: typeof o.me === 'string' ? o.me.slice(0, 40) : '', log: typeof o.log === 'string' ? o.log : '' });
  const had = S.log.some(x => x.gid === o.g.gid);
  if (!had) { saveGame(o.g); renderLog(); }
  if (!S.sdName && o.me) { S.sdName = o.me; $('#sdName').value = o.me; save(); }
  $('#rpText').value = '';
  if (o.log) { rpPending = { gid: o.g.gid }; runReplay(o.log); }
  toast(had ? 'Esa partida ya estaba en tu registro' : 'Partida en directo añadida a tu registro');
}
// After each live game: this session at a glance (record, wins by lead, opponents' most brought Pokémon), from the log only.
function lvSessionHtml(gid) {
  const all = S.log.filter(g => g.res === 'W' || g.res === 'L'), ses = sessionsOf(all).find(x => x.games.some(g => g.gid === gid)); if (!ses) return '';
  const G = ses.games, w = G.filter(g => g.res === 'W').length, nm = k => k.split('+').map(id => mon(id) ? mon(id).es : id).join(' + ');
  const cnt = (keys) => { const m = new Map(); G.forEach(g => keys(g).forEach(k => { if (!k) return; const e = m.get(k) || { k, n: 0, w: 0 }; e.n++; if (g.res === 'W') e.w++; m.set(k, e); })); return [...m.values()].sort((a, b) => b.n - a.n || b.w - a.w); };
  const L = cnt(g => [pairKey(g.lead)]).slice(0, 3), O = cnt(g => (g.oppBrought && g.oppBrought.length ? g.oppBrought : g.opp || []).filter(id => mon(id))).slice(0, 5);
  return `<div class="lvses" id="lvSes"><h3 style="margin:0 0 6px">Esta sesión</h3><p style="margin:0 0 6px"><b>${w}-${G.length - w}</b> <span class="small mut">${G.length === 1 ? '1 partida' : G.length + ' partidas'}</span></p>`
    + (L.length ? `<p class="small" style="margin:0 0 4px"><b>Victorias por lead</b></p><ul class="lvl">${L.map(r => `<li data-lead="${esc(r.k)}"><i class="st-sp" style="flex:none">${r.k.split('+').map(id => spr(id, 28)).join('')}</i><span>${esc(nm(r.k))}</span><b>${r.w}-${r.n - r.w}</b></li>`).join('')}</ul>` : '')
    + (O.length ? `<p class="small" style="margin:6px 0 4px"><b>Rivales más vistos</b></p><div class="lvo">${O.map(r => `<span title="${esc(nm(r.k))}" data-seen="${esc(r.k)}">${spr(r.k, 32)}<small>×${r.n}</small></span>`).join('')}</div>` : '')
    + `<button id="lvSesGo" data-ses="${esc(ses.k)}" style="margin-top:8px">Ver la sesión en Estadísticas</button></div>`;
}
function lvInfo(msg) {
  const el = $('#lvInfo'); if (!el) return;
  const st = LV.st, P = S.play;
  el.textContent = msg || (!LV.peer ? 'En directo: abre Showdown con el script de Coach VGC instalado y empieza una partida.'
    : P && P.lv && P.step === 2 ? `En directo: apuntando tu partida de Showdown (turno ${P.lv.turn || 1}).`
    : st ? 'En directo: vista previa de Showdown, elige tus cuatro.' : 'En directo: conectado con Showdown, esperando una partida.');
}
function lvReceive(e) {
  if (!LV_OK(e.origin) || !e.data || e.data.cvgc !== 'lines' || !D || !S) return;
  const { room, from, lines } = e.data; if (typeof room !== 'string' || !Array.isArray(lines) || !/^battle-/.test(room)) return;
  if (LV.done[room]) { LV.prev = { room, n: from + lines.length }; return; }
  LV.peer = e.source; LV.last = Date.now(); const myName = typeof e.data.me === 'string' ? e.data.me : '';
  let st = LV.st;
  if (!st || st.room !== room) { if (from > 0) { e.source.postMessage({ cvgc:'ready', room, n:0 }, e.origin); return; } st = LV.st = lvNew(room); }
  if (from > st.n) { e.source.postMessage({ cvgc:'ready', room, n:st.n }, e.origin); return; }
  if (myName) st.myName = myName;
  for (let k = Math.max(0, st.n - from); k < lines.length; k++) {
    st.n = from + k + 1; const kind = lvLine(st, String(lines[k]));
    if (kind) { try { lvCommit(st, kind); } catch (err) { console.error(err); } if (kind === 'end') return; }
  }
  if (S.play && S.play.lv && S.play.lv.room === st.room) { S.play.lv.st = st; save(); }
  lvInfo();
}
function lvInit() {
  if (!LV.on) return;
  document.addEventListener('click', e => { if (e.target.id !== 'lvSesGo') return; Object.keys(ST).forEach(k => ST[k] = ''); ST.ses = e.target.dataset.ses; document.querySelector('[data-view="stats"]').click(); });
  document.addEventListener('click', e => { if (e.target.id === 'lvCopy' && LV.pack) copy(LV.pack); });
  document.addEventListener('click', e => { if (e.target.id !== 'lvStop') return; if (S.play && S.play.lv) LV.done[S.play.lv.room] = Date.now(); LV.st = null; S.play = null; save(); renderAll(); });
  const el = document.createElement('div'); el.className = 'sync live'; el.id = 'lvInfo'; $('#sync').after(el);
  if (S.play && S.play.lv && S.play.lv.st) LV.st = S.play.lv.st;                  // the window was reloaded mid-battle
  window.addEventListener('message', lvReceive);
  const hi = () => { const p = window.opener && !window.opener.closed ? window.opener : window.parent !== window ? window.parent : null; if (!p) return;
    const c = LV.st || LV.prev; try { p.postMessage({ cvgc:'ready', room: c ? c.room : '', n: c ? c.n : 0 }, '*'); } catch (e) {} };
  hi(); setInterval(hi, 4000); lvInfo();
  if (EMBED && !storeShared) lvShareBar();
}
// inside Showdown: one tap to use the same log as the app (the browser asks once)
function lvShareBar() {
  const el = document.createElement('div'); el.className = 'sync live'; el.id = 'lvShare';
  el.innerHTML = '<span>Dentro de Showdown el navegador guarda tus datos aparte. </span><button id="lvShareBtn" class="pri">Usar mi registro de la app</button>';
  $('#lvInfo').after(el);
  $('#lvShareBtn').onclick = async () => {
    if (!(await storeAccess(true))) { el.innerHTML = '<span>Tu navegador no lo ha permitido. Abre la app una vez en una pestaña normal y vuelve a probar, o usa la ventana aparte (⧉).</span>'; return; }
    const mine = S.log, now = S.play && S.play.lv ? pack() : null, app = loadLocal();   // a battle in progress stays as it is
    applyState(app); if (now) applyState(now);
    const byId = new Map(((app && app.log) || []).concat(mine).map(g => [g.gid, g])); S.log = [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));
    LV.done = Object.assign(lvDone(), LV.done);
    save(); renderAll(); el.remove(); lvInfo('Listo: usas el mismo registro que en la app.');
  };
}
