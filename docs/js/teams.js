// Coach VGC: real teams. Plain scripts sharing one scope; app.html loads them in order.
/* ---------- teams ---------- */
function exportSD(team) { return team.map(t => { const m = mon(t.id); const ev = SK.map((k, i) => t.sp[k] ? `${t.sp[k]} ${SKSD[i]}` : '').filter(Boolean).join(' / ');
  return `${m.en}${t.it ? ' @ ' + (D.itEn[t.it] || t.it) : ''}\nAbility: ${D.abEn[t.ab] || t.ab}\nLevel: 50\n${ev ? 'EVs: ' + ev + '\n' : ''}${t.nat ? t.nat[0].toUpperCase() + t.nat.slice(1) + ' Nature\n' : ''}${t.mv.map(x => '- ' + (D.moves[x] || {}).n).join('\n')}`; }).join('\n\n'); }
// pokepast.es has no CORS API: a form POST to /create in a new tab returns a 303 to the new paste.
// Sandboxed hosts cannot open other sites (window.claude present), so there the text is copied instead.
function toPokepaste(team) {
  if (!team.length) { toast('Primero pega tu equipo'); return; }
  const txt = exportSD(team);
  if (typeof window.claude !== 'undefined') { navigator.clipboard.writeText(txt).then(() => toast('Copiado: pégalo en pokepast.es'), () => toast('No se pudo copiar')); return; }
  const f = document.createElement('form'); f.method = 'post'; f.action = 'https://pokepast.es/create'; f.target = '_blank'; f.rel = 'noopener'; f.hidden = true;
  [['paste', txt], ['title', 'Coach VGC'], ['author', ''], ['notes', '']].forEach(([n, v]) => { const i = document.createElement('textarea'); i.name = n; i.value = v; f.appendChild(i); });
  document.body.appendChild(f); f.submit(); f.remove();
}
function exportCH(team) { return team.map(t => { const m = mon(t.id), st = statsOf(t);
  return `${m.es}${t.it ? ' @ ' + itEs(t.it) : ''}\nHabilidad: ${abEs(t.ab)}\nNaturaleza: ${natEs(t.nat)}\nPuntos: ${SK.map((k, i) => SKES[i] + ' ' + (t.sp[k] || 0)).join(' · ')}\nEstadísticas (Nv. 50): ${SK.map(k => st[k]).join(' / ')}\n${t.mv.map(x => '- ' + mvEs(x)).join('\n')}`; }).join('\n\n'); }
const codeBtn = code => code ? `<button data-code="${esc(code)}">Réplica: ${esc(code)}</button>` : '<button disabled title="Nadie ha publicado el código réplica de este equipo">Réplica: no disponible</button>';
const MES = { ene:1, feb:2, mar:3, abr:4, may:5, jun:6, jul:7, ago:8, sep:9, oct:10, nov:11, dic:12 };
const dateKey = s => { const m = String(s || '').match(/(\d{1,2})[-\/ ](\d{1,2}|[a-z]{3})/i); if (!m) return 0; const mo = isNaN(+m[2]) ? (MES[m[2].toLowerCase()] || 0) : +m[2]; return mo * 100 + +m[1]; };
const winRate = t => { const n = String(t.rec || '').match(/\d+/g) || []; const w = +n[0] || 0, l = +n[1] || 0; return w + l ? w / (w + l) : 0; };
const teamWords = (mons, extra) => mons.map(x => { const m = mon(x.id), g = megaById(x.mega || (megaForItem(x.id, x.it) || {}).id); return [m && m.es, m && m.en, x.id, g && g.es, g && g.en].join(' '); }).join(' ') + ' ' + extra;
const matchQ = (txt, q) => !q.length || q.every(w => norm(txt).includes(w));
const qWords = () => ($('#tq').value || '').split(/[\s,]+/).map(norm).filter(Boolean);
const MESES = { January:'ene', February:'feb', March:'mar', April:'abr', May:'may', June:'jun', July:'jul', August:'ago', September:'sep', October:'oct', November:'nov', December:'dic' };
const esResult = s => I18N.lang === 'en' ? String(s || '') : String(s || '')
  .replace(/\((\w+) (\d+)(?:st|nd|rd|th)\)/g, (m, mo, d) => MESES[mo] ? `(${d} ${MESES[mo]})` : m)
  .replace(/^Season (\S+) (\d+)(?:st|nd|rd|th)/, 'Temporada $1 de la ladder: $2.º')
  .replace(/ (Champion|Finalist|Top \d+|\d+(?:st|nd|rd|th))( \(|$)/, ' · $1$2').replace(/\bChampion\b/g, 'campeón').replace(/\bFinalist\b/g, 'finalista')
  .replace(/\b(\d+)(?:st|nd|rd|th)\b/g, '$1.º');
function renderReplicas() {
  const R = D.replicas || [], q = qWords();
  const list = R.filter(r => matchQ(teamWords(r.mons, r.player + ' ' + r.result), q));
  $('#tsort').disabled = true;
  $('#teamsSrc').textContent = R.length ? `${D.replicasSrc || 'Victory Road'}. ${list.length} de ${R.length} equipos réplica, en el orden de Victory Road (finales de torneos grandes, otros top cuts y ladder). En Champions: «Equipos réplica» → introduce el código; necesitas tener esos Pokémon reclutados. ${D.replicasNote || ''}` : 'Todavía no hay equipos réplica cargados. El robot diario los lee de Victory Road; se actualizan solos.';
  $('#tlist').innerHTML = list.map(r => `<article class="card tc"><div class="lbl"><div><b data-noi18n>${esc(r.player)}</b></div><span class="badge">${esc(r.flag || '')}</span></div>
    <div class="small mut">${esc(esResult(r.result))}</div>
    <div class="six">${r.mons.map(x => `<div>${spr(x.mega || x.id, 48)}<span>${esc(x.mega && megaById(x.mega) ? megaById(x.mega).es : mon(x.id) ? mon(x.id).es : x.id)}</span></div>`).join('')}</div>
    <div class="acts"><button class="pri" data-code="${esc(r.code)}">Copiar código ${esc(r.code)}</button></div>
    <div class="small">${r.paste ? `<a href="${esc(r.paste)}" target="_blank" rel="noopener">Ver paste</a> · ` : ''}<a href="https://victoryroad.pro/champions-replica/" target="_blank" rel="noopener">Fuente: Victory Road</a></div></article>`).join('') || `<div class="empty">${R.length ? 'Ningún equipo réplica coincide con la búsqueda.' : 'Sin equipos réplica todavía.'}</div>`;
}
function renderTeams() {
  if (S.teamFilter === 'rep') return renderReplicas();
  $('#tsort').disabled = false;
  const all = S.teamFilter === 'all'; const fmt = S.fmt === 'bo3' ? 'Bo3' : 'Bo1', q = qWords(), sort = $('#tsort').value;
  const inFmt = t => all || t.fmt === fmt || (fmt === 'Bo1' && t.note);
  const fb = !all && !D.teams.some(inFmt);
  let list = D.teams.filter(t => (fb || inFmt(t)) && matchQ(teamWords(t.mons, t.player + ' ' + t.ev), q));
  const key = { win: t => winRate(t) * 1000 + (t.players || 0) / 1000, pop: t => t.pop || 0, new: t => dateKey(t.date), big: t => (t.players || 0) * 100 - (t.place || 0) }[sort] || (t => 0);
  list = list.slice().sort((a, b) => key(b) - key(a));
  const how = { win: 'por % de victorias del jugador en ese torneo', pop: 'por % de equipos parecidos en el meta (comparten 5 o más Pokémon)', new: 'del más reciente al más antiguo', big: 'por tamaño del torneo y puesto' }[sort];
  $('#teamsSrc').textContent = `De dónde salen: ${D.teamsSrc.replace(/^Limitless: (.*)$/, '$1 (Limitless)')}. ${all ? 'Todos los formatos' : fb ? 'Aún no hay equipos ' + fmt + ' de M-D, así que te enseño todos' : 'Formato ' + fmt}: ${list.length === 1 ? '1 equipo' : list.length + ' equipos'}, ordenados ${how}. Las listas abiertas no publican los puntos: el reparto es una plantilla estándar que puedes ajustar en «Mi equipo».`;
  $('#tlist').innerHTML = list.map(t => { const idx = D.teams.indexOf(t), wr = winRate(t);
    return `<article class="card tc"><div class="lbl"><div><b data-noi18n>${esc(t.player)}</b> <span class="small mut">${t.place ? ordN(t.place) + (I18N.lang === 'en' ? ' of ' : ' de ') + t.players : ''} ${t.rec ? '· ' + esc(t.rec) : ''}</span></div><span class="badge">${esc(t.fmt)}${t.note ? ' · ' + esc(t.note) : ''}</span></div>
      <div class="small mut">${esc(t.ev)} · ${esc(t.date)}${t.also ? ' · también: ' + esc(t.also.join(', ')) : ''}</div>
      <div class="chips"><span class="pill" style="background:var(--okb);color:var(--ok)">${Math.round(wr * 100)} % victorias</span>${t.pop != null ? `<span class="pill" style="background:var(--pan)">${String(t.pop).replace('.', ',')} % del meta lleva un equipo parecido</span>` : ''}</div>
      <div class="six">${t.mons.map(x => `<div>${tspr(x, 48)}<span>${esc(mon(x.id).es)}</span></div>`).join('')}</div>
      <div class="acts"><button data-tsd="${idx}">Copiar Showdown</button>${codeBtn(t.code)}<button data-tst="${idx}">Estadísticas</button><button data-tuse="${idx}" class="pri">Usar como mi equipo</button></div>
      <div id="tst${idx}"></div><a class="small" href="${esc(t.url)}" target="_blank" rel="noopener">Ver fuente (Limitless)</a></article>`; }).join('') || '<div class="empty">Ningún equipo coincide con la búsqueda.</div>';
}
function teamStats(idx) {
  const t = D.teams[idx], el = $('#tst' + idx); if (el.innerHTML) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="scroll"><table class="st"><thead><tr><th>Pokémon</th>${SKES.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${t.mons.map(x => { const st = statsOf(x); return `<tr><td>${esc(mon(x.id).es)}<br><span class="mut">${esc(natEs(x.nat))} · ${esc(itEs(x.it))}</span></td>${SK.map(k => `<td>${st[k]}<br><span class="mut">${x.sp[k] || 0}</span></td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
    <p class="small mut" style="margin:4px 0 0">Arriba la estadística a nivel 50, debajo los puntos. ${t.mons[0].spReal ? 'Reparto real.' : 'Reparto de plantilla (no publicado por el jugador).'}</p>
    <div class="small" style="margin-top:6px">${t.mons.map(x => `<b>${esc(mon(x.id).es)}</b> (${esc(abEs(x.ab))}): ${x.mv.map(mvEs).map(esc).join(', ')}`).join('<br>')}</div>
    <button data-tch="${idx}" style="margin-top:8px;width:100%">Copiar ficha para montarlo a mano en Champions</button>`;
}
