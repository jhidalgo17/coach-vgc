/* Coach VGC i18n: Spanish (source) -> English.
 * The UI is written in Spanish. In English mode this module:
 *  1. swaps game names in the data to the official English names (see I18N.patchData), and
 *  2. translates rendered text nodes and a few attributes with i18n/en.json
 *     (exact strings plus templates where {n} stands for a dynamic value).
 * Add every new UI string to i18n/en.json; tests/ui_flow.py fails if Spanish is left in English mode.
 */
(function () {
  const KEY = 'coach-lang';
  const pick = () => {
    try { const v = localStorage.getItem(KEY); if (v === 'es' || v === 'en') return v; } catch (e) {}
    return /^es\b/i.test(navigator.language || 'es') || typeof window.claude !== 'undefined' ? 'es' : 'en';
  };
  const lang = pick();
  const I = { lang, ready: Promise.resolve(), exact: new Map(), pats: [], cache: new Map(), done: new Set() };
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');

  I.setLang = l => { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); };

  function compile(dict) {
    for (const [es, en] of Object.entries(dict.exact || {})) I.exact.set(norm(es), en);
    const list = [];
    for (const [es, en] of dict.patterns || []) {
      const order = []; let re = '';
      norm(es).split(/(\{\d+#?\})/).forEach(part => {
        const m = part.match(/^\{(\d+)(#?)\}$/);
        if (m) { order.push(m[1]); re += m[2] ? '([\\d.,]+)' : '(.*?)'; } else re += esc(part).replace(/^ (?=\p{L})/u, '\\s+').replace(/(?<=\p{L}) $/u, '\\s+').replace(/^ | $/g, '\\s*').replace(/ /g, '\\s+');
      });
      list.push({ re: new RegExp('^' + re + '$', 'su'), order, en, lit: es.replace(/\{\d+#?\}/g, '').length });
    }
    I.pats = list.sort((a, b) => b.lit - a.lit);
  }

  function group(g, depth) {
    const t = norm(g); if (!t) return g;
    if (I.exact.has(t)) return I.exact.get(t);
    if (depth < 3) { const r = tr(t, depth + 1); if (r !== t) return r; }
    return t.replace(/ y /g, ' and ').replace(/ o /g, ' or ');
  }
  function tr(s, depth = 0) {
    const key = norm(s); if (!key || !/[a-záéíóúñ¿¡]/i.test(key)) return s;
    if (depth === 0 && I.cache.has(key)) return keepSpace(s, I.cache.get(key));
    if (depth === 0 && I.done.has(key)) return s;   // already English: translating it again can garble it ("or a link" read as "{0} a {1}")
    let out = I.exact.get(key);
    if (out == null) for (const p of I.pats) {
      const m = p.re.exec(key); if (!m) continue;
      const val = {}; p.order.forEach((n, i) => { val[n] = m[i + 1]; });
      out = p.en.replace(/\{(\d+)\}/g, (_, n) => val[n] != null ? group(val[n], depth) : ''); break;
    }
    if (out == null) out = key;
    if (depth === 0) { I.cache.set(key, out); I.done.add(norm(out)); }
    return depth === 0 ? keepSpace(s, out) : out;
  }
  const keepSpace = (s, out) => (/^\s/.test(s) ? ' ' : '') + out + (/\s$/.test(s) ? ' ' : '');
  I.t = s => lang === 'en' ? tr(String(s)) : s;

  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);
  const ATTR = ['placeholder', 'title', 'aria-label', 'data-l'];
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { const p = root.parentNode; if (p && !SKIP.has(p.nodeName) && !(p.closest && p.closest('[data-noi18n]'))) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || root.hasAttribute('data-noi18n')) return;
    for (const a of ATTR) if (root.hasAttribute(a)) { const v = root.getAttribute(a), t = tr(v); if (t !== v) root.setAttribute(a, t); }
    if (SKIP.has(root.nodeName)) return;
    for (let c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  I.apply = root => { if (lang === 'en') walk(root || document.body); };

  I.patchData = D => {
    if (lang !== 'en' || !D) return D;
    D.mons.forEach(m => { m.es = m.en; });
    D.megas.forEach(m => { m.es = m.en; });
    for (const k in D.moves) if (D.moves[k].n) D.moves[k].es = D.moves[k].n;
    if (D.itEn) D.items = Object.assign({}, D.items, D.itEn);
    if (D.abEn) D.abils = Object.assign({}, D.abils, D.abEn);
    for (const k in D.natures) D.natures[k] = k[0].toUpperCase() + k.slice(1);
    return D;
  };

  I.load = async () => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'es';
    if (lang !== 'en') return;
    try { compile(await (await fetch('i18n/en.json')).json()); } catch (e) { console.warn('i18n: could not load en.json', e); return; }
    document.title = tr(document.title);
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) {
      if (m.type === 'characterData') walk(m.target);
      else if (m.type === 'attributes') walk(m.target);
      else m.addedNodes.forEach(walk);
    } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
  window.I18N = I;
})();
