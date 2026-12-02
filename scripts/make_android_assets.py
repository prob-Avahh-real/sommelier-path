#!/usr/bin/env python3
"""把酒途的图标与启动图写入 Android 资源目录。

Run: /opt/miniconda3/bin/python3 scripts/make_android_assets.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
ICON_SRC = os.path.join(ROOT, "icons", "icon-512.png")
FONT_PATH = "/System/Library/Fonts/Supplemental/Songti.ttc"
WINE_DARK = (28, 9, 17)
WINE = (74, 21, 42)
CREAM = (246, 239, 226)
GOLD = (191, 156, 87)
SEAL = (156, 47, 42)

DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}
FOREGROUND = {
    "mdpi": 108,
    "hdpi": 162,
    "xhdpi": 216,
    "xxhdpi": 324,
    "xxxhdpi": 432,
}


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(w, h):
    img = Image.new("RGB", (w, h), WINE_DARK)
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=lerp(WINE, WINE_DARK, y / max(1, h - 1)))
    return img


def label(draw, cx, cy, w, h, scale=1.0, text="侍", sub=None):
    x0, y0 = cx - w // 2, cy - h // 2
    x1, y1 = cx + w // 2, cy + h // 2
    radius = max(3, int(w * 0.05))
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=CREAM, outline=GOLD, width=max(2, int(4 * scale)))
    inset = max(3, int(12 * scale))
    draw.rounded_rectangle([x0 + inset, y0 + inset, x1 - inset, y1 - inset], radius=max(2, radius - 4),
                           outline=GOLD, width=max(1, int(2 * scale)))
    if sub:
        try:
            fs = max(6, int(26 * scale))
            f = ImageFont.truetype(FONT_PATH, fs)
            draw.text((cx, y0 + h * 0.16), sub, font=f, fill=GOLD, anchor="mm")
        except Exception:
            pass
    try:
        f = ImageFont.truetype(FONT_PATH, max(10, int(w * 0.48)))
        draw.text((cx, cy + h * 0.02), text, font=f, fill=SEAL, anchor="mm")
    except Exception:
        pass
    lw = int(w * 0.34)
    ly = cy + h * 0.33
    draw.line([(cx - lw // 2, ly), (cx + lw // 2, ly)], fill=GOLD, width=max(1, int(2 * scale)))


def make_splash(path):
    w, h = Image.open(path).size
    img = gradient(w, h)
    d = ImageDraw.Draw(img)
    m = min(w, h)
    cx, cy = w // 2, h // 2
    r = int(m * 0.34)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=GOLD, width=max(2, int(m * 0.006)))
    label(d, cx, cy, int(m * 0.46), int(m * 0.58), scale=m / 600.0, text="侍", sub="SOMMELIER PATH")
    img.save(path, optimize=True)
    print("✓ splash", os.path.relpath(path, RES), w, "x", h)


def main():
    if not os.path.exists(ICON_SRC):
        raise SystemExit("缺少 icons/icon-512.png")

    icon = Image.open(ICON_SRC)
    for name, size in DENSITIES.items():
        out = os.path.join(RES, "mipmap-" + name, "ic_launcher.png")
        icon.resize((size, size), Image.Resampling.LANCZOS).save(out, optimize=True)
        out_round = os.path.join(RES, "mipmap-" + name, "ic_launcher_round.png")
        icon.resize((size, size), Image.Resampling.LANCZOS).save(out_round, optimize=True)
        # adaptive foreground：透明底 + 中央安全区酒标
        fsize = FOREGROUND[name]
        fg = Image.new("RGBA", (fsize, fsize), (0, 0, 0, 0))
        fd = ImageDraw.Draw(fg)
        label(fd, fsize // 2, fsize // 2, int(fsize * 0.50), int(fsize * 0.58),
              scale=fsize / 432.0, text="侍", sub=None)
        fg.save(os.path.join(RES, "mipmap-" + name, "ic_launcher_foreground.png"), optimize=True)
        print("✓ icons", name, size, "fg", fsize)

    for entry in os.listdir(RES):
        if not entry.startswith("drawable"):
            continue
        for dirpath, _, filenames in os.walk(os.path.join(RES, entry)):
            for f in filenames:
                if f == "splash.png":
                    make_splash(os.path.join(dirpath, f))


if __name__ == "__main__":
    main()
