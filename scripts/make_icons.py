#!/usr/bin/env python3
"""生成酒途 PWA 图标：深酒底、陈纸酒标、火漆色的「侍」。

Run: /opt/miniconda3/bin/python3 scripts/make_icons.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, "icons")
os.makedirs(ICONS, exist_ok=True)

S = 1024
WINE_DARK = (28, 9, 17)
WINE = (74, 21, 42)
CREAM = (246, 239, 226)
GOLD = (191, 156, 87)
SEAL = (156, 47, 42)
FONT_PATH = "/System/Library/Fonts/Supplemental/Songti.ttc"


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def base_image():
    img = Image.new("RGB", (S, S), WINE_DARK)
    d = ImageDraw.Draw(img)
    for y in range(S):
        d.line([(0, y), (S, y)], fill=lerp(WINE, WINE_DARK, y / (S - 1)))
    return img


def draw_label(img, scale=1.0):
    d = ImageDraw.Draw(img)
    # 金色外圈
    cx = cy = S // 2
    r = int(430 * scale)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=GOLD, width=max(2, int(10 * scale)))

    # 酒标
    lw, lh = int(520 * scale), int(620 * scale)
    x0, y0 = cx - lw // 2, cy - lh // 2
    x1, y1 = cx + lw // 2, cy + lh // 2
    radius = int(22 * scale)
    d.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=CREAM,
                        outline=GOLD, width=max(3, int(9 * scale)))
    inset = int(18 * scale)
    d.rounded_rectangle([x0 + inset, y0 + inset, x1 - inset, y1 - inset],
                        radius=max(4, radius - 8), outline=GOLD, width=max(2, int(4 * scale)))

    # 顶部小字
    try:
        font_small = ImageFont.truetype(FONT_PATH, int(38 * scale))
        d.text((cx, y0 + int(76 * scale)), "SOMMELIER PATH", font=font_small,
               fill=GOLD, anchor="mm")
    except Exception:
        pass

    # 大字
    font = ImageFont.truetype(FONT_PATH, int(330 * scale))
    d.text((cx, cy - int(10 * scale)), "侍", font=font, fill=SEAL, anchor="mm")

    # 底部金线 + 小字
    line_w = int(120 * scale)
    d.line([(cx - line_w // 2, cy + int(190 * scale)), (cx + line_w // 2, cy + int(190 * scale))],
           fill=GOLD, width=max(2, int(4 * scale)))
    try:
        font_tiny = ImageFont.truetype(FONT_PATH, int(30 * scale))
        d.text((cx, cy + int(236 * scale)), "酒 途", font=font_tiny, fill=WINE, anchor="mm")
    except Exception:
        pass


def save(img, name, size):
    img.resize((size, size), Image.Resampling.LANCZOS).save(os.path.join(ICONS, name), optimize=True)
    print("✓", name, size, "x", size)


def main():
    img = base_image()
    draw_label(img, 1.0)
    save(img, "icon-512.png", 512)
    save(img, "icon-192.png", 192)
    save(img, "icon-180.png", 180)

    maskable = base_image()
    draw_label(maskable, 0.78)  # maskable 安全区
    save(maskable, "icon-maskable-512.png", 512)

    favicon = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="10" fill="#1c0911"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#bf9c57" stroke-width="1"/>
  <rect x="17" y="12" width="30" height="40" rx="2" fill="#f6efe2" stroke="#bf9c57" stroke-width="1.4"/>
  <rect x="20" y="15" width="24" height="34" rx="1" fill="none" stroke="#bf9c57" stroke-width=".7"/>
  <text x="32" y="37" text-anchor="middle" font-family="Songti SC, STSong, serif" font-size="24" fill="#9c2f2a">侍</text>
  <line x1="25" y1="45" x2="39" y2="45" stroke="#bf9c57" stroke-width=".8"/>
</svg>
"""
    with open(os.path.join(ICONS, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write(favicon)
    print("✓ favicon.svg")


if __name__ == "__main__":
    main()
