// Team preview engine for Pokémon Champions (Reg M-D). Rule-based, explainable; no simulator win rates.
(function (root) {
  const T = ['Normal','Fire','Water','Grass','Electric','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];
  // attacking type -> {defending type: multiplier}
  const CH = {
    Normal:{Rock:.5,Ghost:0,Steel:.5}, Fire:{Fire:.5,Water:.5,Grass:2,Ice:2,Bug:2,Rock:.5,Dragon:.5,Steel:2},
    Water:{Fire:2,Water:.5,Grass:.5,Ground:2,Rock:2,Dragon:.5}, Grass:{Fire:.5,Water:2,Grass:.5,Poison:.5,Ground:2,Flying:.5,Bug:.5,Rock:2,Dragon:.5,Steel:.5},
    Electric:{Water:2,Grass:.5,Electric:.5,Ground:0,Flying:2,Dragon:.5}, Ice:{Fire:.5,Water:.5,Grass:2,Ice:.5,Ground:2,Flying:2,Dragon:2,Steel:.5},
    Fighting:{Normal:2,Ice:2,Poison:.5,Flying:.5,Psychic:.5,Bug:.5,Rock:2,Ghost:0,Dark:2,Steel:2,Fairy:.5}, Poison:{Grass:2,Poison:.5,Ground:.5,Rock:.5,Ghost:.5,Steel:0,Fairy:2},
    Ground:{Fire:2,Grass:.5,Electric:2,Poison:2,Flying:0,Bug:.5,Rock:2,Steel:2}, Flying:{Grass:2,Electric:.5,Fighting:2,Bug:2,Rock:.5,Steel:.5},
    Psychic:{Fighting:2,Poison:2,Psychic:.5,Dark:0,Steel:.5}, Bug:{Fire:.5,Grass:2,Fighting:.5,Poison:.5,Flying:.5,Psychic:2,Ghost:.5,Dark:2,Steel:.5,Fairy:.5},
    Rock:{Fire:2,Ice:2,Fighting:.5,Ground:.5,Flying:2,Bug:2,Steel:.5}, Ghost:{Normal:0,Psychic:2,Ghost:2,Dark:.5},
    Dragon:{Dragon:2,Steel:.5,Fairy:0}, Dark:{Fighting:.5,Psychic:2,Ghost:2,Dark:.5,Fairy:.5},
    Steel:{Fire:.5,Water:.5,Electric:.5,Ice:2,Rock:2,Steel:.5,Fairy:2}, Fairy:{Fire:.5,Fighting:2,Poison:.5,Dragon:2,Dark:2,Steel:.5}
  };
  const eff = (a, defTypes) => defTypes.reduce((m, d) => m * ((CH[a] || {})[d] ?? 1), 1);

  const IMM = { levitate:'Ground', eartheater:'Ground', flashfire:'Fire', wellbakedbody:'Fire', waterabsorb:'Water', stormdrain:'Water', dryskin:'Water',
    voltabsorb:'Electric', lightningrod:'Electric', motordrive:'Electric', sapsipper:'Grass' };
  const HALF = { thickfat:['Fire','Ice'], purifyingsalt:['Ghost'], heatproof:['Fire'], waterbubble:['Fire'] };
  const PRIO_BLOCK = ['armortail','dazzling','queenlymajesty'];
  const SPREAD = ['allAdjacentFoes','allAdjacent'];
  const VAR_BP = { lowkick:80, grassknot:80, heavyslam:80, heatcrash:80, lastrespects:100, weatherball:100, ragefist:100, electroball:80,
    gyroball:80, storedpower:60, beatup:40, assurance:80, hex:90, acrobatics:90, facade:85, ordersup:80, orderup:80, dragonenergy:150, eruption:150, waterspout:150 };
  const SPEED_CTRL = ['tailwind','trickroom','icywind','electroweb','rocktomb','thunderwave','bulldoze'];
  const TR_ANSWER = ['taunt','imprison','fakeout','trickroom','quash','encore'];
  const PRIO_MOVES = ['fakeout','suckerpunch','grassyglide','aquajet','bulletpunch','iceshard','shadowsneak','machpunch','vacuumwave','extremespeed','firstimpression','quickattack','jetpunch','accelerock','thunderclap'];

  // Exact Champions stat formula (Showdown champions mod): HP = base + SP + 75; others = (base + SP + 20) x nature
  function stat(base, sp, plusNature) { const v = base + (sp || 0) + 20; return plusNature === 1 ? Math.floor(v * 110 / 100) : plusNature === -1 ? Math.floor(v * 90 / 100) : v; }
  const NATP = { adamant:['atk','spa'], bold:['def','atk'], brave:['atk','spe'], calm:['spd','atk'], careful:['spd','spa'], gentle:['spd','def'], hasty:['spe','def'], impish:['def','spa'], jolly:['spe','spa'], lax:['def','spd'], lonely:['atk','def'], mild:['spa','def'], modest:['spa','atk'], naive:['spe','spd'], naughty:['atk','spd'], quiet:['spa','spe'], rash:['spa','spd'], relaxed:['def','spe'], sassy:['spd','spe'], timid:['spe','atk'] };
  const SK = ['hp','atk','def','spa','spd','spe'];
  function stats(bs, sp, nat) { sp = sp || {}; const n = NATP[nat] || []; const o = {}; SK.forEach((k, i) => { o[k] = k === 'hp' ? bs[0] + (sp.hp || 0) + 75 : stat(bs[i], sp[k], n[0] === k ? 1 : n[1] === k ? -1 : 0); }); return o; }
  const spdRange = (b) => ({ min: stat(b, 0, -1), max: stat(b, 32, 1) });

  // build a combat profile. side: {types, ab, moves:[{id,...}], spe:{min,max}, grounded, name}
  function profile(D, id, opts) {
    const mon = D.mons.find(m => m.id === id); if (!mon) return null;
    opts = opts || {};
    let types = mon.ty, ab = mon.ab, bs = mon.bs, mega = null;
    if (opts.item) { mega = D.megas.find(m => m.item === opts.item && (m.base === mon.id || m.base === mon.id.replace(/eternal$/, '') || m.id.startsWith(mon.id))); }
    if (mega && opts.useMega !== false) { types = mega.ty; ab = mega.ab; bs = mega.bs; }
    const abil = opts.ab && ab.includes(opts.ab) ? opts.ab : (opts.ab || ab[0]);
    const megaAb = mega && opts.useMega !== false ? mega.ab[0] : null;
    return { id, mon, mega, types, bs, ab: megaAb || abil, abs: ab, moves: (opts.moves || []).map(m => Object.assign({ id: m }, D.moves[m] || {})).filter(m => m.t),
      spe: opts.sp ? (s => ({ min: s, max: s }))(stats(bs, opts.sp, opts.nat).spe) : opts.spe ? { min: opts.spe, max: opts.spe } : spdRange(bs[5]),
      wx: ({ drought:'sun', drizzle:'rain', sandstream:'sand', snowwarning:'snow', megasol:'sun' })[megaAb || abil] || null, grounded: !(types.includes('Flying') || (megaAb || abil) === 'levitate'), item: opts.item || '' };
  }

  function moveValue(att, mv, def, ctx) {
    if (!mv || mv.c === 'S') return 0; // S = status, X = special, P = physical
    let bp = mv.p || VAR_BP[mv.id] || 0; if (!bp) return 0;
    let type = mv.t;
    if (mv.id === 'weatherball' && ctx.weather) type = { sun:'Fire', rain:'Water', sand:'Rock', snow:'Ice' }[ctx.weather] || type;
    if (att.ab === 'aerilate' && type === 'Normal') { type = 'Flying'; bp *= 1.2; }
    if (att.ab === 'pixilate' && type === 'Normal') { type = 'Fairy'; bp *= 1.2; }
    if (att.ab === 'refrigerate' && type === 'Normal') { type = 'Ice'; bp *= 1.2; }
    if (IMM[def.ab] === type) return 0;
    if (def.ab === 'soundproof' && mv.snd) return 0;
    if (def.ab === 'goodasgold' && mv.c === 'S') return 0;
    const isPrio = (mv.pr || 0) > 0 || PRIO_MOVES.includes(mv.id);
    if (isPrio && ctx.psychic && def.grounded) return 0;
    if (isPrio && PRIO_BLOCK.includes(def.ab)) return 0;
    if (mv.id === 'fakeout' && (def.ab === 'innerfocus' || def.types.includes('Ghost'))) return 0;
    let e = eff(type, def.types);
    if (type === 'Ground' && !def.grounded) e = 0;
    if (HALF[def.ab] && HALF[def.ab].includes(type)) e *= 0.5;
    if (['earthquake','bulldoze'].includes(mv.id) && ctx.grassy && def.grounded) e *= 0.5;
    const stab = att.types.includes(type) ? (att.ab === 'adaptability' ? 2 : 1.5) : 1;
    let w = 1;
    if (ctx.weather === 'sun') { if (type === 'Fire') w = 1.5; if (type === 'Water') w = 0.5; }
    if (ctx.weather === 'rain') { if (type === 'Water') w = 1.5; if (type === 'Fire') w = 0.5; }
    if (['dragonsmaw'].includes(att.ab) && type === 'Dragon') w *= 1.5;
    if (att.ab === 'transistor' && type === 'Electric') w *= 1.3;
    if (att.ab === 'toughclaws' || att.ab === 'sharpness') w *= 1.2;
    const off = mv.c === 'P' ? att.bs[1] : att.bs[3];
    const dfn = mv.c === 'P' ? def.bs[2] : def.bs[4];
    const ratio = Math.pow(off / Math.max(60, dfn * (def.bs[0] / 85)), 0.6);
    const acc = mv.acc && mv.acc <= 100 ? mv.acc / 100 : 1;
    const spread = SPREAD.includes(mv.tg) ? 0.85 : 1;
    return e * stab * w * Math.min(bp, 150) / 90 * ratio * acc * spread * (isPrio ? 0.75 : 1);
  }
  function bestHit(att, def, ctx) {
    let best = 0, mv = null;
    for (const m of att.moves) { const v = moveValue(att, m, def, ctx); if (v > best) { best = v; mv = m; } }
    return { v: best, mv };
  }

  // opponent default moves: Pikalytics set (>=25%) or STAB placeholders
  function oppMoves(D, id, megaOn) {
    const s = D.sets[id]; const src = s && megaOn && s.alt && s.alt.mega ? s.alt : (s && s.mega && !megaOn && s.alt ? s.alt : s);
    if (src) return src.mv.filter(([, p]) => p >= 25).map(([m]) => m).filter(m => D.moves[m]);
    const mon = D.mons.find(m => m.id === id); const phys = mon.bs[1] >= mon.bs[3];
    return mon.ty.map(t => '__stab_' + t + (phys ? 'P' : 'S'));
  }
  function ensureStab(D) {
    for (const t of T) for (const c of ['P', 'S']) D.moves['__stab_' + t + c] = { n: t, t, c, p: 90, pr: 0, tg: 'normal', acc: 100, es: 'STAB ' + t };
  }

  // matchup value for my M vs their O (positive = good for me)
  function matchup(M, O, ctx) {
    const wx = M.wx || O.wx || ctx.weather; const c2 = wx ? Object.assign({}, ctx, { weather: wx }) : ctx;
    const mine = bestHit(M, O, c2), theirs = bestHit(O, M, c2);
    let v = Math.min(mine.v, 2.4) - 0.85 * Math.min(theirs.v, 2.4);
    let sp = 0;
    if (!ctx.trickroom) { if (M.spe.min > O.spe.max) sp = 0.3; else if (M.spe.max < O.spe.min) sp = -0.3; else if (M.spe.max < O.spe.max) sp = -0.1; }
    else { if (M.spe.max < O.spe.min) sp = 0.25; else if (M.spe.min > O.spe.max) sp = -0.25; }
    if (mine.v >= 1.4 && theirs.v >= 1.4) sp *= 2.5; // both threaten a KO: speed decides
    return { v: v + sp, mine, theirs, sp };
  }
  const symbol = v => v >= 0.55 ? 'o' : v <= -0.55 ? 'x' : '-';

  const yList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
  const has = (P, ids) => P.moves.some(m => ids.includes(m.id));
  const combos4 = n => { const r = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) r.push([a, b, c, d]); return r; };

  /* ---------- what will the opponent bring and lead? ----------
     A small choice model fitted to real team previews with open sheets (opponents of the collected Bo3 replays;
     refit with coach-vgc-partidas/scripts/comprobar_coach.js --fit). Features are per Pokémon plus a few pair combos. */
  const HAS = (o, l) => +l.some(m => o.flags.has(m));
  function predFeats(oppP, M) {
    const I = oppP.map((o, j) => {
      const bs = o.bs, item = o.item || '', col = M.map(r => r[j]);   // col: my six against this Pokémon (v > 0 is good for me)
      return { id: o.id, ab: o.ab, x: [
        HAS(o, ['fakeout']), HAS(o, ['tailwind']), HAS(o, ['trickroom']), +['drought','drizzle','sandstream','snowwarning','megasol'].includes(o.ab), +/surge$/.test(o.ab),
        +(o.baseAb === 'intimidate'), +(o.baseAb === 'prankster'), HAS(o, ['followme','ragepowder']), HAS(o, ['icywind','electroweb','thunderwave']), HAS(o, ['partingshot','uturn','flipturn','voltswitch']),
        +!!o.mega, (bs[5] - 80) / 50, +(bs[5] <= 60), (Math.max(bs[1], bs[3]) - 100) / 40, (bs[0] + bs[2] + bs[4] - 250) / 80,
        +(item === 'focussash'), +(item === 'choicescarf'), +(item === 'assaultvest'), HAS(o, ['lastrespects']) + +(o.ab === 'supremeoverlord'), HAS(o, ['swordsdance','dragondance','nastyplot','calmmind','quiverdance','irondefense','shellsmash']),
        HAS(o, ['spore','sleeppowder','yawn','hypnosis']), 0, (o.usage || 0) / 30,
        -col.reduce((s, c) => s + c.v, 0) / col.length, -Math.min(...col.map(c => c.v)), col.filter(c => c.v >= .55).length / col.length, col.filter(c => c.v <= -.55).length / col.length,
        col.reduce((s, c) => s + c.theirs.v, 0) / col.length, col.reduce((s, c) => s + c.mine.v, 0) / col.length ] };
    });
    const WX = { drought: ['chlorophyll','solarpower','protosynthesis'], drizzle: ['swiftswim'], sandstream: ['sandrush','sandforce'], snowwarning: ['slushrush'] };
    I.forEach(a => { for (const [w, l] of Object.entries(WX)) if (l.includes(a.ab) && I.some(b => b.ab === w)) a.x[21] = 1; });
    return I;
  }
  const dozo = (a, b) => a.id === 'dondozo' && b.id.startsWith('tatsugiri');
  function pairFeats(a, b) {   // indexes: 0 Fake Out, 1 Tailwind, 2 Trick Room, 3 weather setter, 7 redirection, 10 Mega, 13 offence, 18 late game, 19 setup, 21 weather abuser
    const x = a.x, y = b.x, or = (p, q) => +((x[p] && y[q]) || (y[p] && x[q]));
    return x.map((v, k) => v + y[k]).concat(or(0, 1), or(0, 2), or(0, 19), or(3, 21), +(x[10] && y[10]), +(dozo(a, b) || dozo(b, a)), or(7, 19), or(7, 2), Math.max(x[13], y[13]), +(x[18] && y[18]));
  }
  function quadFeats(q) {
    const c = k => q.filter(p => p.x[k]).length, d = q.some(p => p.id === 'dondozo'), t = q.some(p => p.id.startsWith('tatsugiri'));
    return q[0].x.map((_, k) => q.reduce((s, p) => s + p.x[k], 0) / 2).concat(Math.max(0, c(10) - 1), +(c(10) > 0), +(c(3) > 0 && c(21) > 0), +(d && t), +(c(0) > 0), +(c(1) + c(2) + c(8) > 0));
  }
  const choose = (n, k) => { const r = []; const go = (s, a) => { if (a.length === k) return r.push(a); for (let i = s; i < n; i++) go(i + 1, a.concat(i)); }; go(0, []); return r; };
  function softmax(cands, w) { const s = cands.map(c => c.f.reduce((t, v, i) => t + v * (w[i] || 0), 0)); const mx = Math.max(...s); const e = s.map(v => Math.exp(v - mx)); const Z = e.reduce((a, b) => a + b, 0); return cands.map((c, i) => ({ ix: c.ix, p: e[i] / Z })).sort((a, b) => b.p - a.p); }
  const PRED = {"lead":[0.207,0.106,0.35,-0.228,0.522,0.03,0.369,-0.139,-0.091,0,0.354,0.678,-0.043,-0.48,0.026,0.18,-0.085,-0.026,-0.274,0.124,-0.236,-0.22,0.105,-0.22,-0.149,0.279,-0.012,0.155,-0.357,0.228,0.017,0.948,0.263,-0.39,-0.023,0.291,0.196,0.351,0],"four":[0.214,0.319,-0.015,0.314,0.101,0.051,-0.166,0.129,-0.217,-0.019,0.108,0.063,0.022,-0.358,0.163,0.359,-0.173,0.118,0.019,-0.048,0.001,-0.113,0.156,-0.523,-0.49,0.368,-0.067,0.461,-0.334,-0.759,0.976,0.32,0.233,0.091,0.17]};   // fitted
  // oppP: opponent profiles (with flags, item, baseAb, usage); M: matchup(mine, theirs) matrix
  function predict(oppP, M) {
    if (oppP.length < 2) return null;
    const I = predFeats(oppP, M), n = I.length;
    const leads = softmax(choose(n, 2).map(ix => ({ ix, f: pairFeats(I[ix[0]], I[ix[1]]) })), PRED.lead);
    const fours = n > 4 ? softmax(choose(n, 4).map(ix => ({ ix, f: quadFeats(ix.map(i => I[i])) })), PRED.four) : [{ ix: I.map((_, i) => i), p: 1 }];
    const bring = I.map((_, i) => fours.reduce((s, q) => s + (q.ix.includes(i) ? q.p : 0), 0));
    const lead = I.map((_, i) => leads.reduce((s, q) => s + (q.ix.includes(i) ? q.p : 0), 0));
    return { leads, fours, bring, lead };
  }

  const OHKO = 2.2;   // a matchup hit this strong usually takes the target out, or close
  function analyse(D, my, opp, opts) {
    opts = opts || {};
    ensureStab(D);
    const flags = opp.map(o => o.flags);
    const any = f => flags.some(s => s.has(f));
    const ctx0 = { psychic: any('psychicsurge'), grassy: any('grassysurge'), weather: null, trickroom: false };
    const oppWeather = any('drizzle') ? 'rain' : any('sandstream') ? 'sand' : any('snowwarning') ? 'snow' : any('drought') ? 'sun' : null;
    const myP = my.map(s => profile(D, s.id, { item: s.it, ab: s.ab, moves: s.mv, spe: s.spe, sp: s.sp, nat: s.nat }));
    const oppP = opp.map(o => { const mg = o.mega ? D.megas.find(m => m.id === o.mega) : null; const mon = D.mons.find(m => m.id === o.id); const abl = [...o.flags].find(x => (mg ? mg.ab : mon.ab).includes(x)); const p = profile(D, o.id, { item: mg ? mg.item : '', ab: abl, moves: o.moves || oppMoves(D, o.id, !!o.mega) }); p.flags = o.flags; const set = D.sets[o.id];
      p.item = mg ? mg.item : (o.item ?? (set && set.it ? set.it[0] : '')); p.baseAb = o.baseAb || (mg ? (set && set.ab ? set.ab[0] : mon.ab[0]) : p.ab); p.usage = (set && set.u) || 0; return p; });
    // matrix (no weather, no TR) + TR variant
    const M = myP.map(m => oppP.map(o => matchup(m, o, ctx0)));
    const MT = myP.map(m => oppP.map(o => matchup(m, o, Object.assign({}, ctx0, { trickroom: true }))));
    // who they are likely to bring weighs more; the six weights still add up like before
    const pred = opts.noPred ? null : predict(oppP, M);
    let w = opp.map((o, j) => (o.w ?? 1) * (pred ? 0.4 + 0.9 * pred.bring[j] : 1));
    if (pred) { const k = opp.reduce((s, o) => s + (o.w ?? 1), 0) / w.reduce((a, b) => a + b, 0); w = w.map(v => v * k); }
    const trSetters = oppP.filter(o => o.flags.has('trickroom')).length;
    const twSetters = oppP.filter(o => o.flags.has('tailwind')).length;
    const intim = oppP.filter(o => o.flags.has('intimidate')).length;
    const redirect = oppP.filter(o => o.flags.has('followme') || o.flags.has('ragepowder')).length;
    const wideguard = oppP.filter(o => o.flags.has('wideguard')).length;
    const commander = opp.some(o => o.id === 'dondozo') && opp.some(o => o.id.startsWith('tatsugiri'));
    const plans = [];
    for (const S of combos4(myP.length)) {
      const set = S.map(i => myP[i]);
      let score = 0; const why = [];
      const cell = (i, j) => trSetters && opts.trMix !== false ? (M[i][j].v * 0.65 + MT[i][j].v * 0.35) : M[i][j].v;
      const answers = oppP.map((o, j) => Math.max(...S.map(i => cell(i, j))));
      answers.forEach((a, j) => { score += w[j] * Math.max(-1.5, Math.min(2, a)); });
      const holes = oppP.filter((o, j) => answers[j] < 0.15);
      if (holes.length) { score -= 0.7 * holes.reduce((s, o) => s + w[oppP.indexOf(o)], 0); why.push(['-', 'Sin respuesta clara a ' + yList(holes.map(o => o.mon.es))]); }
      oppP.forEach((o, j) => { const weak = S.filter(i => M[i][j].v <= -0.55).length; if (weak >= 3) { score -= 0.6 * w[j]; why.push(['-', o.mon.es + ' amenaza a ' + weak + ' de tus 4']); } });
      const megas = set.filter(p => p.mega);
      if (megas.length > 1) { score -= 0.55; why.push(['-', 'Llevas ' + megas.length + ' megapiedras: solo una puede megaevolucionar']); }
      if (trSetters) {
        const ans = set.filter(p => has(p, TR_ANSWER));
        if (ans.length) { score += 0.45; why.push(['+', 'Respuesta a Espacio Raro: ' + yList(ans.map(p => p.mon.es))]); }
        else { score -= 0.6; why.push(['-', 'Nada para frenar Espacio Raro (Mofa, Sorpresa, Sellar o Espacio Raro propio)']); }
      }
      if (twSetters) { const sc = set.filter(p => has(p, SPEED_CTRL) || has(p, PRIO_MOVES)); if (sc.length) score += 0.2; else { score -= 0.3; why.push(['-', 'Sin control de velocidad ni prioridad contra su Viento Afín']); } }
      if (ctx0.psychic) { const pr = set.filter(p => has(p, ['fakeout','suckerpunch','grassyglide','aquajet','extremespeed','bulletpunch','iceshard','shadowsneak','machpunch'])); if (pr.length) { score -= 0.25 * pr.length; why.push(['-', 'Campo Psíquico: ' + yList(pr.map(p => p.mon.es)) + (pr.length > 1 ? ' pierden' : ' pierde') + ' su prioridad (Sorpresa, Golpe Bajo, Acua Jet…)']); } }
      if (intim) { set.forEach(p => { if (['defiant','competitive'].includes(p.ab)) { score += 0.15 * intim; why.push(['+', p.mon.es + ' castiga su Intimidación (' + (D.abils[p.ab] || p.ab) + ')']); } }); }
      if (wideguard) { const sp = set.filter(p => p.moves.some(m => SPREAD.includes(m.tg) && m.c !== 'S')).length; if (sp >= 2) { score -= 0.2; why.push(['-', 'Vasta Guardia en su lado: ' + sp + ' de tus 4 dependen de ataques en área']); } }
      if (oppWeather && set.some(p => p.mega && p.mega.id === 'charizardmegay')) { score -= 0.15; why.push(['-', 'Guerra de clima (' + { rain:'lluvia', sand:'arena', snow:'nieve', sun:'sol' }[oppWeather] + '): megaevoluciona Charizard cuando su setter no pueda volver a cambiar el clima']); }
      if (commander) { const big = set.some((p, k) => { const j = opp.findIndex(o => o.id === 'dondozo'); return M[S[k]][j].mine.v >= 1.2; }); if (!big) { score -= 0.35; why.push(['-', 'Comandar: nadie de tus 4 pega fuerte a Dondozo']); } }
      // leads
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        const L = [S[a], S[b]], back = S.filter(i => !L.includes(i));
        const LP = L.map(i => myP[i]);
        let ls = 0; const lw = [];
        oppP.forEach((o, j) => { ls += w[j] * Math.max(cell(L[0], j), cell(L[1], j)) / oppP.length; });
        if (pred) {   // half of the lead score: how this pair does against the pairs they are likely to open with
          let vs = 0; const danger = new Map();
          for (const q of pred.leads) {
            let v = q.ix.reduce((s, j) => s + Math.max(cell(L[0], j), cell(L[1], j)), 0) / 2;
            for (const i of L) { const j = q.ix.find(j => M[i][j].theirs.v >= OHKO && oppP[j].spe.max > myP[i].spe.max); if (j !== undefined) { v -= 0.35; danger.set(i + ',' + j, (danger.get(i + ',' + j) || 0) + q.p); } }
            vs += q.p * v;
          }
          ls = 0.5 * ls + 0.5 * vs;
          const worstD = [...danger].sort((a, b) => b[1] - a[1])[0];
          if (worstD && worstD[1] >= 0.2) { const [i, j] = worstD[0].split(',').map(Number); lw.push(['-', 'Si abre con ' + oppP[j].mon.es + ', es más rápido y amenaza fuerte a ' + myP[i].mon.es]); }
        }
        const fo = LP.filter(p => has(p, ['fakeout']));
        if (fo.length && !ctx0.psychic) { ls += 0.25; lw.push(['+', 'Sorpresa de salida (' + yList(fo.map(p => p.mon.es)) + ')']); }
        const sc = LP.filter(p => has(p, SPEED_CTRL));
        if (sc.length) { ls += 0.25; lw.push(['+', 'Control de velocidad desde el turno 1 (' + yList(sc.map(p => p.mon.es)) + ')']); }
        const eq = LP.find(p => p.moves.some(m => m.id === 'earthquake'));
        if (eq) { const mate = LP.find(p => p !== eq); if (mate && !mate.grounded) { ls += 0.2; lw.push(['+', 'Terremoto sin dañar al compañero']); } else if (mate) { ls -= 0.25; lw.push(['-', 'Terremoto golpea a tu compañero de lead']); } }
        if (ctx0.psychic) { const pr = LP.filter(p => has(p, ['fakeout','suckerpunch'])); if (pr.length) { ls -= 0.3 * pr.length; lw.push(['-', 'Tu lead depende de prioridad y su Campo Psíquico la anula']); } }
        if (trSetters && LP.some(p => has(p, ['fakeout','taunt','imprison']))) { ls += 0.2; lw.push(['+', 'Lead preparada para cortar Espacio Raro']); }
        if (LP.every(p => p.mega)) { ls -= 0.2; }
        const backAns = oppP.map((o, j) => Math.max(...back.map(i => cell(i, j))));
        const rescue = backAns.filter(x => x >= 0.55).length;
        ls += 0.05 * rescue;
        plans.push({ S, L, back, score: score + ls * 1.6, base: score, lead: ls, why: why.concat(lw), answers });
      }
    }
    plans.sort((x, y) => y.score - x.score);
    const top = []; const seen = {};
    for (const p of plans) { const k = p.S.join(); seen[k] = (seen[k] || 0) + 1; if (seen[k] > 1) continue; if (top.some(t => t.L.join() === p.L.join() && t.S.join() === p.S.join())) continue; top.push(p); if (top.length === 3) break; }
    const best = plans[0].score, worst = plans[plans.length - 1].score;
    const tier = p => { const n = oppP.reduce((s, o, j) => s + w[j], 0); const r = p.score / Math.max(1, n); return r >= 1.9 ? 'Alta' : r >= 1.3 ? 'Media' : 'Baja'; };
    top.forEach(p => { p.tier = tier(p); p.rel = (p.score - worst) / Math.max(0.01, best - worst); });
    return { pred, myP, oppP, M, MT, top, plans, ctx: ctx0, oppWeather, trSetters, twSetters, intim, redirect, wideguard, commander };
  }

  const KEY_AB = ['intimidate','prankster','psychicsurge','grassysurge','electricsurge','mistysurge','drought','drizzle','sandstream','snowwarning',
    'soundproof','armortail','dazzling','queenlymajesty','defiant','competitive','innerfocus','commander','shadowtag','unaware','goodasgold','friendguard','lightningrod','stormdrain','flashfire','levitate'];
  const USERS = {
    trickroom:['farigiraf','indeedeef','indeedee','hatterene','oranguru','cofagrigus','reuniclus','mimikyu','sinistcha','slowbro','slowking','slowkinggalar','armarouge','musharna','gourgeist','gourgeistsuper','mrmime','golurk','runerigus'],
    followme:['indeedeef','clefable','maushold','pikachu'], ragepowder:['volcarona','vivillon','tsareena'],
    fakeout:['incineroar','rillaboom','sneasler','raichu','raichualola','kangaskhan','lopunny','persian','persianalola','meowscarada','weavile','scrafty','mrrime','mrmime','toxicroak','medicham','infernape','pawmot','hawlucha','ambipom'],
    tailwind:['whimsicott','talonflame','pelipper','corviknight','noivern','salamence','staraptor','aerodactyl','pidgeot','emolga','tsareena','squawkabilly','toucannon','flamigo','hydreigon'],
    wideguard:['pelipper','farigiraf','bastiodon','aggron','araquanid','avalugg'], perishsong:['primarina','politoed','gengar'],
    spore:[], sleeppowder:['vivillon','venusaur','vileplume','jumpluff'], yawn:['slowbro','slowking','dondozo','farigiraf'],
    icywind:['tatsugiri','tatsugiridroopy','tatsugiristretchy','froslass','abomasnow','glalie','ninetalesalola','vanilluxe'],
    electroweb:['regieleki','pawmot','eelektross','galvantula'], imprison:['farigiraf','cofagrigus','reuniclus']
  };
  function oppDefaults(D, id, megaId) {
    const mon = D.mons.find(m => m.id === id); const s = D.sets[id];
    const src = s && megaId && s.alt && s.alt.mega === megaId ? s.alt : (s && s.mega && s.alt && !megaId ? s.alt : s);
    const f = new Set(), probable = new Set();
    const mega = megaId ? D.megas.find(m => m.id === megaId) : null;
    if (src) {
      src.mv.forEach(([m, p]) => { if (mon.lm.includes(m) || m === 'protect') { (p >= 25 ? f : probable).add(m); } });
      f.add(mega ? mega.ab[0] : src.ab[0]);
    } else {
      for (const [mv, users] of Object.entries(USERS)) if (users.includes(id) && mon.lm.includes(mv)) f.add(mv);
      mon.lm.forEach(m => { if (!f.has(m)) probable.add(m); });
      const ab = (mega ? mega.ab : mon.ab).find(a => KEY_AB.slice(0, 13).includes(a)) || (mega ? mega.ab[0] : mon.ab[0]);
      f.add(ab);
    }
    return { flags: f, probable, known: !!src };
  }

  const api = { stats, NATP, KEY_AB, USERS, oppDefaults, T, eff, stat, spdRange, profile, analyse, symbol, matchup, bestHit, oppMoves, ensureStab, predict, predFeats, pairFeats, quadFeats, PRIO_MOVES, SPEED_CTRL, TR_ANSWER };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
