"""Build assets/<lang>/banner.png (1280x640) from the README screenshots."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
F = '/usr/share/fonts/opentype/inter/'
TXT = {
  'en': ('Coach VGC', 'Team preview coach for Pokémon Champions & Showdown', ['What to bring and how to lead', 'Exact Champions damage calc', 'Real teams, updated daily', 'Replay mistakes, turn by turn']),
  'es': ('Coach VGC', 'Coach de vista previa para Pokémon Champions y Showdown', ['Qué llevar y con quién abrir', 'Calculadora exacta de Champions', 'Equipos reales, cada día', 'Errores de tus partidas, turno a turno']),
}
def font(name, size): return ImageFont.truetype(F + name, size)
def phone(path, h):
    im = Image.open(path).convert('RGB'); w = int(im.width * h / im.height); im = im.resize((w, h), Image.LANCZOS)
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), 28, fill=255)
    out = Image.new('RGBA', im.size); out.paste(im, (0, 0), m); return out
for lang, (title, sub, bullets) in TXT.items():
    W, H = 1280, 640; bg = Image.new('RGB', (W, H), '#16181d'); d = ImageDraw.Draw(bg)
    for y in range(H):  # warm diagonal glow
        pass
    glow = Image.new('RGB', (W, H), '#ec6a47'); mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).ellipse((-300, -380, 760, 520), fill=150); mask = mask.filter(ImageFilter.GaussianBlur(120))
    bg = Image.composite(glow, bg, mask); d = ImageDraw.Draw(bg)
    d.text((64, 70), title, font=font('Inter-Bold.otf', 76), fill='white')
    y = 168
    for line in [sub[i:i + 34] for i in range(0, 0)] or [sub]:
        pass
    words, lines, cur = sub.split(), [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if d.textlength(t, font=font('Inter-Medium.otf', 28)) > 520: lines.append(cur); cur = w_
        else: cur = t
    lines.append(cur)
    for l in lines: d.text((64, y), l, font=font('Inter-Medium.otf', 28), fill='#ffe1d6'); y += 40
    y += 26
    for b in bullets:
        d.ellipse((66, y + 11, 80, y + 25), fill='#ec6a47'); d.text((96, y), b, font=font('Inter-Regular.otf', 26), fill='#e8e9ee'); y += 46
    d.text((64, H - 70), 'jhidalgo17.github.io/coach-vgc', font=font('Inter-SemiBold.otf', 24), fill='#ffb59f')
    shots = ['preview', 'plans', 'calc']; x0 = 640
    for i, s in enumerate(shots):
        ph = phone(f'{A}/{lang}/{s}.webp', 520 if i != 1 else 560)
        sh = Image.new('RGBA', (ph.width + 60, ph.height + 60), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((30, 40, ph.width + 30, ph.height + 30), 28, fill=(0, 0, 0, 150)); sh = sh.filter(ImageFilter.GaussianBlur(14))
        x = x0 + i * 205; yy = (H - ph.height) // 2 + (0 if i == 1 else 18)
        bg.paste(sh, (x - 30, yy - 30), sh); bg.paste(ph, (x, yy), ph)
    bg.save(f'{A}/{lang}/banner.png', optimize=True)
