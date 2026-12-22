// Replay analysis on a real Bo3 (excerpts): side-effect status counted as luck, a KO from a traced Rough Skin,
// and a spread move that knocked out both of yours on turn 1, with what to do about it.
const R = require('../docs/replay.js'), fs = require('fs'), path = require('path');
const A = i => R.analyse(R.parse(fs.readFileSync(path.join(__dirname, 'fixtures', `bo3_psy_g${i}.log`), 'utf8')), 'p2');
const bad = [], chk = (c, m) => { if (!c) { bad.push(m); console.log('FAIL', m); } };
const g1 = A(1), g2 = A(2), g3 = A(3), t = a => a.flags.map(f => f.text).join(' | ');
chk(g1.luck.mine === 1 && /Basculegion quedó dormido por el efecto secundario de Dire Claw/.test(t(g1)), 'G1 sleep from Dire Claw is luck: ' + t(g1));
chk(/Garchomp cayó por Piel Tosca de Meowstic .*Calco/.test(t(g1)), 'G1 traced Rough Skin KO: ' + t(g1));
chk(/Dragon Energy de Regidrago tumbó a tus dos Pokémon a la vez en el primer turno\. .*tipo Hada/.test(t(g2)) && g2.cause === 'vista previa', 'G2 Dragon Energy double KO: ' + t(g2));
chk(!/dormido|Piel Tosca|tumbó/.test(t(g3)), 'G3 no false flags: ' + t(g3));
const tl = R.timeline(R.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'bo3_psy_g2.log'), 'utf8')), g2);
chk(tl.length === g2.turns && tl[0].key && tl[0].mine === 2 && tl[0].why.filter(w => w.k === 'ko' && w.mine).length === 2, 'timeline: turn 1 marks the double KO: ' + JSON.stringify(tl[0]));
console.log('ISSUES', bad.length); process.exit(bad.length ? 1 : 0);
