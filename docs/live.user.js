// ==UserScript==
// @name         Coach VGC · en directo en Showdown
// @namespace    https://jhidalgo17.github.io/coach-vgc/
// @version      1.1.0
// @description  Records your Showdown battles turn by turn and feeds them to Coach VGC: the helper fills itself in and the game lands in your log for review.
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
 * you are in (chat lines are dropped) and posts them with postMessage to Coach VGC, opened in a window
 * (recommended: your log stays the same as in the app) or in a side panel. The app does all the reading.
 * It never sends anything to Showdown and never plays for you.
 */
(function () {
  'use strict';
  const APP = (window.CVGC_APP_URL || 'https://jhidalgo17.github.io/coach-vgc/') + '?live=1';
  const APP_ORIGIN = new URL(APP).origin;
  const EN = !/^es\b/i.test(navigator.language || '');
  const T = EN
    ? { btn: 'Coach VGC', win: 'Open the coach in a window', panel: 'Side panel', close: 'Close', rec: 'Recording', note: 'In the side panel the browser keeps the log apart from the app. Use the window to keep everything together.' }
    : { btn: 'Coach VGC', win: 'Abrir el coach en una ventana', panel: 'Panel lateral', close: 'Cerrar', rec: 'Grabando', note: 'En el panel lateral el navegador guarda el registro aparte del de la app. Usa la ventana para tenerlo todo junto.' };
  const SKIP = /^\|(c|c:|chat|j|J|l|L|n|N|raw|html|uhtml|uhtmlchange|inactive|inactiveoff|t:|join|leave|name|notify|tempnotify|tempnotifyoff|title|gametype|gen|rated|rule|clearpoke|bigerror|debug|seed)?(\||$)/;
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

  // UI: a small button (bottom right) to open the coach in a window, or as a side panel
  const css = document.createElement('style');
  css.textContent = `#cvgc-bar{position:fixed;right:10px;bottom:10px;z-index:2147483646;display:flex;gap:6px;font:600 13px system-ui,sans-serif}
#cvgc-bar button{border:0;border-radius:999px;padding:8px 12px;background:#1f2937;color:#fff;cursor:pointer;box-shadow:0 2px 8px #0004}
#cvgc-bar button.rec::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:#ef4444;margin-right:6px;vertical-align:1px}
#cvgc-panel{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);z-index:2147483645;background:#111;display:flex;flex-direction:column;box-shadow:-2px 0 12px #0006}
#cvgc-panel header{display:flex;justify-content:space-between;align-items:center;padding:4px 8px;color:#ddd;font:12px system-ui,sans-serif;gap:8px}
#cvgc-panel header button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer}
#cvgc-panel iframe{flex:1;border:0;width:100%;background:#fff}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'cvgc-bar';
  bar.innerHTML = `<button id="cvgc-win" title="${T.win}">${T.btn}</button><button id="cvgc-pan" title="${T.note}">${T.panel}</button>`;
  document.body.appendChild(bar);
  function badge(on) { const b = document.getElementById('cvgc-win'); if (b) { b.classList.toggle('rec', on); b.textContent = on ? `${T.btn} · ${T.rec}` : T.btn; } }
  document.getElementById('cvgc-win').onclick = () => {
    if (win && !win.closed) { win.focus(); return; }
    win = window.open(APP, 'coachvgc', 'popup,width=440,height=920');
    if (win) peers.add(win);
  };
  document.getElementById('cvgc-pan').onclick = () => {
    if (frame) { frame.remove(); frame = null; return; }
    frame = document.createElement('div'); frame.id = 'cvgc-panel';
    frame.innerHTML = `<header><span>${T.note}</span><button aria-label="${T.close}">×</button></header><iframe src="${APP}" allow="vibrate"></iframe>`;
    document.body.appendChild(frame);
    frame.querySelector('button').onclick = () => { frame.remove(); frame = null; };
    peers.add(frame.querySelector('iframe').contentWindow);
  };
  window.CVGC = { rooms, onData, hook }; // for tests and curious users
})();
