// Coach VGC: links that carry a team or a team preview in the part after #. Nothing is uploaded anywhere.
const SHARE_BASE = typeof window.claude !== 'undefined' ? 'https://jhidalgo17.github.io/coach-vgc/app.html' : location.origin + location.pathname;
function shareLink(withOpp) {
  if (!S.team.length && !(withOpp && S.opp.length)) return toast('No hay nada que compartir todavía');
  const o = { t: S.team.map(t => ({ id: t.id, it: t.it, ab: t.ab, nat: t.nat, sp: t.sp, mv: t.mv })) };
  if (withOpp) o.o = S.opp.map(x => x.id);
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  copy(SHARE_BASE + '#s=' + b64);
}
// what a link brings, checked like any file from someone else (null if it isn't ours or has nothing usable)
function readShare(hash) {
  const m = /^#s=([\w-]{1,8000})$/.exec(hash); if (!m) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    const team = bkList(o.t, 6).map(cleanMember).filter(Boolean), opp = bkIds(o.o);
    return team.length || opp.length ? { team, opp } : null;
  } catch (e) { return null; }
}
function openShare() {
  if (!location.hash.startsWith('#s=')) return;
  const got = readShare(location.hash); history.replaceState(null, '', location.pathname + location.search);
  if (!got) return toast('Ese enlace no se puede leer');
  const { team, opp } = got, row = ids => `<div class="chips">${ids.map(id => spr(id, 40)).join('')}</div>`;
  const dlg = $('#dlg');
  dlg.innerHTML = `<form method="dialog" style="display:grid;gap:10px"><h3 style="margin:0">Te han enviado un enlace</h3>
    ${team.length ? `<p class="small mut" style="margin:0">Equipo</p>${row(team.map(t => t.id))}` : ''}${opp.length ? `<p class="small mut" style="margin:0">Rival</p>${row(opp)}` : ''}
    ${team.length && S.team.length ? '<p class="small" style="margin:0">Si lo usas como tu equipo, sustituye al que tienes ahora.</p>' : ''}
    <div class="res">${team.length && opp.length ? '<button class="pri" value="both">Abrir la vista previa completa</button>' : ''}${opp.length ? '<button value="opp">Cargar solo el rival</button>' : ''}${team.length ? '<button value="team">Usar como mi equipo</button>' : ''}${team.length && !opp.length ? '<button value="asopp">Ponerlo como rival</button>' : ''}<button value="no">Cerrar</button></div></form>`;
  dlg.returnValue = '';
  dlg.addEventListener('close', () => {
    const v = dlg.returnValue; if (!['both', 'opp', 'team', 'asopp'].includes(v)) return;
    if (v === 'both' || v === 'team') { S.team = team; S.code = ''; renderMyCode(); }
    const rivals = v === 'asopp' ? team.map(t => t.id) : v === 'team' ? [] : opp;
    if (rivals.length) { S.opp = []; S.megaUsed = null; S.cur = curNew(); rivals.forEach(addOpp); }
    S.chosen = null; S.cell = null; S.calc = null; S.view = v === 'team' ? 'team' : 'preview';
    renderHeader(); renderTeam(); renderPreview(); save();
  }, { once: true });
  dlg.showModal();
}
