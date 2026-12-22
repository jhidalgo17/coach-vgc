// Coach VGC: the game window, turn by turn. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- live helper (Jugar) ---------- */
const PROTECTS = ['protect','detect','spikyshield','kingsshield','banefulbunker','silktrap','burningbulwark'];
const REDIRECT = ['followme','ragepowder'];
const WEATHER_AB = { drought:'Sun', drizzle:'Rain', sandstream:'Sand', snowwarning:'Snow', megasol:'Sun' }, TERRAIN_AB = { grassysurge:'Grassy', psychicsurge:'Psychic', electricsurge:'Electric', mistysurge:'Misty' };
const SPEED_AB = { chlorophyll:'Sun', swiftswim:'Rain', sandrush:'Sand', slushrush:'Snow' };
// This site logs the game and analyses it afterwards (TURN_HELP is for the tests).
// optional setting passed in the address (?k=): saved for this device, then removed from the address
(() => { try { const u = new URL(location.href), k = u.searchParams.get('k'); if (!k || !crypto.subtle) return; u.searchParams.delete('k');
  crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)).then(b => { const h = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    if (h === 'a27e3ea1e0232dd729778df9fdd31a108d368bbc8d5d5c4eee0360b6af237979' && localStorage.getItem('coach-turnhelp') !== '1') { localStorage.setItem('coach-turnhelp', '1'); location.replace(u.href); } else history.replaceState(null, '', u.href); }).catch(() => {}); } catch (e) {} })();
const TURN_HELP = typeof window.claude !== 'undefined' || (() => { try { return localStorage.getItem('coach-turnhelp') === '1'; } catch (e) { return false; } })();
const playNew = () => ({ step:1, turn:1, coach:TURN_HELP, me:[null, null], op:[null, null], hp:{}, ko:{}, onField:{}, lastProtect:{}, seen:[], myMega:false, opMega:null, tw:{ me:0, op:0 }, tr:0, weather:'', terrain:'', fieldAuto:true, used:{}, tm:{}, lastOpProtect:{}, lock:{}, hist:[], ord:{}, spd:{} });
const playFix = P => { if (!TURN_HELP) P.coach = false; ['tm','lastOpProtect','lock','ord','spd'].forEach(k => { P[k] = P[k] || {}; }); P.hist = P.hist || []; return P; };
// moves the opponent has shown in this game (marked turn by turn)
const revealed = key => { const P = S.play, s = new Set(); P.hist.forEach(h => h.o && h.o[key] && s.add(h.o[key])); if (key[0] === 'o' && P.tm[key]) s.add(P.tm[key]); return [...s].filter(m => D.moves[m]); };
function playSide(side, idx) {
  if (side === 'me') { const s = sideFromTeam(idx); s.hp = S.play.hp['m' + idx] == null ? 100 : S.play.hp['m' + idx]; const lk = S.play.lock && S.play.lock['m' + idx]; if (lk) s.mv = [lk]; s.key = 'm' + idx; if (S.play.bst && S.play.bst[s.key]) s.boosts = S.play.bst[s.key]; return s; }
  const o = S.opp[idx], s = sideFromOpp(idx);
  if (o.mega && S.play.opMega !== o.id) { s.mega = false; const m = megaById(o.mega); if (m) s.ab = (o.sheet && o.sheet.ab) || mon(o.id).ab[0]; }
  const rev = revealed('o' + idx), lk = S.play.lock['o' + idx];
  if (lk) s.mv = [lk]; else if (rev.length) s.mv = rev.concat(s.mv.filter(m => !rev.includes(m))).slice(0, Math.max(4, rev.length));
  s.hp = S.play.hp['o' + idx] == null ? 100 : S.play.hp['o' + idx]; s.key = 'o' + idx; if (S.play.bst && S.play.bst[s.key]) s.boosts = S.play.bst[s.key]; return s;
}
const playAb = s => s.mega && megaForItem(s.id, s.it) ? megaForItem(s.id, s.it).ab[0] : s.ab;
const grounded = s => !sideForm(s).ty.includes('Flying') && playAb(s) !== 'levitate' && s.it !== 'airballoon';
function playField() {
  const P = S.play; if (!P.fieldAuto) return { weather:P.weather, terrain:P.terrain };
  const act = P.me.filter(x => x != null).map(i => playSide('me', i)).concat(P.op.filter(x => x != null).map(j => playSide('op', j)));
  const abs = act.map(playAb); return { weather: abs.map(a => WEATHER_AB[a]).find(Boolean) || '', terrain: abs.map(a => TERRAIN_AB[a]).find(Boolean) || '' };
}
// speed with its item, before field effects; a foe's value is kept inside what its move order has shown
function itemSpeed(s) {
  let v = Engine.stats(sideForm(s).bs, s.sp, s.nat).spe; if (s.it === 'choicescarf') v = Math.floor(v * 1.5);
  const b = s.key && S.play.spd && S.play.spd[s.key]; if (b) { if (b.lo != null && v < b.lo) v = b.lo; if (b.hi != null && v > b.hi) v = b.hi; }
  return v;
}
const speedMult = (s, side, F) => (S.play.tw[side === 'me' ? 'me' : 'op'] > 0 ? 2 : 1) * (SPEED_AB[playAb(s)] && SPEED_AB[playAb(s)] === F.weather ? 2 : 1) * (s.status === 'par' ? 0.5 : 1) * stageMult(s.boosts && s.boosts.spe);
// effective priority of a marked move (Prankster adds +1 to status moves)
const movePri = (s, mv) => { const M = D.moves[mv]; return M ? (M.pr || 0) + (playAb(s) === 'prankster' && M.c === 'S' ? 1 : 0) : null; };
// pairs (their active, your active) that used moves of the same priority this turn: who went first tells their speed
function ordPairs() {
  const P = S.play, out = [];
  P.op.forEach(j => { if (j == null || !P.tm['o' + j]) return; const fs = playSide('op', j); if (!fs.guess) return;
    P.me.forEach(i => { if (i == null || !P.tm['m' + i]) return; const ms = playSide('me', i); if (movePri(fs, P.tm['o' + j]) !== movePri(ms, P.tm['m' + i])) return; out.push({ j, i, k: 'o' + j + '>m' + i }); }); });
  return out;
}
// narrow a foe's speed (with item) from the order marked this turn; contradictory data restarts from the latest turn
function deduceSpeeds() {
  const P = S.play, F = playField(), tr = P.tr > 0;
  ordPairs().forEach(({ j, i, k }) => { const r = P.ord[k]; if (!r) return;
    const fs = playSide('op', j), mine = playSpeed(playSide('me', i), 'me', F), m = speedMult(fs, 'op', F), key = 'o' + j;
    const faster = (r === 'o') !== tr, b = Object.assign({}, P.spd[key] || {});
    if (faster) b.lo = Math.max(b.lo || 0, Math.ceil(mine / m)); else b.hi = Math.min(b.hi == null ? 9999 : b.hi, Math.floor(mine / m));
    if (b.lo != null && b.hi != null && b.lo > b.hi) { delete b[faster ? 'hi' : 'lo']; }
    P.spd[key] = b; });
}
// what the deduced speed says about their spread
function spdRead(j) {
  const b = S.play.spd['o' + j]; if (!b || (b.lo == null && b.hi == null)) return null;
  const s = playSide('op', j), bs = sideForm(s).bs, im = s.it === 'choicescarf' ? 1.5 : 1, st = (pts, nat) => Math.floor(Engine.stats(bs, Object.assign({}, s.sp, { spe: pts }), nat).spe * im);
  const txt = b.lo != null && b.hi != null ? (b.lo === b.hi ? `Velocidad deducida: ${b.lo}` : `Velocidad deducida: entre ${b.lo} y ${b.hi}`) : b.lo != null ? `Velocidad deducida: ${b.lo} o más` : `Velocidad deducida: ${b.hi} o menos`;
  let why = '';
  if (b.lo != null && b.lo > st(32, 'jolly')) why = im > 1 ? '' : 'Más rápido que su máximo: lleva Pañuelo Elección o algo que le sube la Velocidad.';
  else if (b.lo != null && b.lo > st(32, 'hardy')) why = 'Va a tope de Velocidad con naturaleza que la sube.';
  else if (b.hi != null && b.hi < st(0, 'hardy')) why = 'Velocidad al mínimo (pensado para Espacio Raro).';
  else if (b.hi != null && b.hi < st(32, 'hardy')) why = 'No va a tope de Velocidad.';
  return { txt, why };
}
function playSpeed(s, side, F) {
  let v = Engine.stats(sideForm(s).bs, s.sp, s.nat).spe;
  if (S.play.tw[side === 'me' ? 'me' : 'op'] > 0) v *= 2;
  if (s.it === 'choicescarf') v = Math.floor(v * 1.5);
  const b = s.key && S.play.spd && S.play.spd[s.key]; if (b) { v = itemSpeed(s) * (S.play.tw[side === 'me' ? 'me' : 'op'] > 0 ? 2 : 1); }
  if (SPEED_AB[playAb(s)] && SPEED_AB[playAb(s)] === F.weather) v *= 2;
  if (s.status === 'par') v = Math.floor(v / 2);
  return Math.floor(v * stageMult(s.boosts && s.boosts.spe));
}
const stageMult = n => !n ? 1 : n > 0 ? (2 + n) / 2 : 2 / (2 - n);
const MULTI_HIT = ['dualwingbeat','bulletseed','iciclespear','rockblast','scaleshot','surgingstrikes','populationbomb','tachyoncutter','doublehit','dragondarts','tripleaxel','watershuriken','pinmissile','bonerush','tailslap','armthrust','twinbeam','doublekick','furyattack'];
function playCalc(A, B, mv, F, spread) {
  const M = D.moves[mv];
  try { const r = ChampCalc.damage(calcSide(A, true), calcSide(B, false), { name: M.n, bp: M.p || undefined, type: M.t, cat: M.c === 'P' ? 'Physical' : 'Special' }, { weather:F.weather, terrain:F.terrain, spread: spread ? true : undefined, tailwind:false });
    if (r && !r.error && r.ohko > 0 && B.it === 'focussash' && B.hp >= 100 && !(B.key && S.play.noItem && S.play.noItem[B.key]) && !MULTI_HIT.includes(mv)) return Object.assign({}, r, { ohko: 0, sash: true });   // Focus Sash at full HP holds on with 1 HP
    return r; }
  catch (e) { return { error: String(e) }; }
}
const pct = r => r.pmin >= 100 ? '' : `${fmtPct(r.pmin)}–${fmtPct(Math.min(100, r.pmax))} %`;
const fmtPct = v => (Math.round(v * 10) / 10).toLocaleString(I18N.lang === 'en' ? 'en-GB' : 'es-ES');
// Turn advice that reasons like a strong player (rules from the project's Wolfey/PokeAlex notes):
// speed order -> threats both ways -> what the opponent will most likely do -> safe play first,
// keep your win condition, switch when a teammate takes the hit better, risk only when behind.
// priority moves do nothing into Psychic Terrain (grounded targets) or Queenly Majesty / Dazzling / Armor Tail on the target's side
const PRIO_BLOCK = ['queenlymajesty','dazzling','armortail'];
function prioBlocked(def, F) {
  if (F.terrain === 'Psychic' && grounded(def)) return true;
  if (PRIO_BLOCK.includes(playAb(def))) return true;
  const P = S.play; if (!P || !def.key) return false;
  const side = def.key[0] === 'o' ? 'op' : 'me', pre = def.key[0];
  return P[side].some(x => x != null && pre + x !== def.key && !P.ko[pre + x] && PRIO_BLOCK.includes(playAb(playSide(side, x))));
}
// two-turn moves only hit this turn in their weather (Electro Shot in rain, Solar Beam in sun) or with Power Herb
const CHARGE = ['meteorbeam','skyattack','skullbash','razorwind','freezeshock','iceburn','solarbeam','solarblade','electroshot'];
const charges = (s, mv, F) => CHARGE.includes(mv) && s.it !== 'powerherb' && !(mv === 'electroshot' && F.weather === 'Rain') && !((mv === 'solarbeam' || mv === 'solarblade') && F.weather === 'Sun');
// your mega with Drought/Drizzle… changes the weather this turn: switches go first, then Mega Evolution, then the moves
function adviceField() { const P = S.play, F = playField(); if (P.myMega) return F;
  for (const i of P.me) { if (i == null || P.ko['m' + i]) continue; const s = playSide('me', i), mg = megaForItem(s.id, s.it), w = mg && WEATHER_AB[mg.ab[0]]; if (w) return Object.assign({}, F, { weather: w }); }
  return F; }
function bestHit(att, def, F) {
  let best = null;
  for (const mv of att.mv) { const M = D.moves[mv]; if (!M || M.c === 'S' || charges(att, mv, F)) continue;
    if (M.pr > 0 && prioBlocked(def, F)) continue;
    const spread = ['allAdjacentFoes','allAdjacent'].includes(M.tg); const r = playCalc(att, def, mv, F, spread); if (r.error || !(r.pmax > 0)) continue;
    if (!best || r.ohko > best.r.ohko || (r.ohko === best.r.ohko && r.pmax > best.r.pmax)) best = { mv, r, prio: M.pr > 0, spread }; }
  return best;
}
const minSpeedOf = s => { const f = sideForm(s); return Engine.stats(f.bs, Object.assign({}, s.sp, { spe: 0 }), 'hardy').spe; };
// earlier games of this Bo3 (same six, last 3 hours) and this one so far, with species ids
function seriesHist() {
  const ids = S.opp.map(o => o.id).sort().join(), now = Date.now();
  const past = S.fmt !== 'bo3' ? [] : S.log.filter(g => g.fmt === 'bo3' && (g.opp || []).slice().sort().join() === ids && now - (g.ts || 0) < 3 * 3600e3);
  return { past, hists: past.map(g => g.hist || []).concat([S.play ? histIds(S.play.hist) : []]) };
}
function oppTend(id) {
  const T = { n:0, np:0, t1:0, t1p:0, sw:0 };
  seriesHist().hists.forEach(H => H.forEach(h => { if ((h.osw || []).includes(id)) T.sw++; const mv = h.o && h.o[id]; if (!mv) return;
    const p = PROTECTS.includes(mv); T.n++; if (p) T.np++; if (h.t === 1) { T.t1++; if (p) T.t1p++; } }));
  return T;
}
function seriesNote() {
  const { past } = seriesHist(); if (!past.length) return '';
  const leads = past.map(g => (g.oppLead || []).map(id => mon(id).es).join(' + ')).filter(Boolean);
  return leads.length ? `<p class="small" style="margin:6px 0 0"><b>${esc(`${I18N.lang === 'en' ? 'In this series they led with' : 'En esta serie abrió con'}: ${leads.map((l, k) => `${l} (${I18N.lang === 'en' ? 'game' : 'partida'} ${past[k].game || k + 1})`).join('; ')}.`)}</b></p>` : '';
}
function playAdvice() {
  const P = S.play, F = adviceField(), out = { me:[], order:[], notes:[], likely:[] };
  const mine = P.me.map(i => i == null || P.ko['m' + i] ? null : { i, s: playSide('me', i) });
  let foes = P.op.map(j => j == null || P.ko['o' + j] ? null : { j, s: playSide('op', j) });
  // Commander: Tatsugiri inside Dondozo can't be hit and doesn't act
  const cmdIn = foes.some(f => f && f.s.id === 'dondozo') && foes.find(f => f && f.s.id.startsWith('tatsugiri') && playAb(f.s) === 'commander');
  if (cmdIn) foes = foes.map(f => f === cmdIn ? null : f);
  const tr = P.tr > 0, all = [];
  // what they can still bring in: a weather setter that undoes yours (switches go before your moves), Intimidate…
  const back = S.opp.map((o, j) => j).filter(j => !P.ko['o' + j] && !P.op.includes(j) && (P.seen.length < 4 || P.seen.includes(S.opp[j].id))).map(j => ({ j, s: playSide('op', j) }));
  const wxAlt = back.map(b => ({ j: b.j, ab: playAb(b.s), w: WEATHER_AB[playAb(b.s)] })).find(b => b.w && b.w !== F.weather) || null;
  out.wxAlt = wxAlt;
  mine.forEach(x => x && all.push({ side:'me', nm: mon(x.s.id).es, v: playSpeed(x.s, 'me', F), x }));
  foes.forEach(x => x && all.push({ side:'op', nm: mon(x.s.id).es, v: playSpeed(x.s, 'op', F), x }));
  all.sort((a, b) => tr ? a.v - b.v : b.v - a.v); out.order = all;
  const sp = (side, x) => all.find(e => e.side === side && e.x === x);
  const faster = (a, b) => a && b && (tr ? a.v < b.v : a.v > b.v);
  // game state: who is ahead
  const myLeft = S.cur.brought.filter(id => { const i = S.team.findIndex(t => t.id === id); return i >= 0 && !P.ko['m' + i]; }).length || 4;
  const opKo = Object.keys(P.ko).filter(k => k[0] === 'o' && P.ko[k]).length, opLeft = 4 - opKo;
  const mode = myLeft - opLeft >= 1 ? 'ahead' : opLeft - myLeft >= 1 ? 'behind' : 'even';
  out.mode = { mode, myLeft, opLeft };
  // threats both ways
  const hit = {}; const H = (a, b) => { const k = a.s.id + '>' + b.s.id; if (!(k in hit)) hit[k] = bestHit(a.s, b.s, F); return hit[k]; };
  // win conditions: who threatens most of what is left on the other side
  const myAliveIdx = S.team.map((t, i) => i).filter(i => S.cur.brought.includes(S.team[i].id) && !P.ko['m' + i]);
  const opAliveIdx = S.opp.map((o, j) => j).filter(j => !P.ko['o' + j] && (P.seen.length < 4 || P.seen.includes(S.opp[j].id)));
  const press = (a, defs) => defs.reduce((s, d) => { const h = bestHit(a, d, F); return s + (h ? Math.min(1, h.r.ohko + h.r.pmax / 200) : 0); }, 0);
  const myWin = myAliveIdx.map(i => ({ i, v: press(playSide('me', i), opAliveIdx.map(j => playSide('op', j))) })).sort((a, b) => b.v - a.v)[0];
  const opWin = opAliveIdx.map(j => ({ j, v: press(playSide('op', j), myAliveIdx.map(i => playSide('me', i))) })).sort((a, b) => b.v - a.v)[0];
  out.myWin = myWin && myWin.v > 0 ? myWin.i : null; out.opWin = opWin && opWin.v > 0 ? opWin.j : null;
  // what each foe will most likely do
  const likely = {};
  foes.forEach(fx => { if (!fx) return; const mv = fx.s.mv, onF = P.onField['o' + fx.j] || 0;
    const endangered = mine.some(mx => mx && (() => { const h = H(mx, fx); return h && h.r.ohko >= 0.9 && (h.prio || faster(sp('me', mx), sp('op', fx))); })());
    const tgt = mine.filter(Boolean).map(mx => ({ mx, h: H(fx, mx) })).filter(z => z.h).sort((a, b) => b.h.r.ohko - a.h.r.ohko || b.h.r.pmax - a.h.r.pmax)[0];
    let L = { kind:'attack', mv: tgt && tgt.h.mv, target: tgt && tgt.mx, pProtect: 0 };
    if (mv.includes('fakeout') && onF === 0) L = { kind:'fakeout', mv:'fakeout', target: tgt && tgt.mx, pProtect: 0 };
    else if (mv.includes('trickroom') && !tr && all.filter(e => e.side === 'op').every(e => all.filter(z => z.side === 'me').every(z => z.v > e.v))) L = { kind:'support', mv:'trickroom', pProtect: 0 };
    else if (mv.includes('tailwind') && P.tw.op <= 0 && !tr) L = { kind:'support', mv:'tailwind', pProtect: 0 };
    if (endangered && mv.some(m => PROTECTS.includes(m)) && !P.lastOpProtect?.['o' + fx.j]) L.pProtect = mode === 'ahead' ? 0.5 : 0.4;
    const T = oppTend(fx.s.id), canProt = mv.some(m => PROTECTS.includes(m)) || T.np > 0;   // what it has done in this Bo3
    if (canProt && !P.lastOpProtect?.['o' + fx.j]) {
      if (P.turn === 1 && T.t1 && T.t1p / T.t1 >= 0.5) { L.pProtect = Math.max(L.pProtect, 0.65); L.learn = `se protegió en el T1 ${T.t1p} de ${T.t1} veces`; }
      else if (T.n >= 3 && T.np / T.n >= 0.34) { L.pProtect = Math.max(L.pProtect, Math.min(0.6, T.np / T.n)); L.learn = `se protege ${T.np} de ${T.n} turnos`; } }
    if (T.sw >= 2) L.sw = T.sw;
    if (endangered && L.pProtect && L.kind === 'attack') L.alt = 'protect';
    if (P.lock['o' + fx.j]) L.locked = true; if (P.lastOpProtect['o' + fx.j]) L.prot2 = true;
    likely['o' + fx.j] = L; out.likely.push({ fx, L }); });
  const threat = {};
  foes.forEach(fx => { if (!fx) return; const L = likely['o' + fx.j] || {}; const pAtk = L.kind === 'attack' ? 1 - (L.pProtect || 0) : 0.3;
    mine.forEach(mx => { if (!mx) return; const h = H(fx, mx); if (!h) return; let ko = h.r.ohko;
      if (wxAlt) { const h2 = bestHit(fx.s, mx.s, Object.assign({}, F, { weather: wxAlt.w })); if (h2 && h2.r.ohko > ko) ko = ko * 0.7 + h2.r.ohko * 0.3; }   // their weather may come in first
      const fast = h.prio || faster(sp('op', fx), sp('me', mx)), key = 'm' + mx.i, eff = ko * pAtk * (L.kind === 'attack' && L.target && L.target !== mx ? 0.6 : 1);
      const score = eff * (fast ? 1 : 0.4);
      if (!threat[key] || score > threat[key].score) threat[key] = { foe: fx, ...h, fast, eff, score }; }); });
  const pProt = fx => (likely['o' + fx.j] || {}).pProtect || 0;
  const wideGuard = foes.some(fx => fx && fx.s.mv.includes('wideguard'));
  // options for each of your actives
  const opts = mine.map(mx => { if (!mx) return []; const o = [], onF = P.onField['m' + mx.i] || 0, th = threat['m' + mx.i], hp = mx.s.hp;
    const isWin = out.myWin === mx.i;
    for (const mv of mx.s.mv) { const M = D.moves[mv]; if (!M) continue;
      if (M.c !== 'S') { const spread = ['allAdjacentFoes','allAdjacent'].includes(M.tg); if (mv === 'fakeout' && onF > 0) continue; if (charges(mx.s, mv, F)) continue;
        const targets = foes.filter(Boolean); if (!targets.length) continue;
        for (const tg of spread ? [targets] : targets.map(t => [t])) { let val = 0, hits = [], blocked = 0, risky = false;
          for (const t of tg) { if (M.pr > 0 && prioBlocked(t.s, F)) { blocked++; continue; }
            const r = playCalc(mx.s, t.s, mv, F, spread); if (r.error) continue; if (!(r.pmax > 0)) { blocked++; continue; }   // immune: a wasted move
            const pp = pProt(t); let v = r.ohko * 100 + Math.min(100, r.pmax / Math.max(1, t.s.hp) * 100) * 0.35;
            if (out.opWin === t.j) v += 25 * r.ohko;                                   // remove their win condition
            v *= 1 - (spread ? pp * 0.5 : pp) * (mode === 'behind' ? 0.6 : mode === 'ahead' ? 1.2 : 1);
            if (!spread && pp >= 0.4 && r.ohko >= 0.9) risky = true;                     // only works if they don't Protect
            let wx = null;                                                               // if their setter comes in, this hit is under their weather
            if (wxAlt && WX_MOVE(mv)) { const r2 = playCalc(mx.s, t.s, mv, Object.assign({}, F, { weather: wxAlt.w }), spread);
              if (!r2.error) { const b1 = r.ohko * 100 + Math.min(100, r.pmax / Math.max(1, t.s.hp) * 100) * 0.35, b2 = r2.pmax > 0 ? r2.ohko * 100 + Math.min(100, r2.pmax / Math.max(1, t.s.hp) * 100) * 0.35 : 0;
                if (b1 > 0) v *= 0.7 + 0.3 * Math.min(1.5, b2 / b1); if (r2.pmax < r.pmax * 0.85) wx = { r: r2, j: wxAlt.j, w: wxAlt.w }; } }
            val += v; hits.push({ t, r, wx }); }
          if (mv === 'fakeout' && hits.length) { val += 40; const ft = hits[0].t; if (out.opWin === ft.j) val += 10; }
          if (spread && wideGuard) val *= 0.6;
          if (spread && M.tg === 'allAdjacent') { const ally = mine.find(z => z && z !== mx); if (ally && !sideForm(ally.s).ty.includes('Flying') && playAb(ally.s) !== 'levitate') val -= 25; }
          if (!hits.length) { if (blocked) o.push({ mv, val: -1, blocked: true }); continue; }
          o.push({ mv, val, hits, spread, risky, ally: spread && M.tg === 'allAdjacent', wg: spread && wideGuard }); } }
      else if (PROTECTS.includes(mv)) { if (P.lastProtect['m' + mx.i]) continue;
        const lim = mode === 'ahead' ? 0.35 : mode === 'behind' ? 0.8 : 0.5;
        const danger = th && th.fast && th.eff >= lim && !(hp <= 10 && th.prio);             // rule 15: don't save a mon at 1-10 % vs priority
        const stall = (P.tr > 0 && all.filter(e => e.side === 'me').every(e => all.filter(z => z.side === 'op').some(z => z.v < e.v))) || P.tw.op > 0;
        const fakeBlock = foes.some(fx => fx && likely['o' + fx.j].kind === 'fakeout' && likely['o' + fx.j].target === mx);
        const slowKo = !danger && th && !th.fast && th.eff >= 0.9 && !(H(mx, th.foe) && H(mx, th.foe).r.ohko >= 0.9);   // you move first but don't KO it, and it KOs you back
        o.push({ mv, val: danger ? 60 + th.eff * 30 + (isWin ? 25 : 0) : fakeBlock ? 52 : slowKo ? 22 + (isWin ? 8 : 0) : stall ? 30 : 4, protect: true, th, stall: !danger && !fakeBlock && !slowKo && stall, fakeBlock: !danger && fakeBlock, slowKo, safe: danger || fakeBlock || slowKo }); }
      else if (mv === 'tailwind') { if (P.tw.me <= 0 && !tr) { const need = all.some(e => e.side === 'op' && all.some(z => z.side === 'me' && z.v < e.v)); o.push({ mv, val: need ? 55 : 10, support: true }); } }
      else if (mv === 'trickroom') { const slow = all.filter(z => z.side === 'me').every(z => all.filter(y => y.side === 'op').every(y => y.v > z.v)); o.push({ mv, val: tr ? -1 : slow ? 60 : 8, support: true }); }
      else if (REDIRECT.includes(mv)) { const ally = mine.find(z => z && z !== mx), at = ally && threat['m' + ally.i]; o.push({ mv, val: at && at.r.ohko >= 0.5 ? 50 + (out.myWin === ally.i ? 15 : 0) : 6, support: true, ally }); } }
    // switch: a benched teammate that takes their hits better (keeps the threatened mon for later)
    if (th && th.eff >= 0.5 && th.fast) {
      const bench = myAliveIdx.filter(i => !P.me.includes(i)).map(i => { const s = playSide('me', i);
        const worst = foes.filter(Boolean).map(fx => bestHit(fx.s, s, F)).filter(Boolean).reduce((m, h) => Math.max(m, Math.min(100, h.r.pmax / Math.max(1, s.hp) * 100)), 0);
        return { i, s, worst, intim: playAb(s) === 'intimidate' }; }).sort((a, b) => a.worst - b.worst)[0];
      if (bench && bench.worst < 60) { const util = ['fakeout','tailwind','trickroom'].some(m => mx.s.mv.includes(m)) || playAb(mx.s) === 'intimidate';
        o.push({ switchTo: bench, val: 45 + (60 - bench.worst) / 2 + (isWin ? 25 : 0) + (util ? 10 : 0) + (bench.intim ? 8 : 0), th, keep: isWin ? 'win' : util ? 'util' : '' }); } }
    return o.sort((a, b) => b.val - a.val).slice(0, 7); });
  // best pair: an attack only counts if its user moves (not KO'd first, not flinched), and avoid overkill on one target
  const live = (o, mx, other, ox) => { if (!o || o.protect || o.switchTo || !mx) return { v: o ? o.val : 0 };
    let p = 0, cover = null; const th = threat['m' + mx.i];
    if (th && th.fast && th.eff >= 0.5) { const c = other && other.hits && other.hits.find(h => h.t === th.foe && h.r.ohko >= 0.9 && faster(sp('me', ox), sp('op', th.foe)));
      p = th.eff * (c ? 1 - c.r.ohko : 1); cover = c ? mon(ox.s.id).es : null; }
    const fo = foes.find(fx => fx && likely['o' + fx.j].kind === 'fakeout' && likely['o' + fx.j].target === mx); if (fo && !(o.hits && o.hits.some(h => h.t === fo && h.r.ohko >= 0.9 && faster(sp('me', mx), sp('op', fo))))) p = Math.max(p, 0.55);
    return { v: o.val * (1 - p * 0.85), cover, flinch: !!fo }; };
  const A = opts[0].length ? opts[0] : [null], B = opts[1].length ? opts[1] : [null];
  let best = null;
  for (const a of A) for (const b of B) { if (a && b && a.switchTo && b.switchTo && a.switchTo.i === b.switchTo.i) continue;
    const la = live(a, mine[0], b, mine[1]), lb = live(b, mine[1], a, mine[0]); let v = la.v + lb.v;
    if (a && b && a.hits && b.hits && foes.filter(Boolean).length > 1) {     // both into the same foe while another one is free
      for (const [x, y] of !a.spread ? [[a, b]] : !b.spread ? [[b, a]] : []) {
        const t = x.hits[0].t, hy = y.hits.find(h => h.t === t); if (!hy) continue;
        const rx = x.hits[0].r, ry = hy.r, low = y.spread ? x.val : Math.min(x.val, y.val), stam = playAb(t.s) === 'stamina', fx = stam && D.moves[x.mv].c === 'P' ? 0.67 : 1, fy = stam && D.moves[y.mv].c === 'P' ? 0.67 : 1;
        const both = Math.min(rx.pmin + ry.pmin * fy, ry.pmin + rx.pmin * fx) >= t.s.hp;
        v -= low * Math.max(rx.ohko, ry.ohko);                     // one of them already KOs: the other attack is wasted
        if (pProt(t) >= 0.3) v -= low * 0.5;                       // and both are lost if it protects
        if (!both && Math.max(rx.ohko, ry.ohko) < 0.5) v -= low * 0.3; // not even together they KO it
      } }
    if (a && b && a.protect && b.protect) v -= mode === 'behind' ? 40 : 15;              // double Protect while behind is usually a mistake
    if (!best || v > best.v) best = { v, a, b, la, lb }; }
  mine.forEach((mx, k) => { if (!mx) { out.me.push(null); return; } const pick = k === 0 ? best.a : best.b, lv = k === 0 ? best.la : best.lb;
    const alt = opts[k].find(o => o !== pick && o.val > 0);
    const f = foes.filter(Boolean), unsure = f.find(fx => fx.s.guess && sp('me', mx) && (() => { const b = P.spd[fx.s.key] || {}, lo = b.lo != null ? b.lo * speedMult(fx.s, 'op', F) : minSpeedOf(fx.s), hi = b.hi != null ? b.hi * speedMult(fx.s, 'op', F) : sp('op', fx).v, me = sp('me', mx).v; return me > lo && me < hi * (P.tw.op > 0 ? 1 : 1); })());
    out.me.push({ i: mx.i, s: mx.s, pick, alt, th: threat['m' + mx.i], cover: lv && lv.cover, flinch: lv && lv.flinch, unsure: unsure ? mon(unsure.s.id).es : null,
      mega: !P.myMega && !!megaForItem(mx.s.id, mx.s.it), win: out.myWin === mx.i }); });
  if (wideGuard) out.notes.push('Tienen Vasta Guardia: tus ataques en área pueden quedarse en nada.');
  const myS = mine.filter(Boolean).map(x => x.s), picks = out.me.filter(Boolean).map(z => z.pick).filter(Boolean);
  if (wxAlt && (myS.some(x => WEATHER_AB[playAb(x)] || SPEED_AB[playAb(x)] || (!P.myMega && megaForItem(x.id, x.it) && WEATHER_AB[megaForItem(x.id, x.it).ab[0]])) || picks.some(o => o.hits && WX_MOVE(o.mv))))
    out.notes.push(`Piensa en lo que tienen detrás: ${mon(S.opp[wxAlt.j].id).es} (${abEs(wxAlt.ab)}) puede entrar y poner ${WX_ES[wxAlt.w]} antes de que ataques; los cambios van antes que los movimientos.`);
  const intim = back.find(b => playAb(b.s) === 'intimidate');
  if (intim && picks.some(o => o.hits && D.moves[o.mv] && D.moves[o.mv].c === 'P')) out.notes.push(`Pueden sacar a ${mon(S.opp[intim.j].id).es} con Intimidación: tus ataques físicos bajarían un nivel.`);
  const cmd = ['tatsugiri','dondozo'].map(id => S.opp.findIndex(o => o.id.startsWith(id))), cmdOn = cmd.every(j => j >= 0 && !P.ko['o' + j] && (P.seen.length < 4 || P.seen.includes(S.opp[j].id)));
  if (cmdIn) out.notes.push('Tatsugiri está dentro de Dondozo (Comandante): no se le puede atacar y Dondozo lleva +2 en todo. Céntrate en Dondozo.');
  else if (cmdOn && !cmd.every(j => P.op.includes(j))) out.notes.push('Cuidado con Tatsugiri y Dondozo: si coinciden en el campo, Dondozo sube +2 en todo (Comandante) y a Tatsugiri no se le puede atacar. Si puedes, debilita a uno antes.');
  foes.forEach(fx => { if (!fx || playAb(fx.s) !== 'stamina') return; const d = (fx.s.boosts || {}).def || 0;
    out.notes.push(`${mon(fx.s.id).es} tiene ${abEs('stamina')}: cada golpe le sube la Defensa${d > 0 ? ` (ya lleva +${d})` : ''}. Mejor golpes especiales, y no le metas dos físicos el mismo turno.`); });
  out.field = F; return out;
}
const WX_MOVE = mv => { const M = D.moves[mv]; return !!M && (M.t === 'Fire' || M.t === 'Water' || ['weatherball','solarbeam','solarblade','hydrosteam'].includes(mv)); };
const WX_ES = { Sun:'sol', Rain:'lluvia', Sand:'tormenta de arena', Snow:'nieve' }; const WX_EN = { Sun:'sun', Rain:'rain', Sand:'sand', Snow:'snow' };
function playTag(o) {
  if (!o) return '';
  if (o.switchTo) return 'Cambio';
  if (o.protect && o.safe) return 'Segura'; if (o.protect && o.stall) return 'Gasta turnos';
  if (o.risky) return 'Lectura'; if (o.hits && o.hits.some(h => h.r.ohko >= 0.9)) return 'KO';
  return '';
}
function playLine(o) {
  if (!o) return 'Sin una jugada clara: valora cambiar.';
  if (o.switchTo) { const to = mon(o.switchTo.s.id).es;
    return `Cambia a ${to}: aguanta lo que le tiran (como mucho ${fmtPct(o.switchTo.worst)} %)${o.switchTo.intim ? ' y entra con Intimidación' : ''}${o.keep === 'win' ? '; guardas a tu baza para luego' : o.keep === 'util' ? '; conservas su utilidad (Sorpresa, Viento Afín o Intimidación) para más tarde' : ''}.`; }
  const nm = mvEs(o.mv);
  if (o.protect) { if (o.fakeBlock) return `${nm}: bloquea su Sorpresa y no pierdes el turno gratis.`;
    if (o.stall) return `${nm}: gasta un turno de su ${S.play.tr > 0 ? 'Espacio Raro' : 'Viento Afín'}.`;
    if (o.slowKo) return `${nm}: atacas antes, pero no debilitas a ${mon(o.th.foe.s.id).es} y te deja KO con ${mvEs(o.th.mv)}.`;
    return o.th && o.th.r.ohko >= 0.5 ? `${nm}: ${mon(o.th.foe.s.id).es} es más rápido y te hace KO con ${mvEs(o.th.mv)} (${Math.round(o.th.r.ohko * 100)} %).` : `${nm}.`; }
  if (o.support) { if (o.mv === 'tailwind') return `${nm}: su lado es más rápido; con Viento Afín te mueves antes 4 turnos.`;
    if (o.mv === 'trickroom') return `${nm}: tus dos son más lentos que los suyos.`;
    return `${nm}: protege a ${o.ally ? mon(o.ally.s.id).es : 'tu compañero'}, que está amenazado.`; }
  if (!o.hits || !o.hits.length) return `${nm}.`;
  const parts = o.hits.map(h => `${mon(h.t.s.id).es}${pct(h.r) ? ' ' + pct(h.r) : ''}${h.r.ohko >= 1 ? ' · KO seguro' : h.r.ohko > 0 ? ` · ${Math.round(h.r.ohko * 100)} % de KO` : ''}${h.wx ? ` (${I18N.lang === 'en' ? 'in ' + WX_EN[h.wx.w] : 'con ' + WX_ES[h.wx.w]}: ${pct(h.wx.r) || fmtPct(Math.min(100, h.wx.r.pmax)) + ' %'})` : ''}`);
  return `${nm} → ${parts.join(' y ')}${o.mv === 'fakeout' ? ' (le hace retroceder)' : ''}${o.ally ? '. Ojo: también golpea a tu compañero.' : '.'}`;
}

function openPlay() {
  if (!S.play) S.play = playNew(); if (!S.cur) S.cur = curNew();
  if (S.res && S.res.top[0] && !S.cur.brought.length) { const p = S.res.top[S.chosen != null ? S.chosen : 0]; S.cur.brought = [...p.L, ...p.back].map(i => S.team[i].id); S.cur.lead = p.L.map(i => S.team[i].id); }
  if (!S.cur.start) S.cur.start = Date.now();
  renderPlay(); const d = $('#play'); if (!d.open) d.showModal(); save();
}
const hpChips = (key) => { const v = S.play.ko[key] ? 'ko' : String(S.play.hp[key] == null ? 100 : S.play.hp[key]);
  const opts = ['100','75','50','25','ko']; if (!opts.includes(v)) opts.unshift(v);   // exact % read live from Showdown
  return `<div class="hpc">${opts.map(x => `<button data-php="${key}:${x}" aria-pressed="${v === x}">${x === 'ko' ? 'KO' : x + ' %'}</button>`).join('')}</div>`; };
const BST_ES = { atk:'Atq', def:'Def', spa:'AtEsp', spd:'DefEsp', spe:'Vel' };
const bstTxt = key => { const b = S.play.bst && S.play.bst[key]; if (!b || !Object.keys(b).length) return ''; return `<p class="small bst" style="margin:2px 0 0">${Object.keys(BST_ES).filter(k => b[k]).map(k => `<span class="pill ${b[k] > 0 ? 'up' : 'dn'}">${BST_ES[k]} ${b[k] > 0 ? '+' : ''}${b[k]}</span>`).join(' ')}</p>`; };
function playSlot(side, k) {
  const P = S.play, idx = P[side][k], pool = side === 'me' ? S.team.map((t, i) => i).filter(i => S.cur.brought.includes(S.team[i].id)) : S.opp.map((o, j) => j);
  const busy = P[side].filter((x, n) => n !== k && x != null), key = (side === 'me' ? 'm' : 'o') + idx;
  const pick = `<div class="pk">${pool.filter(x => !busy.includes(x) && !P.ko[(side === 'me' ? 'm' : 'o') + x]).map(x => { const id = side === 'me' ? S.team[x].id : S.opp[x].id;
    const sp = side === 'me' ? tspr(S.team[x], 40) : spr(S.play.opMega === S.opp[x].id ? S.opp[x].mega : id, 40);
    return `<button data-pslot="${side}:${k}:${x}" aria-pressed="${x === idx}" aria-label="${esc(mon(id).es)}">${sp}</button>`; }).join('')}</div>`;
  if (idx == null) return `<div class="ps empty"><small>${side === 'me' ? 'Tu Pokémon' : 'Su Pokémon'} ${k + 1}</small>${pick}</div>`;
  const id = side === 'me' ? S.team[idx].id : S.opp[idx].id, o = side === 'op' ? S.opp[idx] : null;
  const megaBtn = o && o.mega ? `<label class="small"><input type="checkbox" data-pmega="${idx}"${P.opMega === o.id ? ' checked' : ''}> Megaevolucionado</label>` : '';
  const mvList = (side === 'me' ? S.team[idx].mv : Array.from(new Set(revealed(key).concat(sideFromOpp(idx).mv)))).filter(m => D.moves[m]).slice(0, 6);
  const used = `<div class="mvc"><small>${side === 'me' ? 'Usaste este turno:' : 'Usó este turno:'}</small>${mvList.map(m => `<button data-pmv="${key}:${m}" aria-pressed="${P.tm[key] === m}">${esc(mvEs(m))}</button>`).join('')}${side === 'op' && !o.sheet ? `<button data-pother="${key}" aria-pressed="${P.other === key || (P.tm[key] && !mvList.includes(P.tm[key]))}">Otro…</button>` : ''}</div>${P.other === key ? `<select data-pothersel="${key}" aria-label="Otro movimiento"><option value="">Elige el movimiento…</option>${allMovesOpts()}</select>` : ''}`;
  return `<div class="ps"><div class="lbl"><b>${side === 'me' ? tspr(S.team[idx], 44) : spr(P.opMega === id && o.mega ? o.mega : id, 44)} ${esc(mon(id).es)}</b><button class="x" data-pclear="${side}:${k}" aria-label="Cambiar">⇄</button></div>${hpChips(key)}${bstTxt(key)}${megaBtn}${P.swap === side + k ? pick : ''}${used}${side === 'op' && spdRead(idx) ? (r => `<p class="small" data-spdread style="margin:0"><b>${esc(r.txt)}</b>${r.why ? ` <span>${esc(r.why)}</span>` : ''}</p>`)(spdRead(idx)) : ''}</div>`;
}
let MVOPTS = null;
const allMovesOpts = () => MVOPTS || (MVOPTS = Object.keys(D.moves).filter(k => !k.startsWith('__') && D.moves[k].es).sort((a, b) => mvEs(a).localeCompare(mvEs(b))).map(k => `<option value="${k}">${esc(mvEs(k))}</option>`).join(''));
// "who moved first?" for pairs that used moves of the same priority
function ordBlock() {
  const P = S.play, prs = ordPairs(); if (!prs.length) return '';
  return `<div class="ord"><h2 class="pt">¿Quién se movió antes?</h2>${prs.map(({ j, i, k }) => { const o = mon(S.opp[j].id).es, m = mon(S.team[i].id).es;
    return `<div class="chips"><button data-pord="${k}:o" aria-pressed="${P.ord[k] === 'o'}">${esc(`Su ${o} antes`)}</button><button data-pord="${k}:m" aria-pressed="${P.ord[k] === 'm'}">${esc(`Tu ${m} antes`)}</button></div>`; }).join('')}
    <p class="small mut" style="margin:4px 0 0">Con la misma prioridad, el orden delata su velocidad y afino sus cálculos. No lo marques si alguien tenía la Velocidad cambiada (Viento Hielo, Tumba Rocas…).</p></div>`;
}
function renderPlay() {
  const P = S.play, el = $('#playBody'); if (!P) return; playFix(P);
  const g3 = S.fmt === 'bo3' ? `Bo3 P${S.game + 1} · ` : '';
  $('#playStep').textContent = g3 + (P.step === 1 ? 'Paso 1 de 3 · Vista previa' : P.step === 2 ? `Paso 2 de 3 · Turno ${P.turn}` : 'Paso 3 de 3 · Resultado');
  $$('[data-pcoach]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.pcoach === '1') === P.coach)));
  if (S.opp.length < 2 || S.team.length < 4) { el.innerHTML = `<div class="empty"><p style="margin:0 0 10px">${S.team.length < 4 ? 'Primero elige tu equipo: carga uno de los equipos del meta o pega el tuyo.' : 'Añade los seis del rival: búscalos o pega su hoja.'}</p><div class="res">${S.team.length < 4 ? '<button class="pri" data-pgo="teams">Ver equipos del meta</button><button data-pgo="team">Pegar mi equipo</button>' : '<button class="pri" data-pgo="opp">Añadir rival</button><button data-pgo="sheet">Pegar hoja del rival</button>'}</div></div>`; return; }
  if (P.step === 1) {
    const plan = S.res.top[S.chosen != null ? S.chosen : 0], c = S.cur;
    const why = plan.why.filter(w => w[0] === '+').slice(0, 2).concat(plan.why.filter(w => w[0] === '-').slice(0, 1));
    el.innerHTML = `<div class="opp6">${S.opp.map(o => spr(oMega(o) || o.id, 40)).join('')}</div>
      <h2 class="pt">${P.coach ? 'Lleva estos 4' : 'Qué llevas'}</h2>
      <div class="mine6">${S.team.map(t => { const st = c.lead.includes(t.id) ? 'l' : c.brought.includes(t.id) ? 'b' : ''; return `<button class="${st}" data-cm="${t.id}" aria-label="${esc(mon(t.id).es)}">${tspr(t, 52)}<small>${st === 'l' ? 'abre' : st === 'b' ? 'detrás' : ''}</small></button>`; }).join('')}</div>
      <p class="small mut" style="margin:0">Toca para cambiar: 1 toque = lo llevas, 2 = abre, 3 = quitar.</p>
      ${P.coach ? `<ul class="why">${why.map(w => `<li class="${w[0] === '+' ? 'g' : 'b'}">${esc(w[1])}</li>`).join('')}</ul>
      <div class="chips">${S.res.top.map((p, k) => `<button data-pplan="${k}" aria-pressed="${(S.chosen != null ? S.chosen : 0) === k}">Plan ${k + 1} · ${esc(p.tier.toLowerCase())}</button>`).join('')}</div>` : ''}
      ${seriesNote()}<button class="pri cta" data-pstart>Empezar la partida</button>`;
    return;
  }
  if (P.step === 2) {
    const F = playField(), adv = !P.lvRepl && P.coach && P.me.some(x => x != null) && P.op.some(x => x != null) ? playAdvice() : null;
    const fieldChips = `<div class="chips fl"><button data-pfx="twme" aria-pressed="${P.tw.me > 0}">Tu Viento Afín${P.tw.me > 0 ? ' · ' + P.tw.me : ''}</button><button data-pfx="twop" aria-pressed="${P.tw.op > 0}">Su Viento Afín${P.tw.op > 0 ? ' · ' + P.tw.op : ''}</button><button data-pfx="tr" aria-pressed="${P.tr > 0}">Espacio Raro${P.tr > 0 ? ' · ' + P.tr : ''}</button>${F.weather ? `<span class="pill">${esc({ Sun:'Sol', Rain:'Lluvia', Sand:'Arena', Snow:'Nieve' }[F.weather])}</span>` : ''}${F.terrain ? `<span class="pill">${esc({ Grassy:'Campo de Hierba', Psychic:'Campo Psíquico', Electric:'Campo Eléctrico', Misty:'Campo de Niebla' }[F.terrain])}</span>` : ''}</div>`;
    let advice = '';
    if (P.coach && !adv) advice = '<p class="small mut">Marca quién hay en el campo (los suyos y los tuyos) y te digo qué hacer.</p>';
    if (adv) { const M = adv.mode, nmT = i => esc(mon(S.team[i].id).es), nmO = j => esc(mon(S.opp[j].id).es);
      const modeTxt = M.mode === 'ahead' ? `Vas ganando (${M.myLeft} contra ${M.opLeft}): juega seguro, sin lecturas.` : M.mode === 'behind' ? `Vas perdiendo (${M.myLeft} contra ${M.opLeft}): la jugada segura no basta, busca la línea que gana.` : `Partida igualada (${M.myLeft} contra ${M.opLeft}): primero lo seguro, luego castiga su jugada más probable.`;
      const likely = adv.likely.map(({ fx, L }) => `<span>${esc(mon(fx.s.id).es)}: ${L.kind === 'fakeout' ? `Sorpresa a ${L.target ? esc(mon(L.target.s.id).es) : 'uno de los tuyos'}` : L.kind === 'support' ? esc(mvEs(L.mv)) : L.mv ? `${esc(mvEs(L.mv))} a ${esc(mon(L.target.s.id).es)}` : '—'}${L.pProtect ? ' (o Protección)' : ''}${L.locked ? ' <em>· bloqueado por su objeto elegido</em>' : ''}${L.prot2 ? ' <em>· se acaba de proteger, difícil que repita</em>' : ''}${L.learn ? ` <em>· ${esc(L.learn)}</em>` : ''}${L.sw ? ` <em>· ${esc(`ha cambiado ${L.sw} veces`)}</em>` : ''}</span>`).join(' · ');
      advice = `<div class="planbox"><p style="margin:0"><b>${esc(modeTxt)}</b></p>
        ${adv.myWin != null || adv.opWin != null ? `<p class="small" style="margin:4px 0 0">${adv.myWin != null ? `<span>Tu baza: ${nmT(adv.myWin)}, cuídala.</span>` : ''} ${adv.opWin != null ? (P.op.includes(adv.opWin) ? `<span>Su mayor amenaza: ${nmO(adv.opWin)}, quítala cuanto antes.</span>` : `<span>Su mayor amenaza: ${nmO(adv.opWin)} (aún no ha salido).</span>`) : ''}</p>` : ''}
        ${likely ? `<p class="small mut" style="margin:4px 0 0"><span>Lo más probable del rival:</span> ${likely}</p>` : ''}</div>
      <h2 class="pt">Qué hacer</h2>${adv.me.map(a => !a ? '' : `<div class="adv"><div class="lbl"><b>${tspr(S.team[a.i], 36)} ${esc(mon(a.s.id).es)}</b><span>${playTag(a.pick) ? `<span class="pill tag t-${esc(playTag(a.pick).toLowerCase().replace(/ /g, '-'))}">${esc(playTag(a.pick))}</span>` : ''}${a.th && a.th.eff >= 0.5 && a.th.fast ? ' <span class="pill warn">En peligro</span>' : ''}</span></div>
        ${a.mega ? `<p class="small" style="margin:0"><b>Megaevoluciona este turno.</b>${adv.wxAlt && WEATHER_AB[megaForItem(a.s.id, a.s.it).ab[0]] && WEATHER_AB[megaForItem(a.s.id, a.s.it).ab[0]] !== adv.wxAlt.w ? ` <span>${esc(`Tu ${WX_ES[WEATHER_AB[megaForItem(a.s.id, a.s.it).ab[0]]]} de este turno es seguro (megaevolucionas después de los cambios), pero ${mon(S.opp[adv.wxAlt.j].id).es} puede entrar el siguiente y poner ${WX_ES[adv.wxAlt.w]}: no cuentes con él más allá.`)}</span>` : ''}</p>` : ''}
        <p style="margin:4px 0 0">${esc(playLine(a.pick))}</p>
        ${a.pick && a.pick.risky ? `<p class="small" style="margin:2px 0 0">${esc('Es una lectura: si se protege, pierdes el turno. Hazla solo si crees que atacará.')}</p>` : ''}
        ${a.cover && a.pick && !a.pick.protect && !a.pick.switchTo ? `<p class="small" style="margin:2px 0 0">${esc(`Puedes atacar: ${a.cover} debilita antes a ${mon(a.th.foe.s.id).es}.`)}</p>` : a.th && a.th.fast && a.th.eff >= 0.5 && a.pick && a.pick.hits ? `<p class="small" style="margin:2px 0 0;color:var(--bad)">${esc(`Riesgo: ${mon(a.th.foe.s.id).es} es más rápido y puede debilitarte antes con ${mvEs(a.th.mv)}.`)}</p>` : ''}
        ${a.flinch && a.pick && a.pick.hits ? `<p class="small" style="margin:2px 0 0">${esc('Ojo: probablemente te hagan Sorpresa; este ataque podría no salir.')}</p>` : ''}
        ${a.unsure ? `<p class="small" style="margin:2px 0 0">${esc(`Velocidad dudosa contra ${a.unsure} (depende de su reparto): si importa quién va antes, juega seguro.`)}</p>` : ''}
        ${a.alt ? `<p class="small mut" style="margin:4px 0 0">Alternativa: ${esc(playLine(a.alt))}</p>` : ''}</div>`).join('')}
      ${adv.notes.map(n => `<p class="small">${esc(n)}</p>`).join('')}
      <p class="small mut">Orden: ${adv.order.map(e => `${esc(e.nm)}${e.side === 'op' ? '*' : ''}`).join(' › ')}${P.tr > 0 ? ' (Espacio Raro)' : ''} · * suyo</p>
      ${S.opp.some(o => !o.sheet) ? '<p class="small mut">Sin su hoja, supongo los sets más usados. Pega su hoja para cálculos con sus movimientos reales.</p>' : ''}`; }
    el.innerHTML = `${P.lv ? `<p class="small livebar">${P.lvRepl ? esc(lvReplTxt(P.lvRepl)) : 'En directo desde Showdown: se rellena solo cada turno.'}</p>` : ''}<h2 class="pt">Su lado</h2><div class="two2">${playSlot('op', 0)}${playSlot('op', 1)}</div>
      <h2 class="pt">Tu lado</h2><div class="two2">${playSlot('me', 0)}${playSlot('me', 1)}</div>${ordBlock()}${fieldChips}${advice}
      <div class="res" style="margin-top:12px">${P.lv ? '' : '<button class="pri" data-pnext>Siguiente turno</button>'}<button data-pend>Terminar partida</button></div>`;
    return;
  }
  el.innerHTML = `<h2 class="pt">¿Cómo ha ido?</h2><label>Notas (opcional)<textarea id="playNote" placeholder="T2 Protección en el lado equivocado; su Incineroar llevaba Baya Zidra…">${esc(S.cur.note || '')}</textarea></label>
    ${S.mode === 'showdown' ? `<label style="margin-top:8px">Enlace de la repetición de Showdown (opcional)<input id="playRp" type="url" inputmode="url" placeholder="https://replay.pokemonshowdown.com/…"></label><p class="small mut" style="margin:2px 0 8px">${typeof window.claude !== 'undefined' ? 'Lo guardo con la partida. Luego escribe «revisa mis partidas» en el chat del proyecto: la analizo y comparo mis consejos con lo que jugaste.' : 'Al guardar la analizo y comparo mis consejos con lo que jugaste.'}</p>` : ''}
    <div class="res"><button class="win" data-pres="W">Gané</button><button class="loss" data-pres="L">Perdí</button></div><button data-pback style="margin-top:8px">Volver a la partida</button>`;
}
function playEvent(d) {
  const P = playFix(S.play);
  if (d.pcoach !== undefined) { P.coach = TURN_HELP && d.pcoach === '1'; }
  else if (d.pplan !== undefined) { S.chosen = +d.pplan; const p = S.res.top[S.chosen]; S.cur.brought = [...p.L, ...p.back].map(i => S.team[i].id); S.cur.lead = p.L.map(i => S.team[i].id); renderPreview(); }
  else if (d.pstart !== undefined) { P.step = 2; P.turn = 1; const lead = S.cur.lead.map(id => S.team.findIndex(t => t.id === id)).filter(i => i >= 0); P.me = [lead[0] ?? null, lead[1] ?? null]; P.op = [null, null]; }
  else if (d.pslot) { const [side, k, x] = d.pslot.split(':'); const prev = P[side][+k]; P[side][+k] = +x; P.swap = null; const key = (side === 'me' ? 'm' : 'o') + x; if (prev !== +x) P.onField[key] = 0;
    if (prev != null && prev !== +x) delete P.lock[(side === 'me' ? 'm' : 'o') + prev];
    if (side === 'op' && !P.seen.includes(S.opp[+x].id)) P.seen.push(S.opp[+x].id); }
  else if (d.pmv) { const [key, mv] = d.pmv.split(':'); P.tm[key] = P.tm[key] === mv ? undefined : mv; P.other = null; }
  else if (d.pord) { const [k, r] = d.pord.split(':'); P.ord[k] = P.ord[k] === r ? undefined : r; }
  else if (d.pother) { P.other = P.other === d.pother ? null : d.pother; }
  else if (d.pclear) { const [side, k] = d.pclear.split(':'); P.swap = P.swap === side + k ? null : side + k; }
  else if (d.php) { const [key, v] = d.php.split(':'); if (v === 'ko') { P.ko[key] = true; const side = key[0] === 'm' ? 'me' : 'op', idx = +key.slice(1); const k = P[side].indexOf(idx); if (k >= 0) P[side][k] = null; } else { P.ko[key] = false; P.hp[key] = +v; } }
  else if (d.pmega !== undefined) { const o = S.opp[+d.pmega]; P.opMega = P.opMega === o.id ? null : o.id; S.megaUsed = P.opMega; }
  else if (d.pfx) { if (d.pfx === 'twme') P.tw.me = P.tw.me > 0 ? 0 : 4; if (d.pfx === 'twop') P.tw.op = P.tw.op > 0 ? 0 : 4; if (d.pfx === 'tr') P.tr = P.tr > 0 ? 0 : 5; }
  else if (d.pnext !== undefined) { const adv = !P.lvAdv && P.coach && P.me.some(x => x != null) && P.op.some(x => x != null) ? playAdvice() : null;
    const h = { t: P.turn, m:{}, o:{}, a:{} };
    Object.entries(P.tm).forEach(([k, mv]) => { if (mv) (k[0] === 'm' ? h.m : h.o)[k] = mv; });
    if (P.lvAdv) h.a = Object.assign({}, P.lvAdv); else if (adv) adv.me.forEach(a => { if (a && a.pick) h.a['m' + a.i] = a.pick.switchTo ? '>' + a.pick.switchTo.i : a.pick.mv; });
    deduceSpeeds(); if (Object.keys(P.ord).some(k => P.ord[k])) h.ord = Object.assign({}, P.ord);
    if (P.osw && P.osw.length) { h.osw = P.osw.map(id => { const j = lvOpp(id); return j >= 0 ? 'o' + j : null; }).filter(Boolean); } P.osw = null;
    P.hist.push(h); P.lastProtect = {}; P.lastOpProtect = {};
    P.me.forEach(i => { if (i == null) return; const k = 'm' + i, u = P.tm[k], a = adv && adv.me.find(z => z && z.i === i);
      if (u ? PROTECTS.includes(u) : a && a.pick && a.pick.protect) P.lastProtect[k] = true;
      if (u && D.moves[u] && /^choice/.test(S.team[i].it || '') && !(P.noItem && P.noItem[k])) P.lock[k] = u; });   // your Choice item locks you into that move
    P.op.forEach(j => { if (j == null) return; const k = 'o' + j, u = P.tm[k]; if (!u) return; if (PROTECTS.includes(u)) P.lastOpProtect[k] = true;
      if (D.moves[u] && D.moves[u].c !== 'S' && /^choice/.test(sideFromOpp(j).it || '')) P.lock[k] = u; });
    if (adv) adv.me.forEach(a => { if (a && a.mega && a.pick) P.myMega = true; });
    P.tm = {}; P.ord = {}; P.other = null;
    ['me', 'op'].forEach(side => P[side].forEach(x => { if (x != null) { const key = (side === 'me' ? 'm' : 'o') + x; P.onField[key] = (P.onField[key] || 0) + 1; } }));
    P.tw.me = Math.max(0, P.tw.me - 1); P.tw.op = Math.max(0, P.tw.op - 1); P.tr = Math.max(0, P.tr - 1); P.turn++; }
  else if (d.pend !== undefined) P.step = 3;
  else if (d.pback !== undefined) P.step = 2;
  else if (d.pres) { S.cur.oB = Array.from(new Set(P.seen)); S.cur.oL = []; const note = $('#playNote').value; S.cur.hist = P.hist; S.cur.rp = $('#playRp') ? $('#playRp').value.trim() : ''; S.lastCoach = P.coach; S.play = null; $('#play').close(); logResult(d.pres, note); return; }
  else if (d.pgo) { $('#play').close(); if (d.pgo === 'teams') { S.view = 'teams'; renderHeader(); renderTeams(); } else if (d.pgo === 'team') $('[data-view="team"]').click(); else if (d.pgo === 'sheet') $('#oppPaste').click(); else { S.view = 'preview'; renderHeader(); $('#q').focus(); } return; }
  renderPlay(); save();
}

// turn history with species ids instead of slot keys (readable in the log and comparable with a replay)
function histIds(hist) {
  const id = k => (k[0] === 'm' ? S.team : S.opp)[+k.slice(1)] ? (k[0] === 'm' ? S.team : S.opp)[+k.slice(1)].id : k;
  const map = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [id(k), v]));
  return hist.map(h => ({ t: h.t, m: map(h.m), o: map(h.o), osw: (h.osw || []).map(id), a: Object.fromEntries(Object.entries(h.a || {}).map(([k, v]) => [id(k), v[0] === '>' ? '>' + id('m' + v.slice(1)) : v])) }));
}
function logResult(res, note) {
  const c = S.cur || curNew(), p = S.res && S.chosen != null ? S.res.top[S.chosen] : null;
  const teamIds = new Set(S.team.map(t => t.id));
  const plan = c.brought.filter(x => teamIds.has(x)), lead = c.lead.filter(x => teamIds.has(x));
  let tier = p && !plan.length ? p.tier : '—';
  if (plan.length === 4 && S.res) { const ids = q => [...q.L, ...q.back].map(i => S.team[i].id); const hit = S.res.top.find(q => ids(q).every(x => plan.includes(x)) && (!lead.length || q.L.every(i => lead.includes(S.team[i].id)))); if (hit) tier = hit.tier; }
  if (p && !plan.length) { plan.push(...[...p.L, ...p.back].map(i => S.team[i].id)); lead.push(...p.L.map(i => S.team[i].id)); }
  const bo3 = S.fmt === 'bo3', gm = bo3 ? S.games[S.game] : null;
  const g = { gid: gidNew(), ts: Date.now(), date: dateStr(), mode:S.mode, fmt:S.fmt, game:S.game + 1, opp:S.opp.map(o => o.id), mine:S.team.map(t => t.id), oppMega: S.megaUsed || null,
    oppBrought: bo3 && gm.brought.length ? gm.brought.slice() : c.oB.slice(), oppLead: bo3 && gm.lead.length ? gm.lead.slice() : c.oL.slice(), plan, lead, tier, res, cause:'', note: (note != null ? note : ($('#curNote') ? $('#curNote').value : c.note) || '').trim(), src: S.lastCoach === false ? 'apuntar' : 'coach', start: c.start || null };
  if (c.hist && c.hist.length) g.hist = histIds(c.hist);
  const rpm = (c.rp || '').match(/^https?:\/\/replay\.pokemonshowdown\.com\/[\w-]+/); if (rpm) g.replay = rpm[0];
  if (bo3) { if (!gm.brought.length) gm.brought = c.oB.slice(0, 4); gm.res = res; gm.plan = plan; if (S.game < 2) S.game++; }
  S.lastCoach = undefined; S.chosen = null; S.megaUsed = null; S.cur = curNew(); saveGame(g); renderPreview(); renderLog(); toast(res === 'W' ? 'Victoria guardada en tu registro' : 'Derrota guardada en tu registro');
  if (g.replay && typeof window.claude === 'undefined') { S.view = 'replays'; renderHeader(); $('#rpText').value = g.replay; rpPending = { gid: g.gid }; $('#rpGo').click(); }
  return g;
}
