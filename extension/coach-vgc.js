window.__cvgcExt = '1.7.0';   // tells the script it runs as the extension, which doesn't update itself
// ==UserScript==
// @name         Coach VGC · en directo en Showdown
// @namespace    https://jhidalgo17.github.io/coach-vgc/
// @version      1.7.0
// @description  Records your Showdown battles and feeds them to Coach VGC: every game lands in your log, analysed.
// @author       Coach VGC
// @match        https://play.pokemonshowdown.com/*
// @match        https://*.psim.us/*
// @grant        none
// @run-at       document-end
// @downloadURL  https://jhidalgo17.github.io/coach-vgc/live.user.js
// @updateURL    https://jhidalgo17.github.io/coach-vgc/live.user.js
// ==/UserScript==
/* How it works
 * Showdown sends each battle as text lines (its protocol). This script wraps the client's receive()
 * (PS.receive in the current client, app.receive in the old one), keeps the lines of every battle room
 * you are in (chat lines are dropped) and posts them with postMessage to Coach VGC, docked inside Showdown
 * (a panel on the right; the page gets narrower so nothing is covered) or in its own window. The app does all the reading.
 * The only thing it may send to Showdown is /savereplay when one of your games ends (the same as the
 * «Upload and share replay» button). That makes the replay public, so it is off until you turn it on with ⤴. It never plays for you.
 * Optional backup: if this page's storage has a GitHub token (cvgc-gh) and a repository (cvgc-gh-repo, owner/name),
 * each of your finished games is also saved there as repeticiones/<id>.json, even when the replay is private.
 */
(function () {
  'use strict';
  if (window.__cvgcLive) return; window.__cvgcLive = true;   // one copy only (script, extension or bookmark)
  // only a real string can point the script elsewhere (tests); an element named CVGC_APP_URL in the page can't
  const APP = (typeof window.CVGC_APP_URL === 'string' && /^https?:\/\//.test(window.CVGC_APP_URL) ? window.CVGC_APP_URL : 'https://jhidalgo17.github.io/coach-vgc/') + 'app.html?live=1' + (() => { try { const k = localStorage.getItem('cvgc-k'); return k ? '&k=' + encodeURIComponent(k) : ''; } catch (e) { return ''; } })();
  const APP_ORIGIN = new URL(APP).origin;
  const EN = !/^es\b/i.test(navigator.language || '');
  const T = EN
    ? { btn: 'Coach VGC', win: 'Open the coach in its own window', panel: 'Open the coach next to the battle', hide: 'Hide the coach', resize: 'Drag to resize', rec: 'Recording', rp: 'Upload the replay to Showdown when your game ends, so you can import your games by user name. Replays are public. Tap to turn on or off.' }
    : { btn: 'Coach VGC', win: 'Abrir el coach en una ventana aparte', panel: 'Abrir el coach junto al combate', hide: 'Ocultar el coach', resize: 'Arrastra para cambiar el ancho', rec: 'Grabando', rp: 'Subir la repetición a Showdown al acabar tu partida, para poder importar tus partidas por nombre de usuario. Las repeticiones son públicas. Toca para activarlo o desactivarlo.' };
  const SKIP = /^\|(c|c:|chat|j|J|l|L|n|N|raw|html|uhtml|uhtmlchange|inactive|inactiveoff|t:|join|leave|name|notify|tempnotify|tempnotifyoff|title|gametype|gen|rated|rule|clearpoke|bigerror|debug|seed)?(\||$)/;
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  // uploading replays makes them public: new users opt in with ⤴; those who already used the script keep what they had
  if (LS.get('cvgc-replay') === null) LS.set('cvgc-replay', LS.get('cvgc-open') !== null || LS.get('cvgc-w') !== null ? '1' : '0');
  const rooms = {}; // roomid -> lines
  let cur = '', peers = new Set(), win = null, frame = null;

  function send(msg) {
    peers.forEach(p => { try { if (p.closed) peers.delete(p); else p.postMessage(msg, APP_ORIGIN); } catch (e) { peers.delete(p); } });
  }
  // your Showdown name tells the coach which side is yours, even before Showdown sends your team
  const myName = () => { try { return (window.PS && PS.user && PS.user.name) || (window.app && app.user && app.user.get && app.user.get('name')) || ''; } catch (e) { return ''; } };
  function sendRoom(room, from) {
    const L = rooms[room]; if (!L) return;
    send({ cvgc: 'lines', room, from: from || 0, lines: L.slice(from || 0), me: myName() });
  }
  function onData(data) {
    if (data.charAt(0) !== '>') return;
    const nl = data.indexOf('\n'), room = data.slice(1, nl);
    if (!/^battle-/.test(room)) return;
    const lines = data.slice(nl + 1).split('\n');
    if (lines.includes('|init|battle')) rooms[room] = [];
    if (!rooms[room]) return; // a battle joined before this script loaded: wait for its next |init|
    if (lines.includes('|deinit|')) { if (cur === room) badge(false); return; }
    const from = rooms[room].length;
    lines.forEach(l => { if (l && !(SKIP.test(l) && !/^\|(request|player|poke|teampreview|tier)\|/.test(l))) rooms[room].push(l); });
    if (rooms[room].length === from) return;
    cur = room; badge(true);
    sendRoom(room, from);
    if (lines.some(l => /^\|(win|tie)(\||$)/.test(l))) { autoReplay(room); backup(room); }
  }
  // optional: save each of your finished games in your own GitHub repository (token and repository set by you in this page's storage)
  const backed = new Set(), slug = n => String(n || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  function backup(room) {
    const id = room.slice(7), L = rooms[room] || [], me = slug(myName());
    if (backed.has(room) || !LS.get('cvgc-gh') || !/^[\w-]{1,120}$/.test(id)) return;
    const pl = L.filter(l => l.startsWith('|player|')).map(l => l.split('|')), mine = pl.find(p => slug(p[3]) === me);
    if (!me || !mine) return;   // only your own battles
    backed.add(room);
    const name = s => (pl.find(p => p[2] === s && p[3]) || [])[3] || '', tier = (L.find(l => l.startsWith('|tier|')) || '').slice(6);
    const r = pl.filter(p => slug(p[3]) === me && p[5]).map(p => +p[5]).pop();
    ghQueue(q => q.concat({ id, data: { id, format: tier, players: [name('p1'), name('p2')], uploadtime: Math.floor(Date.now() / 1000), rating: r || null, log: L.filter(l => !l.startsWith('|request|')).join('\n') } }));
    ghFlush();
  }
  function ghQueue(f) { let q = []; try { q = JSON.parse(LS.get('cvgc-gh-q') || '[]'); } catch (e) {} q = f(Array.isArray(q) ? q : []).slice(-30); LS.set('cvgc-gh-q', JSON.stringify(q)); return q; }
  let ghBusy = false;
  async function ghFlush() {
    const tok = LS.get('cvgc-gh'), repo = LS.get('cvgc-gh-repo') || '';
    if (ghBusy || !tok || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return; ghBusy = true;
    try {
      for (const it of ghQueue(q => q)) {
        const body = JSON.stringify({ message: 'Partida ' + it.id, content: btoa(unescape(encodeURIComponent(JSON.stringify(it.data)))) });
        const res = await fetch(`https://api.github.com/repos/${repo}/contents/repeticiones/${it.id}.json`, { method: 'PUT', headers: { Authorization: 'Bearer ' + tok.trim(), Accept: 'application/vnd.github+json' }, body });
        if (res.ok || res.status === 422) ghQueue(q => q.filter(x => x.id !== it.id));   // 422: already saved
        else { console.warn('[Coach VGC] backup', res.status); break; }
      }
    } catch (e) { console.warn('[Coach VGC] backup', e); }
    ghBusy = false;
  }
  setTimeout(ghFlush, 4000);   // games left over from a time without connection
  window.addEventListener('online', ghFlush);
  // when your game ends, upload its replay (like Showdown's own button) so the daily review finds it
  const saved = new Set();
  function autoReplay(room) {
    if (saved.has(room) || LS.get('cvgc-replay') !== '1') return;
    const me = myName().toLowerCase().replace(/[^a-z0-9]/g, ''), players = (rooms[room] || []).filter(l => l.startsWith('|player|')).map(l => (l.split('|')[3] || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (!me || !players.includes(me)) return;   // only your own battles
    saved.add(room);
    setTimeout(() => { try { const r = (window.app && app.rooms && app.rooms[room]) || (window.PS && PS.rooms && PS.rooms[room]); if (r && typeof r.send === 'function') r.send('/savereplay'); } catch (e) { console.warn('[Coach VGC]', e); } }, 1500);
  }
  function hook(obj) {
    if (!obj || typeof obj.receive !== 'function' || obj.receive.__cvgc) return !!(obj && obj.receive && obj.receive.__cvgc);
    const orig = obj.receive;
    const wrapped = function (data) { try { onData(String(data)); } catch (e) { console.warn('[Coach VGC]', e); } return orig.apply(this, arguments); };
    wrapped.__cvgc = true; obj.receive = wrapped; return true;
  }
  (function wait(n) { if (hook(window.PS) || hook(window.app)) return; if (n < 600) setTimeout(() => wait(n + 1), 100); })(0);

  // the app says hello (on load and every few seconds): remember it and send what it is missing
  window.addEventListener('message', e => {
    if (e.origin !== APP_ORIGIN || !e.data || e.data.cvgc !== 'ready') return;
    peers.add(e.source);
    const d = e.data, room = d.room && rooms[d.room] ? d.room : cur;
    if (!room) return;
    const from = room === d.room && d.n <= rooms[room].length ? d.n : 0;
    if (from < rooms[room].length || room !== d.room) sendRoom(room, from);
  });

  // UI: the coach docked inside Showdown (a panel on the right that makes the page narrower), or in its own window
  const css = document.createElement('style');
  css.textContent = `html.cvgc-dock{position:relative!important;height:100%!important;width:calc(100% - var(--cvgc-w,420px))!important;overflow:hidden!important}
html.cvgc-dock>body{height:100%!important}
#cvgc-bar{position:fixed;right:10px;bottom:10px;z-index:2147483646;display:flex;gap:6px;font:600 13px system-ui,sans-serif}
#cvgc-bar button{border:0;border-radius:999px;padding:8px 12px;background:#1f2937;color:#fff;cursor:pointer;box-shadow:0 2px 8px #0004}
html.cvgc-dock #cvgc-bar{display:none}
.cvgc-rec::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:#ef4444;margin-right:6px;vertical-align:1px}
#cvgc-panel{position:fixed;top:0;right:0;bottom:0;width:var(--cvgc-w,420px);z-index:2147483645;background:#111;display:flex;flex-direction:column;box-shadow:-2px 0 10px #0005}
#cvgc-panel header{display:flex;align-items:center;gap:4px;padding:3px 6px;color:#ddd;font:600 12px system-ui,sans-serif;background:#1f2937}
#cvgc-panel header span{flex:1}
#cvgc-panel header button{background:none;border:0;color:#fff;font-size:15px;cursor:pointer;padding:2px 6px;border-radius:6px}
#cvgc-panel header button:hover{background:#ffffff22}
#cvgc-panel header button[aria-pressed=false]{opacity:.4;text-decoration:line-through}
#cvgc-panel iframe{flex:1;border:0;width:100%;background:#fff}
#cvgc-grip{position:absolute;left:-4px;top:0;bottom:0;width:8px;cursor:ew-resize;z-index:1}
#cvgc-panel.drag iframe{pointer-events:none}`;
  document.head.appendChild(css);
  const root = document.documentElement;
  let width = Math.max(320, Math.min(900, +LS.get('cvgc-w') || 420));
  const setW = w => { width = Math.max(320, Math.min(Math.round(window.innerWidth * 0.7), w)); root.style.setProperty('--cvgc-w', width + 'px'); };
  setW(width);
  const relayout = () => { try { window.dispatchEvent(new Event('resize')); } catch (e) {} };
  const bar = document.createElement('div'); bar.id = 'cvgc-bar';
  bar.innerHTML = `<button id="cvgc-pan" title="${T.panel}">${T.btn}</button><button id="cvgc-win" title="${T.win}" aria-label="${T.win}">⧉</button>`;
  document.body.appendChild(bar);
  // the extension (unlike the bookmark and Tampermonkey) doesn't update itself: tell its user when a newer one is out
  if (window.__cvgcExt) fetch(new URL('live.user.js', APP).href, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
    const v = (t.match(/@version\s+([\d.]+)/) || [])[1], n = x => String(x).split('.').map(Number), newer = (a, b) => { const A = n(a), B = n(b); for (let i = 0; i < 3; i++) { if ((A[i] || 0) !== (B[i] || 0)) return (A[i] || 0) > (B[i] || 0); } return false; };
    if (!v || !newer(v, window.__cvgcExt) || LS.get('cvgc-upd-seen') === v) return;
    const u = document.createElement('div'); u.id = 'cvgc-upd';
    u.style.cssText = 'position:fixed;top:8px;right:8px;z-index:2147483647;display:flex;gap:6px;align-items:center;background:#d7330f;color:#fff;border-radius:999px;padding:6px 8px 6px 14px;font:600 13px system-ui,sans-serif;box-shadow:0 2px 8px #0004';
    u.innerHTML = `<a href="${new URL('instalar.html', APP).href}" target="_blank" rel="noopener" style="color:#fff">${EN ? 'Coach VGC: a new version is out. Update' : 'Coach VGC: hay una versión nueva. Actualizar'}</a><button aria-label="${EN ? 'Close' : 'Cerrar'}" style="border:0;background:transparent;color:#fff;cursor:pointer;font:inherit">✕</button>`;
    u.querySelector('button').onclick = () => { LS.set('cvgc-upd-seen', v); u.remove(); };
    document.body.appendChild(u);
  }).catch(() => {});
  function badge(on) {
    rec = on;
    document.querySelectorAll('#cvgc-pan, #cvgc-panel header span').forEach(b => { b.classList.toggle('cvgc-rec', on); b.textContent = on ? `${T.btn} · ${T.rec}` : T.btn; });
  }
  let rec = false;
  function openWin() {
    if (win && !win.closed) { win.focus(); return; }
    win = window.open(APP, 'coachvgc', 'popup,width=440,height=920');
    if (win) peers.add(win);
  }
  function dock(on) {
    LS.set('cvgc-open', on ? '1' : '');
    if (!on) { if (frame) frame.style.display = 'none'; root.classList.remove('cvgc-dock'); relayout(); return; }
    if (!frame) {
      frame = document.createElement('div'); frame.id = 'cvgc-panel';
      frame.innerHTML = `<div id="cvgc-grip" title="${T.resize}"></div><header><span>${T.btn}</span><button data-r title="${T.rp}" aria-label="${T.rp}" aria-pressed="${LS.get('cvgc-replay') === '1'}">⤴</button><button data-w title="${T.win}" aria-label="${T.win}">⧉</button><button data-x title="${T.hide}" aria-label="${T.hide}">›</button></header><iframe src="${APP}" allow="storage-access; clipboard-write"></iframe>`;
      document.body.appendChild(frame);
      frame.querySelector('[data-x]').onclick = () => dock(false);
      frame.querySelector('[data-r]').onclick = e => { const on = LS.get('cvgc-replay') !== '1'; LS.set('cvgc-replay', on ? '1' : '0'); e.currentTarget.setAttribute('aria-pressed', on); };
      frame.querySelector('[data-w]').onclick = () => { dock(false); openWin(); };
      peers.add(frame.querySelector('iframe').contentWindow);
      const grip = frame.querySelector('#cvgc-grip');
      grip.onpointerdown = e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); frame.classList.add('drag');
        grip.onpointermove = m => setW(window.innerWidth - m.clientX);
        grip.onpointerup = () => { grip.onpointermove = grip.onpointerup = null; frame.classList.remove('drag'); LS.set('cvgc-w', width); relayout(); }; };
    }
    frame.style.display = ''; root.classList.add('cvgc-dock'); badge(rec); relayout();
  }
  document.getElementById('cvgc-pan').onclick = () => dock(true);
  document.getElementById('cvgc-win').onclick = openWin;
  if (LS.get('cvgc-open')) dock(true);   // it stays open after reloading Showdown
  window.CVGC = { rooms, onData, hook }; // for tests and curious users
})();
