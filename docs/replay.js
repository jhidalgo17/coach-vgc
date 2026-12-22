// Showdown replay log parser + rule-based mistake finder (Spanish output).
(function (root) {
  const PROT = ['Protect', 'Detect', 'Spiky Shield', "King's Shield", 'Baneful Bunker', 'Silk Trap', 'Burning Bulwark', 'Obstruct', 'Wide Guard', 'Quick Guard'];
  const STATUS_MV = ['Thunder Wave', 'Will-O-Wisp', 'Spore', 'Sleep Powder', 'Stun Spore', 'Poison Powder', 'Toxic', 'Glare', 'Hypnosis', 'Sing', 'Lovely Kiss', 'Dark Void', 'Yawn', 'Nuzzle', 'Toxic Thread', 'Grass Whistle'];
  const ST_ES = { slp: 'dormido', par: 'paralizado', brn: 'quemado', frz: 'congelado', psn: 'envenenado', tox: 'gravemente envenenado' };
  const CONTACT_ES = { 'Rough Skin': 'Piel Tosca', 'Iron Barbs': 'Punta Acero', 'Rocky Helmet': 'Casco Dentado' };
  const SPREAD_TIP = { 'Dragon Energy': 'Dracoenergía pega más con los PS llenos: Protección el primer turno o abre con un tipo Hada, que es inmune.', 'Water Spout': 'Salpicar pega más con los PS llenos: Protección o golpéalo antes.', 'Eruption': 'Estallido pega más con los PS llenos: Protección o golpéalo antes.', 'Earthquake': 'Abre con un volador o con Levitación, o protégete.', 'Expanding Force': 'Con Campo Psíquico pega a los dos: un tipo Siniestro es inmune; si no, Protección con uno.' };
  const side = s => (s || '').slice(0, 2), slot = s => (s || '').slice(0, 3);
  const nick = s => (s || '').split(': ').slice(1).join(': ');
  function parse(text) {
    const L = String(text).replace(/\r/g, '').split('\n');
    const R = { players: {}, ratings: {}, team: { p1: [], p2: [] }, sheet: { p1: [], p2: [] }, brought: { p1: [], p2: [] }, leads: { p1: [], p2: [] },
      turns: [{ n: 0, ev: [] }], winner: '', megas: [], faints: [], format: '', nickMap: {} };
    let cur = R.turns[0], started = false;
    const spOf = id => R.nickMap[id] || nick(id);
    for (const raw of L) {
      if (raw[0] !== '|') continue;
      const p = raw.split('|').slice(1);
      const t = p[0];
      if (t === 'player' && p[2]) { R.players[p[1]] = p[2]; if (p[4]) R.ratings[p[1]] = +p[4]; }
      else if (t === 'tier') R.format = p[1];
      else if (t === 'poke') R.team[p[1]].push(p[2].split(',')[0]);
      else if (t === 'showteam') R.sheet[p[1]] = p.slice(2).join('|').split(']').map(x => x.split('|')).filter(x => x[0] || x[1]).map(x => ({ species: x[1] || x[0], item: x[2], ability: x[3], moves: (x[4] || '').split(',') }));
      else if (t === 'start') started = true;
      else if (t === 'turn') { cur = { n: +p[1], ev: [] }; R.turns.push(cur); }
      else if (t === 'win') R.winner = p[1];
      else if (started) {
        if (t === 'switch' || t === 'drag') {
          const sp = p[2].split(',')[0].replace(/-Mega.*$/, ''); R.nickMap[slot(p[1]) + ': ' + nick(p[1])] = sp; R.nickMap[p[1]] = sp;
          const s = side(p[1]); if (!R.brought[s].includes(sp)) R.brought[s].push(sp);
          if (cur.n === 0 && R.leads[s].length < 2) R.leads[s].push(sp);
          cur.ev.push({ t: 'switch', who: p[1], sp, hp: p[3] });
        } else if (t === 'move') cur.ev.push({ t: 'move', who: p[1], sp: spOf(p[1]), move: p[2], target: p[3] || '', tsp: p[3] ? spOf(p[3]) : '', spread: (p.find(x => x && x.startsWith('[spread]')) || '').replace('[spread] ', ''), still: p.includes('[still]'), miss: p.includes('[miss]') });
        else if (t === 'detailschange' && /-Mega/.test(p[2])) { R.megas.push({ who: p[1], sp: spOf(p[1]), turn: cur.n }); cur.ev.push({ t: 'mega', who: p[1], sp: spOf(p[1]) }); }
        else if (t === 'faint') { R.faints.push({ who: p[1], sp: spOf(p[1]), turn: cur.n }); cur.ev.push({ t: 'faint', who: p[1], sp: spOf(p[1]) }); }
        else if (['-damage', '-fail', '-immune', '-activate', '-miss', '-crit', '-supereffective', '-resisted', 'cant', '-block', '-boost', '-unboost', '-sidestart', '-fieldstart', '-weather', '-singleturn', '-status', '-ability'].includes(t))
          cur.ev.push({ t, who: p[1], sp: p[1] && p[1][0] === 'p' ? spOf(p[1]) : '', a: p[2] || '', b: p[3] || '', raw });
      }
    }
    return R;
  }

  function analyse(R, me, esName) {
    const opp = me === 'p1' ? 'p2' : 'p1';
    const N = esName || (x => x);
    const F = []; const add = (turn, kind, sev, text) => F.push({ turn, kind, sev, text });
    let luckMine = 0, luckTheirs = 0, myMoves = 0, wasted = 0;
    const protectTurns = {};
    for (const T of R.turns) {
      const ev = T.ev;
      const protectedNow = new Set(ev.filter(e => e.t === '-singleturn' && PROT.some(x => e.a.includes(x))).map(e => slot(e.who)));
      const targetsThisTurn = {};
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (e.t !== 'move') continue;
        const mine = side(e.who) === me;
        // what followed this move until the next move
        let j = i + 1; const after = []; while (j < ev.length && ev[j].t !== 'move' && ev[j].t !== 'switch') { after.push(ev[j]); j++; }
        if (mine) {
          myMoves++;
          if (PROT.includes(e.move)) {
            const k = slot(e.who); if (protectTurns[k] === T.n - 1 && after.some(x => x.t === '-fail')) add(T.n, 'protect2', 2, `${N(e.sp)} usó ${N(e.move)} dos turnos seguidos y falló.`);
            protectTurns[k] = T.n; continue;
          }
          if (e.target && side(e.target) === opp) { const k = slot(e.target); targetsThisTurn[k] = (targetsThisTurn[k] || []).concat(e); }
          const blockedBy = after.find(x => x.t === '-activate' && /move: (Protect|Detect|Spiky Shield|King's Shield|Baneful Bunker|Silk Trap|Burning Bulwark|Obstruct|Wide Guard|Quick Guard)/.test(x.a) && side(x.who) === opp);
          if (blockedBy) { wasted++; add(T.n, 'into_protect', 1, `${N(e.sp)} usó ${N(e.move)} contra ${N(blockedBy.sp)}, que se protegió.`); }
          const fail = after.find(x => x.t === '-fail' && side(x.who) === me) || (e.still && after.find(x => x.t === '-fail'));
          if (fail && e.move === 'Sucker Punch') { wasted++; add(T.n, 'sucker', 2, `Golpe Bajo de ${N(e.sp)} falló: el objetivo no atacó (cambió, se protegió o usó estado).`); }
          else if (fail && e.move === 'Fake Out') { wasted++; add(T.n, 'fakeout', 2, `Sorpresa de ${N(e.sp)} falló: solo funciona el primer turno en campo.`); }
          else if (fail && !PROT.includes(e.move)) { wasted++; add(T.n, 'fail', 1, `${N(e.move)} de ${N(e.sp)} falló${/Aurora Veil|Reflect|Light Screen|Tailwind|Trick Room/.test(e.move) ? ' (ya estaba activo o no se cumplían sus condiciones)' : ''}.`); }
          const imm = after.filter(x => x.t === '-immune' && side(x.who) === opp);
          imm.forEach(x => { wasted++; add(T.n, 'immune', 2, `${N(e.move)} de ${N(e.sp)} no afectó a ${N(x.sp)} (inmune${/ability/.test(x.raw) ? ' por habilidad' : ''}).`); });
          const terr = after.find(x => x.t === '-activate' && /Psychic Terrain/.test(x.a));
          if (terr) { wasted++; add(T.n, 'psyterrain', 3, `Campo Psíquico bloqueó la prioridad de ${N(e.sp)} (${N(e.move)}).`); }
          const blk = after.find(x => x.t === '-block' || (x.t === 'cant' && /Dazzling|Queenly|Armor Tail/.test(x.raw)));
          if (blk) { wasted++; add(T.n, 'prioblock', 3, `La prioridad de ${N(e.sp)} quedó bloqueada (${blk.raw.split('|').slice(2).join(' ')}).`); }
          if (e.spread) {
            const ally = after.filter(x => x.t === '-damage' && side(x.who) === me && !/\[from\]/.test(x.raw));
            ally.forEach(x => add(T.n, 'ally', 1, `${N(e.move)} de ${N(e.sp)} dañó a tu compañero ${N(x.sp)}.`));
          }
          if (after.some(x => x.t === '-miss' && side(x.who) === me) || e.miss) { luckMine++; add(T.n, 'miss', 0, `${N(e.move)} de ${N(e.sp)} falló por precisión.`); }
          if (after.some(x => x.t === '-crit' && side(x.who) === opp)) luckTheirs++;
        } else {
          if (after.some(x => x.t === '-crit' && side(x.who) === me)) { luckMine++; add(T.n, 'crit', 0, `Crítico rival: ${N(e.move)} de ${N(e.sp)}.`); }
          if (after.some(x => x.t === '-miss' && side(x.who) === opp) || (e.miss && side(e.target) === me)) luckTheirs++;
        }
      }
      // luck: a status from a damaging move's side effect (Garra Nociva, Escaldar…), not from a status move
      ev.forEach((e, i) => { if (e.t !== 'move' || side(e.who) !== opp || STATUS_MV.includes(e.move)) return;
        let j = i + 1; while (j < ev.length && ev[j].t !== 'move' && ev[j].t !== 'switch') { const x = ev[j]; j++;
          if (x.t === '-status' && side(x.who) === me && !/\[from\]/.test(x.raw) && ST_ES[x.a]) { luckMine++; add(T.n, 'status', 0, `${N(x.sp)} quedó ${ST_ES[x.a]} por el efecto secundario de ${N(e.move)} de ${N(e.sp)}.`); } } });
      // fainted to Rough Skin / Iron Barbs / Rocky Helmet after a contact move
      ev.forEach(x => { if (x.t !== '-damage' || side(x.who) !== me || !/^0 fnt/.test(x.a)) return;
        const m = x.raw.match(/\[from\] (?:ability|item): (Rough Skin|Iron Barbs|Rocky Helmet)/); if (!m) return;
        const of = (x.raw.match(/\[of\] (p\d[ab]): /) || [])[1], ofSp = of ? (ev.find(y => y.who && slot(y.who) === of && y.sp) || {}).sp || '' : '';
        const traced = of && R.turns.some(TT => TT.n <= T.n && TT.ev.some(y => y.t === '-ability' && slot(y.who) === of && /Trace/.test(y.raw) && y.a === m[1]));
        add(T.n, 'contact', 1, `${N(x.sp)} cayó por ${CONTACT_ES[m[1]]}${ofSp ? ' de ' + N(ofSp) : ''} al golpear con contacto${traced ? ' (la había copiado con Calco al megaevolucionar)' : ''}: usa un ataque sin contacto o golpea a otro.`); });
      // one spread move knocked out both of yours at once
      ev.forEach((e, i) => { if (e.t !== 'move' || side(e.who) !== opp || !e.spread) return;
        let j = i + 1; const ko = []; while (j < ev.length && ev[j].t !== 'move' && ev[j].t !== 'switch') { const x = ev[j]; if (x.t === 'faint' && side(x.who) === me) ko.push(x.sp); j++; }
        if (ko.length >= 2) add(T.n, 'spread2', 2, `${N(e.move)} de ${N(e.sp)} tumbó a tus dos Pokémon a la vez${T.n === 1 ? ' en el primer turno' : ''}. ${SPREAD_TIP[e.move] || 'Contra eso: Protección con uno de los dos o abrir con quien lo resista.'}`); });
      Object.entries(targetsThisTurn).forEach(([k, arr]) => { if (arr.length >= 2 && protectedNow.has(k)) add(T.n, 'double_protect', 3, `Doble ataque a ${N(arr[0].tsp)} mientras se protegía: turno perdido entero.`); });
      // switch-in punished
      ev.forEach((e, i) => { if (e.t === 'switch' && side(e.who) === me && T.n > 0 && i < ev.length && ev.slice(i + 1).some(x => x.t === '-supereffective' && slot(x.who) === slot(e.who))) add(T.n, 'switchse', 1, `Entrada de ${N(e.sp)} recibió un golpe supereficaz ese mismo turno.`); });
    }
    const myMega = R.megas.find(m => side(m.who) === me);
    const won = R.winner && R.winner === R.players[me];
    const errs = F.filter(f => f.sev >= 1).length;
    let cause = '';
    if (!won) cause = luckMine >= 2 && errs <= 1 ? 'suerte' : errs >= 3 ? 'juego' : 'vista previa';
    const kos = { mine: R.faints.filter(f => side(f.who) === opp).length, theirs: R.faints.filter(f => side(f.who) === me).length };
    const first = R.faints[0];
    return { me, opp, won, players: R.players, myTeam: R.team[me], oppTeam: R.team[opp], myBrought: R.brought[me], oppBrought: R.brought[opp], myLead: R.leads[me], oppLead: R.leads[opp],
      turns: R.turns.length - 1, flags: F.sort((a, b) => a.turn - b.turn), luck: { mine: luckMine, theirs: luckTheirs }, kos, myMega: myMega ? myMega.turn : null,
      firstKO: first ? { turn: first.turn, mine: side(first.who) === opp, sp: first.sp } : null, cause, wasted, myMoves };
  }
  // One entry per turn for the timeline: what happened, how many were left (four each) and why the turn matters
  const KEY_MV = ['Tailwind', 'Trick Room', 'Aurora Veil', 'Sunny Day', 'Rain Dance', 'Sandstorm', 'Snowscape'];
  function timeline(R, A) {
    let mine = 4, theirs = 4;
    return R.turns.filter(T => T.n).map(T => {
      const ev = T.ev.filter(e => e.t === 'move' || e.t === 'switch' || e.t === 'faint' || e.t === 'mega')
        .map(e => ({ t: e.t, mine: side(e.who) === A.me, sp: e.sp, move: e.move || '', tsp: e.tsp && side(e.target) !== side(e.who) ? e.tsp : '' }));
      const why = [];
      ev.forEach(e => { if (e.t === 'faint') { why.push({ k: 'ko', mine: e.mine, sp: e.sp }); if (e.mine) mine--; else theirs--; }
        else if (e.t === 'mega') why.push({ k: 'mega', mine: e.mine, sp: e.sp });
        else if (e.t === 'move' && KEY_MV.includes(e.move)) why.push({ k: 'field', mine: e.mine, move: e.move }); });
      const errors = A.flags.filter(f => f.turn === T.n && f.sev >= 2).length;
      return { turn: T.n, mine: Math.max(0, mine), theirs: Math.max(0, theirs), ev, why, errors, key: why.length > 0 || errors > 0 };
    });
  }
  // Compact text summary for Claude
  function summary(R, A, N) {
    N = N || (x => x);
    const lines = [`Formato: ${R.format || 'Showdown'} · ${A.won ? 'VICTORIA' : 'DERROTA'} · ${A.turns} turnos`, `Yo (${A.players[A.me]}): trajo ${A.myBrought.map(N).join(', ')}; lead ${A.myLead.map(N).join(' + ')}`,
      `Rival (${A.players[A.opp]}): seis ${A.oppTeam.map(N).join(', ')}; trajo ${A.oppBrought.map(N).join(', ')}; lead ${A.oppLead.map(N).join(' + ')}`];
    for (const T of R.turns) { if (!T.n) continue; const ms = T.ev.filter(e => e.t === 'move' || e.t === 'faint' || e.t === 'switch' || e.t === 'mega').map(e => e.t === 'move' ? `${side(e.who) === A.me ? 'YO' : 'RIV'} ${N(e.sp)}: ${N(e.move)}${e.tsp ? ' → ' + N(e.tsp) : ''}` : e.t === 'faint' ? `KO ${N(e.sp)}` : e.t === 'mega' ? `MEGA ${N(e.sp)}` : `entra ${N(e.sp)}`); lines.push(`T${T.n}: ` + ms.join('; ')); }
    return lines.join('\n');
  }
  const api = { parse, analyse, timeline, summary };
  if (typeof module !== 'undefined') module.exports = api; else root.Replay = api;
})(this);
