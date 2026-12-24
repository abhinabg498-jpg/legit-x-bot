# language: Python (Pillow), file: assets/brand/make_brand.py
# Generates LEGIT X brand art for the Discord apps (1024x1024 icons, 680x240 banner).
# Run: python assets/brand/make_brand.py   (outputs next to this script)
from __future__ import annotations

import math
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_SEMI = r"C:\Windows\Fonts\seguisb.ttf"

BG_TOP = (11, 13, 16)
BG_BOT = (20, 24, 33)
CRIMSON = (227, 27, 47)
CRIMSON_LIGHT = (255, 77, 94)
CRIMSON_DARK = (178, 16, 38)
WHITE = (245, 247, 250)


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def vertical_gradient(size: tuple[int, int], top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    w, h = size
    img = Image.new("RGB", size, top)
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        for x in range(w):
            px[x, y] = (r, g, b)
    return img


def glow(size: tuple[int, int], center: tuple[float, float], radius: float, color: tuple[int, int, int], alpha: int) -> Image.Image:
    """Soft radial glow layer (RGBA)."""
    w, h = size
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    steps = 60
    for i in range(steps, 0, -1):
        t = i / steps
        rad = radius * t
        a = int(alpha * (1 - t) ** 2)
        d.ellipse([center[0] - rad, center[1] - rad, center[0] + rad, center[1] + rad], fill=(*color, a))
    return layer.filter(ImageFilter.GaussianBlur(radius / 6))


def shield_points(cx: float, top: float, w: float, h: float, r: float) -> list[tuple[float, float]]:
    """Shield outline: rounded top corners, curved taper to a bottom point."""
    x0, x1 = cx - w / 2, cx + w / 2
    pts: list[tuple[float, float]] = []
    # top-left rounded corner
    for i in range(13):
        a = math.pi + (math.pi / 2) * (i / 12)
        pts.append((x0 + r + math.cos(a) * r, top + r + math.sin(a) * r))
    # top-right rounded corner
    for i in range(13):
        a = -math.pi / 2 + (math.pi / 2) * (i / 12)
        pts.append((x1 - r + math.cos(a) * r, top + r + math.sin(a) * r))
    # right side down, then bezier to the bottom point
    side_bottom = top + h * 0.56
    bottom = top + h
    p0 = (x1, side_bottom)
    c = (x1, top + h * 0.96)
    p2 = (cx, bottom)
    for i in range(1, 25):
        t = i / 24
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p2[1]
        pts.append((x, y))
    # mirror bezier back up the left side
    p0l = (cx, bottom)
    cl = (x0, top + h * 0.96)
    p2l = (x0, side_bottom)
    for i in range(1, 25):
        t = i / 24
        x = (1 - t) ** 2 * p0l[0] + 2 * (1 - t) * t * cl[0] + t ** 2 * p2l[0]
        y = (1 - t) ** 2 * p0l[1] + 2 * (1 - t) * t * cl[1] + t ** 2 * p2l[1]
        pts.append((x, y))
    # left side up to the top-left corner start
    pts.append((x0, top + r))
    return pts


def draw_shield(img: Image.Image, cx: float, top: float, w: float, h: float, *, inner_text: str | None = "LX",
                colors: tuple[tuple[int, int, int], tuple[int, int, int]] = (CRIMSON_LIGHT, CRIMSON_DARK),
                glow_color: tuple[int, int, int] = CRIMSON) -> None:
    size = img.size
    # glow behind the shield
    gm = Image.new("L", size, 0)
    ImageDraw.Draw(gm).polygon(shield_points(cx, top, w, h, w * 0.16), fill=255)
    gcol = Image.new("RGBA", size, (*glow_color, 150))
    gblur = gm.filter(ImageFilter.GaussianBlur(w * 0.09))
    img.paste(gcol, (0, 0), gblur)
    # outer shield: vertical gradient
    outer_mask = Image.new("L", size, 0)
    ImageDraw.Draw(outer_mask).polygon(shield_points(cx, top, w, h, w * 0.16), fill=255)
    grad = vertical_gradient(size, colors[0], colors[1])
    img.paste(grad, (0, 0), outer_mask)
    # inner dark shield
    iw, ih = w * 0.80, h * 0.80
    inner_mask = Image.new("L", size, 0)
    ImageDraw.Draw(inner_mask).polygon(shield_points(cx, top + h * 0.085, iw, ih, iw * 0.16), fill=255)
    img.paste(Image.new("RGB", size, (11, 13, 16)), (0, 0), inner_mask)
    # a soft highlight on the inner shield top
    hl = Image.new("L", size, 0)
    ImageDraw.Draw(hl).polygon(shield_points(cx, top + h * 0.085, iw, ih * 0.55, iw * 0.16), fill=60)
    img.paste(Image.new("RGB", size, CRIMSON), (0, 0), hl.filter(ImageFilter.GaussianBlur(w * 0.05)))

    if inner_text:
        d = ImageDraw.Draw(img)
        f = font(FONT_BOLD, int(w * 0.34))
        bbox = d.textbbox((0, 0), inner_text, font=f)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        tx = cx - tw / 2 - bbox[0]
        ty = top + h * 0.44 - th / 2 - bbox[1]
        d.text((tx, ty), inner_text, font=f, fill=WHITE)
        # crimson pulse line under the monogram
        y_line = top + h * 0.66
        x_left, x_right = cx - iw * 0.34, cx + iw * 0.34
        seg = (x_right - x_left)
        pulse = [(x_left, y_line), (x_left + seg * 0.28, y_line), (x_left + seg * 0.38, y_line - ih * 0.10),
                 (x_left + seg * 0.50, y_line + ih * 0.09), (x_left + seg * 0.60, y_line), (x_right, y_line)]
        d.line(pulse, fill=CRIMSON_LIGHT, width=max(4, int(w * 0.022)), joint="curve")


def rounded_bg(w: int, h: int, radius: int) -> Image.Image:
    img = vertical_gradient((w, h), BG_TOP, BG_BOT)
    img = img.convert("RGBA")
    img.alpha_composite(glow((w, h), (w * 0.18, h * 1.02), w * 0.95, CRIMSON, 130))
    img.alpha_composite(glow((w, h), (w * 0.95, h * 0.05), w * 0.6, (70, 90, 160), 60))
    # subtle top-left border highlight
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([3, 3, w - 4, h - 4], radius=radius, outline=(255, 255, 255, 26), width=3)
    return img.convert("RGB")


def make_secure_logo() -> None:
    S = 1024
    big = S * 2
    img = rounded_bg(big, big, int(big * 0.2))
    draw_shield(img, big * 0.5, big * 0.16, big * 0.60, big * 0.70)
    d = ImageDraw.Draw(img)
    f = font(FONT_SEMI, int(big * 0.045))
    text = "S E C U R E   A I M   X"
    bbox = d.textbbox((0, 0), text, font=f)
    d.text(((big - (bbox[2] - bbox[0])) / 2, big * 0.885), text, font=f, fill=(190, 198, 210))
    img = img.resize((S, S), Image.LANCZOS)
    img.save(os.path.join(HERE, "secure-aim-x-logo.png"))


def make_secure_banner() -> None:
    W, H = 680, 240
    b = 2
    w, h = W * b, H * b
    img = vertical_gradient((w, h), (10, 12, 16), (19, 23, 33)).convert("RGBA")
    img.alpha_composite(glow((w, h), (w * 0.08, h * 0.9), w * 0.75, CRIMSON, 170))
    img.alpha_composite(glow((w, h), (w * 0.98, h * 0.1), w * 0.45, (60, 90, 180), 70))
    d = ImageDraw.Draw(img)
    # faint diagonal scanlines on the right (drawn on an overlay so alpha blends, then composited)
    lines = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lines)
    for i in range(-4, 26):
        x = w * 0.52 + i * h * 0.36
        ld.line([(x, 0), (x + h * 0.9, h)], fill=(255, 255, 255, 16), width=int(2 * b))
    img.alpha_composite(lines)
    draw_shield(img, w * 0.155, h * 0.18, h * 0.66, h * 0.74)
    # text block
    f_title = font(FONT_BOLD, int(64 * b))
    f_sub = font(FONT_SEMI, int(20 * b))
    f_tags = font(FONT_SEMI, int(15 * b))
    tx = w * 0.30
    d.text((tx, h * 0.20), "SECURE AIM X", font=f_title, fill=WHITE)
    d.rectangle([tx + 2, h * 0.575, tx + int(64 * b), h * 0.575 + int(4 * b)], fill=CRIMSON_LIGHT)
    d.text((tx + int(78 * b), h * 0.535), "DISCORD SECURITY SUITE", font=f_sub, fill=CRIMSON_LIGHT)
    d.text((tx, h * 0.70), "ANTI-NUKE  ·  ANTI-RAID  ·  ANTI-SPAM  ·  AI  ·  TICKETS", font=f_tags, fill=(160, 168, 182))
    # bottom edge red line
    d.rectangle([0, h - int(6 * b), w, h], fill=CRIMSON)
    img = img.convert("RGB").resize((W, H), Image.LANCZOS)
    img.save(os.path.join(HERE, "secure-aim-x-banner.png"))


def make_music_logo() -> None:
    S = 1024
    b = 2
    big = S * b
    img = rounded_bg(big, big, int(big * 0.2)).convert("RGBA")
    img.alpha_composite(glow((big, big), (big * 0.5, big * 0.5), big * 0.55, (168, 85, 247), 120))
    d = ImageDraw.Draw(img)
    cx, cy = big * 0.5, big * 0.49
    R = big * 0.305
    # vinyl gradient disc
    disc = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    dd = ImageDraw.Draw(disc)
    for i in range(160, 0, -1):
        t = i / 160
        col = (int(124 + (236 - 124) * (1 - t)), int(58 + (72 - 58) * (1 - t)), int(237 + (153 - 237) * (1 - t)), 255)
        rr = R * t
        dd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=col, width=max(2, int(R / 40)))
    dd.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(24, 16, 44, 255), outline=(190, 120, 255, 255), width=int(big * 0.012))
    for g in range(1, 5):
        rr = R * (0.30 + g * 0.13)
        dd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255, 34), width=max(2, int(big * 0.004)))
    dd.ellipse([cx - R * 0.055, cy - R * 0.055, cx + R * 0.055, cy + R * 0.055], fill=CRIMSON_LIGHT)
    img.alpha_composite(disc)
    # beamed eighth notes, white
    d = ImageDraw.Draw(img)
    def note(x: float, y: float, scale: float) -> None:
        hw, hh = 0.095 * scale, 0.072 * scale
        d.ellipse([x - hw, y - hh, x + hw, y + hh], fill=WHITE)
        stem_w = 0.026 * scale
        d.rectangle([x + hw - stem_w, y - 0.34 * scale, x + hw, y], fill=WHITE)
    n_scale = big * 0.62
    x1, y1 = cx - big * 0.12, cy + big * 0.15
    x2, y2 = cx + big * 0.13, cy + big * 0.085
    note(x1, y1, n_scale)
    note(x2, y2, n_scale)
    # beam connecting the stems
    sx1, sx2 = x1 + 0.082 * n_scale, x2 + 0.082 * n_scale
    beam = [(sx1, y1 - 0.34 * n_scale), (sx2, y2 - 0.34 * n_scale),
            (sx2, y2 - 0.25 * n_scale), (sx1, y1 - 0.25 * n_scale)]
    d.polygon(beam, fill=WHITE)
    img = img.convert("RGB").resize((S, S), Image.LANCZOS)
    img.save(os.path.join(HERE, "aim-music-logo.png"))


def make_stay_logo() -> None:
    S = 1024
    b = 2
    big = S * b
    img = rounded_bg(big, big, int(big * 0.2)).convert("RGBA")
    img.alpha_composite(glow((big, big), (big * 0.5, big * 0.55), big * 0.55, (16, 185, 129), 110))
    d = ImageDraw.Draw(img)
    cx, cy = big * 0.5, big * 0.5
    R = big * 0.27
    # emerald rounded hexagon-ish shield
    pts = shield_points(cx, big * 0.22, big * 0.50, big * 0.55, big * 0.10)
    d.polygon(pts, fill=(16, 185, 129))
    inner = shield_points(cx, big * 0.265, big * 0.40, big * 0.44, big * 0.08)
    d.polygon(inner, fill=(9, 14, 15))
    # headset: band
    d.arc([cx - R, cy - R * 1.05, cx + R, cy + R * 0.95], start=180, end=360, fill=WHITE, width=int(big * 0.035))
    # ear cups
    cw, ch = R * 0.38, R * 0.62
    d.rounded_rectangle([cx - R - cw * 0.35, cy - R * 0.22, cx - R + cw * 0.65, cy - R * 0.22 + ch], radius=cw * 0.45, fill=WHITE)
    d.rounded_rectangle([cx + R - cw * 0.65, cy - R * 0.22, cx + R + cw * 0.35, cy - R * 0.22 + ch], radius=cw * 0.45, fill=WHITE)
    # mic boom
    d.line([(cx + R * 0.72, cy + R * 0.42), (cx + R * 0.72, cy + R * 0.72), (cx + R * 0.25, cy + R * 0.86)], fill=WHITE, width=int(big * 0.025), joint="curve")
    d.ellipse([cx + R * 0.13, cy + R * 0.79, cx + R * 0.38, cy + R * 0.95], fill=(16, 185, 129))
    # signal arcs top-right (24/7 voice)
    for i, rr in enumerate([0.10, 0.17, 0.24]):
        d.arc([cx + big * 0.20 - big * rr, big * 0.24 - big * rr, cx + big * 0.20 + big * rr, big * 0.24 + big * rr], start=285, end=405, fill=(16, 185, 129), width=int(big * 0.016))
    img = img.convert("RGB").resize((S, S), Image.LANCZOS)
    img.save(os.path.join(HERE, "aim-stay-logo.png"))


def make_talks_logo() -> None:
    S = 1024
    b = 2
    big = S * b
    img = rounded_bg(big, big, int(big * 0.2)).convert("RGBA")
    img.alpha_composite(glow((big, big), (big * 0.5, big * 0.5), big * 0.55, (245, 158, 11), 110))
    d = ImageDraw.Draw(img)
    cx, cy = big * 0.5, big * 0.47
    # gradient speech bubble
    bubble = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bubble)
    bw, bh = big * 0.56, big * 0.40
    x0, y0 = cx - bw / 2, cy - bh / 2
    bd.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=bh * 0.34, fill=(245, 158, 11, 255))
    # tail
    bd.polygon([(x0 + bw * 0.20, y0 + bh * 0.92), (x0 + bw * 0.34, y0 + bh * 1.16), (x0 + bw * 0.42, y0 + bh * 0.94)], fill=(245, 158, 11, 255))
    grad = vertical_gradient((big, big), (253, 186, 60), (217, 119, 6)).convert("RGBA")
    mask = bubble.split()[3]
    bubble = Image.composite(grad, Image.new("RGBA", (big, big), (0, 0, 0, 0)), mask)
    img.alpha_composite(bubble)
    d = ImageDraw.Draw(img)
    # three dots
    dot_r = big * 0.032
    for i in (-1, 0, 1):
        dx = cx + i * big * 0.105
        d.ellipse([dx - dot_r, cy - dot_r, dx + dot_r, cy + dot_r], fill=(20, 15, 8))
    # spark (4-point star) top right
    sx, sy, sr = cx + big * 0.27, cy - big * 0.23, big * 0.085
    star = []
    for k in range(8):
        ang = math.pi / 4 * k
        rr = sr if k % 2 == 0 else sr * 0.30
        star.append((sx + math.cos(ang) * rr, sy + math.sin(ang) * rr))
    d.polygon(star, fill=WHITE)
    img = img.convert("RGB").resize((S, S), Image.LANCZOS)
    img.save(os.path.join(HERE, "aim-talks-logo.png"))


def make_simple_banner(filename: str, title: str, tagline: str, accent: tuple[int, int, int],
                         glow_rgb: tuple[int, int, int], icon_draw) -> None:
    """680x240 Discord bot banner: left accent emblem, right title + tagline."""
    W, H = 680, 240
    b = 2
    w, h = W * b, H * b
    img = vertical_gradient((w, h), (10, 12, 16), (19, 23, 33)).convert("RGBA")
    img.alpha_composite(glow((w, h), (w * 0.08, h * 0.9), w * 0.75, glow_rgb, 150))
    img.alpha_composite(glow((w, h), (w * 0.98, h * 0.1), w * 0.45, (60, 90, 180), 55))
    # faint scanlines right side
    lines = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lines)
    for i in range(-4, 26):
        x = w * 0.52 + i * h * 0.36
        ld.line([(x, 0), (x + h * 0.9, h)], fill=(255, 255, 255, 14), width=int(2 * b))
    img.alpha_composite(lines)
    d = ImageDraw.Draw(img)
    # emblem square on the left
    ex, ey, es = w * 0.07, h * 0.20, h * 0.60
    d.rounded_rectangle([ex, ey, ex + es, ey + es], radius=es * 0.24, fill=(14, 17, 24), outline=(*accent, 255), width=int(4 * b))
    icon_draw(img, ex + es / 2, ey + es / 2, es)
    f_title = font(FONT_BOLD, int(52 * b))
    f_sub = font(FONT_SEMI, int(20 * b))
    f_tags = font(FONT_SEMI, int(14 * b))
    tx = w * 0.30
    d.text((tx, h * 0.24), title, font=f_title, fill=WHITE)
    d.rectangle([tx + 2, h * 0.585, tx + int(56 * b), h * 0.585 + int(4 * b)], fill=accent)
    d.text((tx + int(68 * b), h * 0.545), tagline, font=f_sub, fill=accent)
    d.text((tx, h * 0.70), "LEGIT X  ·  DISCORD BOT SUITE", font=f_tags, fill=(160, 168, 182))
    d.rectangle([0, h - int(6 * b), w, h], fill=accent)
    img.convert("RGB").resize((W, H), Image.LANCZOS).save(os.path.join(HERE, filename))


def music_emblem(img: Image.Image, cx: float, cy: float, s: float) -> None:
    d = ImageDraw.Draw(img)
    r = s * 0.34
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(36, 20, 64), outline=(190, 120, 255), width=max(3, int(4 * s / 240)))
    for g in (0.30, 0.52, 0.74):
        rr = r * g
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255, 34), width=max(2, int(3 * s / 240)))
    d.ellipse([cx - r * 0.10, cy - r * 0.10, cx + r * 0.10, cy + r * 0.10], fill=CRIMSON_LIGHT)
    # beamed notes
    for nx, ny in ((cx - r * 0.45, cy + r * 0.35), (cx + r * 0.35, cy + r * 0.18)):
        hw, hh = r * 0.22, r * 0.16
        d.ellipse([nx - hw, ny - hh, nx + hw, ny + hh], fill=WHITE)
        d.rectangle([nx + hw - r * 0.08, ny - r * 0.80, nx + hw, ny], fill=WHITE)
    d.polygon([(cx - r * 0.45 + r * 0.14, cy + r * 0.35 - r * 0.80), (cx + r * 0.35 + r * 0.14, cy + r * 0.18 - r * 0.80),
               (cx + r * 0.35 + r * 0.14, cy + r * 0.18 - r * 0.55), (cx - r * 0.45 + r * 0.14, cy + r * 0.35 - r * 0.55)], fill=WHITE)


def stay_emblem(img: Image.Image, cx: float, cy: float, s: float) -> None:
    d = ImageDraw.Draw(img)
    r = s * 0.30
    d.arc([cx - r, cy - r * 1.05, cx + r, cy + r * 0.95], start=180, end=360, fill=WHITE, width=max(4, int(6 * s / 240)))
    cw, ch = r * 0.38, r * 0.62
    d.rounded_rectangle([cx - r - cw * 0.35, cy - r * 0.22, cx - r + cw * 0.65, cy - r * 0.22 + ch], radius=cw * 0.45, fill=WHITE)
    d.rounded_rectangle([cx + r - cw * 0.65, cy - r * 0.22, cx + r + cw * 0.35, cy - r * 0.22 + ch], radius=cw * 0.45, fill=WHITE)
    d.line([(cx + r * 0.72, cy + r * 0.42), (cx + r * 0.72, cy + r * 0.72), (cx + r * 0.25, cy + r * 0.86)], fill=WHITE, width=max(3, int(4 * s / 240)), joint="curve")
    d.ellipse([cx + r * 0.13, cy + r * 0.79, cx + r * 0.38, cy + r * 0.95], fill=(16, 185, 129))


def talks_emblem(img: Image.Image, cx: float, cy: float, s: float) -> None:
    d = ImageDraw.Draw(img)
    bw, bh = s * 0.60, s * 0.42
    x0, y0 = cx - bw / 2, cy - bh / 2
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=bh * 0.34, fill=(245, 158, 11))
    d.polygon([(x0 + bw * 0.20, y0 + bh * 0.92), (x0 + bw * 0.34, y0 + bh * 1.16), (x0 + bw * 0.42, y0 + bh * 0.94)], fill=(245, 158, 11))
    dot_r = s * 0.036
    for i in (-1, 0, 1):
        dx = cx + i * s * 0.115
        d.ellipse([dx - dot_r, cy - dot_r, dx + dot_r, cy + dot_r], fill=(20, 15, 8))


if __name__ == "__main__":
    make_secure_logo()
    make_secure_banner()
    make_music_logo()
    make_stay_logo()
    make_talks_logo()
    make_simple_banner("aim-music-banner.png", "AIM MUSIC", "MUSIC  ·  QUEUE  ·  24/7", (190, 120, 255), (168, 85, 247), music_emblem)
    make_simple_banner("aim-stay-banner.png", "AIM STAY", "24/7 VOICE  ·  AUTO-RECONNECT", (16, 185, 129), (16, 185, 129), stay_emblem)
    make_simple_banner("aim-talks-banner.png", "AIM TALKS", "AI CHAT  ·  CONVERSATION", (245, 158, 11), (245, 158, 11), talks_emblem)
    for name in ("secure-aim-x-logo.png", "secure-aim-x-banner.png", "aim-music-logo.png", "aim-music-banner.png", "aim-stay-logo.png", "aim-stay-banner.png", "aim-talks-logo.png", "aim-talks-banner.png"):
        p = os.path.join(HERE, name)
        im = Image.open(p)
        print(f"{name}: {im.size} {os.path.getsize(p)//1024} KB")
