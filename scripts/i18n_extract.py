"""Extract user-facing Spanish text segments from the app source.

Template placeholders ${...} become {0}, {1}... in order. Output: JSON list of unique segments.
Used to keep docs/i18n/en.json complete (see tests/ui_flow.py English pass).
"""
import json, re, sys, html
from html.parser import HTMLParser

ATTRS = ('placeholder', 'title', 'aria-label')
SPANISH = re.compile(r"[a-záéíóúñü]{3,}", re.I)

def keep(s):
    s = re.sub(r'\s+', ' ', html.unescape(s)).strip()
    if not s or not SPANISH.search(s): return None
    if re.fullmatch(r'[\w.\-#/]+', s) and not re.search(r'[áéíóúñ]', s) and ' ' not in s and not s[0].isupper(): return None
    if re.search(r'[{};]\s*$|^[.#@]|=>|\bconst\b|\bfunction\b|px|var\(--|rgba|\.js$|\.json$|https?:', s): return None
    if re.fullmatch(r'(\{\d+\}[\s·,:/()%+-]*)+', s): return None
    return s

def pieces(fragment):
    out = []
    for m in re.finditer(r'<[^>]*>', fragment):
        for a in ATTRS:
            for v in re.findall(a + r'="([^"]*)"', m.group(0)): out.append(v)
    for part in re.split(r'<[^>]*>', fragment): out.append(part)
    return [k for k in map(keep, out) if k]

def js_literals(src):
    """Yield string/template contents with ${} replaced by {n}; nested templates yielded separately."""
    i, n = 0, len(src); res = []; prev = ''
    def read_template(i):
        buf, k = [], 0
        while i < n:
            c = src[i]
            if c == '\\': buf.append(src[i:i+2]); i += 2; continue
            if c == '`': return ''.join(buf), i + 1
            if c == '$' and src[i+1:i+2] == '{':
                j, depth = i + 2, 1; start = j
                while j < n and depth:
                    ch = src[j]
                    if ch in '\'"': j = skip_str(j)
                    elif ch == '`': inner, j = read_template(j + 1); res.append(inner); continue
                    elif ch == '{': depth += 1; j += 1
                    elif ch == '}': depth -= 1; j += 1
                    else: j += 1
                buf.append('{%d}' % k); k += 1; i = j; continue
            buf.append(c); i += 1
        return ''.join(buf), i
    def skip_str(j):
        q = src[j]; j += 1
        while j < n and src[j] != q:
            j += 2 if src[j] == '\\' else 1
        return j + 1
    while i < n:
        c = src[i]
        if src.startswith('//', i) and prev not in ':': i = src.find('\n', i); i = n if i < 0 else i; continue
        if src.startswith('/*', i): i = src.find('*/', i) + 2; continue
        if c in '\'"':
            j = skip_str(i); res.append(src[i+1:j-1]); i = j; prev = c; continue
        if c == '`':
            t, i = read_template(i + 1); res.append(t); prev = c; continue
        if c == '/' and re.search(r'[(,=:\[!&|?{};]\s*$|return\s*$', src[max(0, i-20):i]):
            j = i + 1; cls = False
            while j < n and (src[j] != '/' or cls):
                if src[j] == '\\': j += 1
                elif src[j] == '[': cls = True
                elif src[j] == ']': cls = False
                elif src[j] == '\n': break
                j += 1
            i = j + 1; continue
        if not c.isspace(): prev = c
        i += 1
    return res

class Markup(HTMLParser):
    def __init__(s): super().__init__(); s.out = []; s.skip = 0
    def handle_starttag(s, tag, attrs):
        if tag in ('script', 'style'): s.skip += 1
        for a, v in attrs:
            if a in ATTRS and v: s.out.append(v)
    def handle_endtag(s, tag):
        if tag in ('script', 'style'): s.skip -= 1
    def handle_data(s, d):
        if not s.skip: s.out.append(d)

def extract(paths):
    segs = []
    for p in paths:
        src = open(p, encoding='utf8').read()
        if p.endswith('.html'):
            mk = Markup(); mk.feed(src); segs += [k for k in map(keep, mk.out) if k]
            scripts = re.findall(r'<script[^>]*>(.*?)</script>', src, re.S)
            src = '\n'.join(scripts)
        for lit in js_literals(src):
            segs += pieces(lit)
    seen, out = set(), []
    for s in segs:
        if s not in seen: seen.add(s); out.append(s)
    return out

if __name__ == '__main__':
    print(json.dumps(extract(sys.argv[1:]), ensure_ascii=False, indent=0))
