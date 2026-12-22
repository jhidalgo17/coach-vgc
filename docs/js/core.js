// Coach VGC: settings, data helpers, saving, header and tabs. Plain scripts sharing one scope; app.html loads them in order.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
/* ---------- settings (this device only): sprites, motion, theme ---------- */
const SETK = 'coach-settings', REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SET = Object.assign({ sprites: REDUCE ? 'static' : 'gen5ani', motion: !REDUCE, theme: 'auto' }, (() => { try { return JSON.parse(localStorage.getItem(SETK) || '{}'); } catch (e) { return {}; } })());
const applySet = () => { document.documentElement.classList.toggle('nomotion', !SET.motion); document.documentElement.style.colorScheme = SET.theme === 'auto' ? '' : SET.theme; };
applySet();
// animated sprite from Showdown over the static one; it only shows once loaded, so offline or missing files keep the static sprite
const ANI = window.SPRITES_ANI || {};
// pixel style: Smogon only animated gens 1-5, so the rest use their still Black/White-style sprite with a pixel idle in CSS (class idle)
const aniSrc = id => { const n = (ANI[SET.sprites] || {})[id]; if (n) return [`${ANI.base}${SET.sprites}/${n}.gif`, false];
  const g = SET.sprites === 'gen5ani' && (ANI.gen5 || {})[id]; return g ? [`${ANI.base}gen5/${g}.png`, true] : null; };
// every sprite fills its square the same way: gifs come cropped; still sprites (96 px canvas) are scaled to the box of their drawn pixels
const FILL = .92, fitBox = b => { const k = FILL / Math.max(b[2], b[3]); return { k, x: (1 - b[2] * k) / 2 - b[0] * k, y: (1 - b[3] * k) * .75 - b[1] * k }; };
const aniImg = (id, px) => { if (SET.sprites === 'static' || px < 40) return ''; const a = aniSrc(id); if (!a) return '';
  const b = a[1] && (ANI.gen5box || {})[a[0].split('/').pop().slice(0, -4)], f = b && fitBox(b);
  const st = f ? ` style="width:${(96 * f.k * 100).toFixed(2)}%;height:${(96 * f.k * 100).toFixed(2)}%;left:${(f.x * 100).toFixed(2)}%;top:${(f.y * 100).toFixed(2)}%"` : '';
  return `<img src="${a[0]}" class="${a[1] ? 'idle' : ''}${f ? ' fit' : ''}"${st} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.parentNode.classList.add('ani-on')" onerror="this.hidden=true">`; };
// the static atlas (96 px cells), scaled the same way when its box is known
const sprBg = (m, px) => { const c = m.sp % 20, r = Math.floor(m.sp / 20), b = (ANI.sbox || {})[m.id], rows = D.rows || 15;
  if (!b) return [`background-size:${px*20}px ${px*rows}px;background-position:-${c*px}px -${r*px}px`, ''];
  // its own cell, clipped, so the neighbours in the atlas never show
  const f = fitBox(b), u = 96 * f.k * px; return ['', `<i style="width:${u.toFixed(1)}px;height:${u.toFixed(1)}px;left:${(f.x*px).toFixed(1)}px;top:${(f.y*px).toFixed(1)}px;background-size:${(20*u).toFixed(1)}px ${(rows*u).toFixed(1)}px;background-position:-${(c*u).toFixed(1)}px -${(r*u).toFixed(1)}px"></i>`]; };
const RP_URL = /^https?:\/\/replay\.pokemonshowdown\.com\/[\w-]+$/;   // the only links a game in the log may carry
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/♀/g,'f').replace(/♂/g,'m').replace(/[^a-z0-9]/g,'');
const TYC = {Normal:'#6f716f',Fire:'#dc2627',Water:'#2370d2',Grass:'#30811f',Electric:'#936e00',Ice:'#1d7b94',Fighting:'#b55900',Poison:'#9141cb',Ground:'#915121',Flying:'#5078a0',Psychic:'#d2386a',Bug:'#6f7b13',Rock:'#7b7450',Ghost:'#704170',Dragon:'#5060e1',Dark:'#624d4e',Steel:'#487c8f',Fairy:'#ad51ad'};
const TYES = {Normal:'Normal',Fire:'Fuego',Water:'Agua',Grass:'Planta',Electric:'Eléctrico',Ice:'Hielo',Fighting:'Lucha',Poison:'Veneno',Ground:'Tierra',Flying:'Volador',Psychic:'Psíquico',Bug:'Bicho',Rock:'Roca',Ghost:'Fantasma',Dragon:'Dragón',Dark:'Siniestro',Steel:'Acero',Fairy:'Hada'};
const FLAGES = {fakeout:'Sorpresa',followme:'Señuelo',ragepowder:'Polvo Ira',trickroom:'Espacio Raro',tailwind:'Viento Afín',wideguard:'Vasta Guardia',quickguard:'Anticipo',spore:'Espora',sleeppowder:'Somnífero',yawn:'Bostezo',perishsong:'Canto Mortal',icywind:'Viento Hielo',electroweb:'Electrotela',snarl:'Alarido',helpinghand:'Refuerzo',encore:'Otra Vez',taunt:'Mofa',imprison:'Sellar',allyswitch:'Cambio de Banda',haze:'Niebla',partingshot:'Última Palabra',suckerpunch:'Golpe Bajo',protect:'Protección'};
const SK = ['hp','atk','def','spa','spd','spe'], SKES = ['PS','Atq','Def','AtEsp','DefEsp','Vel'], SKSD = ['HP','Atk','Def','SpA','SpD','Spe'];
let D, S, DB = null, UID = null, sampler = null;
const mon = id => D.mons.find(m => m.id === id);
const megaById = id => D && D.megas.find(m => m.id === id);
const megaForItem = (id, it) => D.megas.find(x => x.item === it && (x.base === id || x.base === id.replace(/eternal$/,'') || id.startsWith(x.base)));
const spr = (id, px) => { const m = mon(id) || megaById(id); if (!m || m.sp == null) return ''; const a = aniImg(m.id, px), bg = sprBg(m, px); return `<span class="spr${a && SET.sprites === 'gen5ani' ? ' px' : ''}${bg[1] ? ' cut' : ''}" role="img" aria-label="${esc(m.es)}" style="width:${px}px;height:${px}px;${bg[0]}">${bg[1]}${a}</span>`; };
const tyChip = t => `<span class="pill ty" style="background:${TYC[t]}">${TYES[t]}</span>`;
const abEs = a => D.abils[a] || a, mvEs = m => (D.moves[m] || {}).es || m, itEs = i => D.items[i] || i, natEs = n => D.natures[n] || n;
const findMon = s => { const n = norm(s); return D.mons.find(m => norm(m.es) === n || norm(m.en) === n || m.id === n); };
const findMove = s => { const n = norm(s); if (D.moves[n]) return n; return Object.keys(D.moves).find(k => norm(D.moves[k].es) === n || norm(D.moves[k].n) === n); };
const findItem = s => { const n = norm(s); if (D.items[n]) return n; return Object.keys(D.items).find(k => norm(D.items[k]) === n || norm(D.itEn[k] || '') === n) || n; };
const findNat = s => { const n = norm(s); return Object.keys(D.natures).find(k => k === n || norm(D.natures[k]) === n) || ''; };
const usage = id => { const s = D.sets[id] || {}; return (S && S.fmt === 'bo3' ? s.u3 : S && s.u1) ?? s.u ?? 0; };
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 1800); };
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch (e) { toast('No se pudo copiar'); } };
const formOf = t => megaForItem(t.id, t.it) || mon(t.id);
const tspr = (t, px) => spr((megaForItem(t.id, t.it) || {}).id || t.id, px);
const oMega = o => o.mega && (!S.megaUsed || S.megaUsed === o.id) ? o.mega : null;
const statsOf = t => Engine.stats(formOf(t).bs, t.sp, t.nat);
const spSum = sp => SK.reduce((s, k) => s + (+sp[k] || 0), 0);

/* ---------- persistence: account (db) with localStorage fallback ---------- */
const LS = 'vgc-coach-md-v2';
// docked inside Showdown the app is a cross-site frame and the browser gives it a separate storage;
// with the browser's Storage Access permission it reads and writes the app's own (same log as in a tab)
let store = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const EMBED = window.parent !== window && /[?&]live\b/.test(location.search);
let storeShared = !EMBED;
async function storeAccess(ask) {
  if (!EMBED || !document.requestStorageAccess) return false;
  try {
    if (!ask) { const p = navigator.permissions ? await navigator.permissions.query({ name: 'storage-access' }).catch(() => null) : null; if (!p || p.state !== 'granted') return false; }
    const h = await document.requestStorageAccess({ localStorage: true });   // Chrome hands back the shared storage; Firefox and Safari share window.localStorage
    if (h && h.localStorage) store = h.localStorage; else store = window.localStorage;
    storeShared = true; return true;
  } catch (e) { return false; }
}
const pack = () => ({ code:S.code || '', mode:S.mode, fmt:S.fmt, helper:S.helper, team:S.team, games:S.games, sdName:S.sdName, sendReq:S.sendReq || null, cur:S.cur || null, megaUsed:S.megaUsed || null, play:S.play || null, mplans:S.mplans || {}, tours:S.tours || [], tour:S.tour || null, opp:S.opp.map(o => ({id:o.id, mega:o.mega, flags:[...o.flags], sheet:o.sheet || null})) });
let saveT = null, saving = false;
function save() { try { store.setItem(LS, JSON.stringify(Object.assign(pack(), { log:S.log }))); } catch (e) {}
  if (!DB || !UID) return; clearTimeout(saveT); saveT = setTimeout(async () => { if (saving) return save(); saving = true; try { await DB.doc(`data/users/${UID}/state`).set(Object.assign(pack(), { updated: new Date().toISOString(), version: 2 })); } catch (e) { setSync('No se pudo guardar en tu cuenta; queda en este navegador.'); } saving = false; }, 900); }
async function saveGame(g) { S.log.push(g); save(); keepData(); if (!DB || !UID) return; try { await DB.doc(`data/users/${UID}/state`).collection('games').doc(g.gid).set(g); } catch (e) { setSync('Partida guardada solo en este navegador.'); } }
async function updateGame(g) { save(); if (!DB || !UID) return; try { await DB.doc(`data/users/${UID}/state`).collection('games').doc(g.gid).set(g); } catch (e) {} }
const setSync = t => { $('#sync').textContent = t; };
function loadLocal() { try { return JSON.parse(store.getItem(LS) || 'null') || JSON.parse(store.getItem('vgc-coach-md-v1') || 'null'); } catch (e) { return null; } }
async function connect() {
  if (typeof window.claude === 'undefined' || !window.claude.use) { setSync('Versión web: tus datos se guardan en este dispositivo.'); return; }
  try {
    const db = await claude.use('db'), user = await claude.use('user');
    if (!db || !user) { setSync('Sin cuenta: los datos se guardan solo en este navegador.'); return; }
    const id = await user.id(); if (!id) { setSync('Sin cuenta: los datos se guardan solo en este navegador.'); return; }
    DB = db; UID = id;
    const timer = setTimeout(() => setSync('Tu cuenta tarda en responder; de momento uso los datos de este navegador.'), 10000);
    const st = await db.doc(`data/users/${id}/state`).get(); clearTimeout(timer);
    if (st.exists) { const d = st.data(); applyState(d); }
    const gs = await db.doc(`data/users/${id}/state`).collection('games').orderBy('ts').limit(500).get();
    if (!gs.empty) { const byId = new Map(S.log.map(g => [g.gid, g])); gs.docs.forEach(x => byId.set(x.id, Object.assign({}, x.data()))); S.log = [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0)); }
    setSync('Guardado en tu cuenta de Claude: lo ves en el móvil y el ordenador, y Claude puede leer tus partidas.');
    $('#copyLog').textContent = 'Enviar a Claude'; $('#copyLog').classList.add('pri');
    if (!st.exists) save(); else renderAll();
  } catch (e) { setSync('Sin conexión con tu cuenta: los datos se guardan en este navegador.'); }
  try { sampler = await claude.use('sample'); } catch (e) { sampler = null; } renderReplayOut();
}
function applyState(st) {
  if (!st) return;
  ['mode','fmt','helper','sdName','code','mplans','tours','tour'].forEach(k => { if (st[k] != null) S[k] = st[k]; });
  if (st.team && st.team.length === 6) S.team = st.team.map(t => t.sp ? t : Object.assign({}, t, { sp: { spe: 0 }, nat: t.nat || '' }));
  if (st.games) S.games = st.games;
  if (st.opp) { S.opp = []; st.opp.forEach(o => { if (mon(o.id)) S.opp.push({ id:o.id, mega:o.mega, flags:new Set(o.flags), sheet:o.sheet || undefined }); }); }
  if (st.log) S.log = st.log;
  if (st.sendReq) S.sendReq = st.sendReq;
  if (st.cur) S.cur = st.cur; if (st.play) S.play = st.play; if (st.megaUsed !== undefined) S.megaUsed = st.megaUsed;
}

/* ---------- header switches & tabs ---------- */
function renderHeader() {
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)));
  $$('[data-fmt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fmt === S.fmt)));
  S.helper = true;
  const grp = ['replays','stats','log','tour'].includes(S.view) ? 'review' : 'prep'; if (grp === 'prep') S.lastPrep = S.view; else S.lastRev = S.view;
  $$('[data-group]').forEach(b => b.setAttribute('aria-current', String(b.dataset.group === grp)));
  $$('.subtabs [data-view]').forEach(b => { b.hidden = b.dataset.g !== grp; b.setAttribute('aria-selected', String(b.dataset.view === S.view)); });
  // on a narrow phone the row scrolls: keep the open tab in view and fade the edge while there is more
  { const w = $('.subtabs .wrap'), on = $('.subtabs [aria-selected=true]:not([hidden])'); if (on && w.scrollWidth > w.clientWidth) { const l = on.offsetLeft - w.offsetLeft, r = l + on.offsetWidth; if (l < w.scrollLeft || r > w.scrollLeft + w.clientWidth) w.scrollLeft = Math.max(0, l - 10); }
    const more = () => w.classList.toggle('more', w.scrollLeft + w.clientWidth < w.scrollWidth - 4); more(); if (!w.dataset.more) { w.dataset.more = 1; w.addEventListener('scroll', more, { passive: true }); addEventListener('resize', more); } }
  $$('.view').forEach(v => v.hidden = v.id !== 'v-' + S.view);
  $('#helpOn').hidden = !S.helper; $('#calcOn').hidden = !S.helper; $('#calcOff').hidden = S.helper;
  $('#bo3').hidden = S.fmt !== 'bo3'; $('#rpShow').hidden = S.mode !== 'showdown'; $('#rpRight').hidden = S.mode !== 'showdown'; $('#rpChamp').hidden = S.mode !== 'champions';
}
