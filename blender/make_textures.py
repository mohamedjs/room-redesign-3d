#!/usr/bin/env python3
"""Generate crisp, photorealistic custom textures for the Blender studio room redesign."""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

OUT = "/var/www/html/motion-graphic/blender-room-redesign/textures"
os.makedirs(OUT, exist_ok=True)


def make_monitor_screen():
    w, h = 1920, 1080
    img = Image.new("RGB", (w, h), (15, 16, 21))
    d = ImageDraw.Draw(img)

    # Top bar
    d.rectangle([0, 0, w, 84], fill=(23, 25, 33))
    d.rounded_rectangle([38, 22, 98, 62], radius=10, fill=(245, 35, 65))
    d.polygon([(62, 32), (82, 42), (62, 52)], fill=(255, 255, 255))
    # Search pill
    d.rounded_rectangle([540, 18, 1340, 66], radius=24, fill=(36, 40, 52), outline=(65, 72, 92), width=2)
    # Profile badge
    d.ellipse([1830, 20, 1874, 64], fill=(95, 115, 255))

    # Left sidebar
    d.rectangle([0, 84, 270, h], fill=(19, 21, 28))
    for i in range(9):
        y = 114 + i * 76
        fill = (44, 50, 68) if i == 0 else (28, 31, 42)
        d.rounded_rectangle([24, y, 246, y + 54], radius=12, fill=fill)
        d.ellipse([42, y + 14, 68, y + 40], fill=(130, 145, 185) if i > 0 else (255, 95, 120))
        d.rounded_rectangle([84, y + 20, 218, y + 34], radius=6, fill=(175, 185, 210) if i == 0 else (95, 104, 128))

    # Rich colorful video thumbnails (exact YouTube dark-mode studio feel from Photos 4 & 5!)
    palettes = [
        ((24, 38, 64), (242, 154, 28), (56, 189, 248)),
        ((49, 46, 129), (236, 72, 153), (250, 204, 21)),
        ((6, 78, 59), (16, 185, 129), (251, 191, 36)),
        ((76, 29, 149), (168, 85, 247), (251, 146, 60)),
        ((23, 37, 84), (59, 130, 246), (244, 63, 94)),
        ((105, 36, 15), (249, 115, 22), (253, 224, 71)),
    ]
    for idx, (c1, c2, badge) in enumerate(palettes):
        col = idx % 3
        row = idx // 3
        x0 = 310 + col * 525
        y0 = 122 + row * 455
        tw, th = 488, 276

        # Smooth gradient thumbnail
        thumb = Image.new("RGB", (tw, th))
        td = ImageDraw.Draw(thumb)
        for x in range(tw):
            f = x / (tw - 1)
            rc = int(c1[0] * (1 - f) + c2[0] * f)
            gc = int(c1[1] * (1 - f) + c2[1] * f)
            bc = int(c1[2] * (1 - f) + c2[2] * f)
            td.line([(x, 0), (x, th)], fill=(rc, gc, bc))
        # Visual graphic focal elements on thumbnail
        td.ellipse([305, 48, 445, 188], fill=badge)
        td.rounded_rectangle([24, 154, 278, 222], radius=12, fill=(12, 14, 20))
        td.rounded_rectangle([40, 174, 248, 192], radius=6, fill=(255, 232, 92))
        td.rounded_rectangle([40, 200, 186, 212], radius=5, fill=(235, 240, 255))
        # Duration badge
        td.rounded_rectangle([396, 232, 472, 262], radius=6, fill=(10, 12, 18))
        td.rounded_rectangle([410, 242, 458, 252], radius=4, fill=(245, 248, 255))

        img.paste(thumb, (x0, y0))
        # Channel avatar + title bars below
        d.ellipse([x0 + 6, y0 + th + 24, x0 + 62, y0 + th + 80], fill=c2)
        d.rounded_rectangle([x0 + 80, y0 + th + 28, x0 + 455, y0 + th + 48], radius=7, fill=(228, 233, 248))
        d.rounded_rectangle([x0 + 80, y0 + th + 62, x0 + 335, y0 + th + 78], radius=6, fill=(128, 138, 165))
        d.rounded_rectangle([x0 + 80, y0 + th + 90, x0 + 245, y0 + th + 104], radius=5, fill=(88, 96, 120))

    img.save(os.path.join(OUT, "monitor_screen.png"))


def make_macbook_screen():
    w, h = 1280, 800
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        for x in range(0, w, 4):
            fx = x / w
            fy = y / h
            wave = math.sin(fx * 5.2 + fy * 2.8) * 0.5 + 0.5
            r = int(12 + 34 * fx + 16 * wave)
            g = int(42 + 168 * wave * (0.4 + 0.6 * fx))
            b = int(115 + 130 * (1 - 0.35 * fy))
            d.line([(x, y), (x + 3, y)], fill=(min(255, r), min(255, g), min(255, b)))

    # Bold macOS diagonal glass ribbons (matches Photos 4 & 5!)
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.polygon([(380, 0), (820, 0), (540, h), (180, h)], fill=(120, 255, 195, 95))
    od.polygon([(760, 0), (1180, 0), (960, h), (610, h)], fill=(25, 115, 255, 125))
    overlay = overlay.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")

    d = ImageDraw.Draw(img)
    # Top menu bar
    d.rectangle([0, 0, w, 34], fill=(14, 18, 30))
    # White widget top-left
    d.rounded_rectangle([36, 64, 280, 210], radius=22, fill=(242, 246, 255))
    d.rounded_rectangle([58, 92, 168, 114], radius=8, fill=(37, 99, 235))
    d.rounded_rectangle([58, 134, 246, 150], radius=6, fill=(148, 163, 184))
    d.rounded_rectangle([58, 164, 210, 178], radius=6, fill=(176, 188, 206))
    # Bottom dock
    d.rounded_rectangle([310, 718, 970, 782], radius=22, fill=(22, 28, 44))
    dock_cols = [(56, 189, 248), (74, 222, 128), (251, 113, 133), (250, 204, 21),
                 (167, 139, 250), (249, 115, 22), (45, 212, 191), (245, 247, 255), (96, 165, 250)]
    for i, col in enumerate(dock_cols):
        dx = 342 + i * 68
        d.rounded_rectangle([dx, 728, dx + 46, 772], radius=12, fill=col)

    img.save(os.path.join(OUT, "macbook_screen.png"))


def make_left_laptop_screen():
    w, h = 1280, 800
    img = Image.new("RGB", (w, h), (242, 244, 249))
    d = ImageDraw.Draw(img)

    # Sidebar
    d.rectangle([0, 0, 255, 738], fill=(226, 231, 240))
    for i in range(8):
        y = 52 + i * 74
        col = (99, 102, 241) if i == 1 else (196, 204, 218)
        d.rounded_rectangle([28, y, 224, y + 42], radius=10, fill=col)

    # Content cards
    d.rounded_rectangle([296, 52, 1230, 380], radius=18, fill=(255, 255, 255), outline=(220, 226, 238), width=2)
    d.rounded_rectangle([296, 412, 748, 706], radius=18, fill=(255, 255, 255), outline=(220, 226, 238), width=2)
    d.rounded_rectangle([778, 412, 1230, 706], radius=18, fill=(255, 255, 255), outline=(220, 226, 238), width=2)

    # Orange CTA button (visible in Photos 4 & 5!)
    d.rounded_rectangle([948, 286, 1185, 348], radius=14, fill=(249, 115, 22))
    for i in range(5):
        d.rounded_rectangle([340, 96 + i * 44, 860 - i * 65, 116 + i * 44], radius=7, fill=(154, 166, 188))

    # Dark taskbar
    d.rectangle([0, 738, w, h], fill=(28, 32, 44))
    for i in range(9):
        col = [(96, 165, 250), (244, 114, 182), (52, 211, 153), (251, 191, 36),
               (167, 139, 250), (56, 189, 248), (251, 113, 133), (226, 232, 240), (74, 222, 128)][i]
        d.rounded_rectangle([390 + i * 54, 752, 426 + i * 54, 786], radius=8, fill=col)

    img.save(os.path.join(OUT, "laptop_left_screen.png"))


def make_phone_rec_screen():
    w, h = 1280, 720
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for x in range(w):
        f = x / (w - 1)
        r = int(34 + 78 * f)
        g = int(30 + 48 * f)
        b = int(96 - 38 * f)
        d.line([(x, 0), (x, h)], fill=(r, g, b))

    # Soft bokeh spots (warm sconces + blue egg chair glow in live camera preview)
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.ellipse([210, 120, 390, 300], fill=(255, 198, 95, 200))
    od.ellipse([880, 130, 1060, 310], fill=(255, 198, 95, 200))
    od.ellipse([60, 290, 340, 580], fill=(55, 115, 255, 210))
    ov = ov.filter(ImageFilter.GaussianBlur(42))
    img = Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(img)

    # Rule-of-thirds grid
    for gx in (w // 3, 2 * w // 3):
        d.line([(gx, 0), (gx, h)], fill=(255, 255, 255), width=2)
    for gy in (h // 3, 2 * h // 3):
        d.line([(0, gy), (w, gy)], fill=(255, 255, 255), width=2)
    # Center focus brackets
    cx, cy = w // 2, h // 2
    d.rectangle([cx - 85, cy - 85, cx + 85, cy + 85], outline=(255, 205, 85), width=4)
    # REC badge top-left
    d.rounded_rectangle([38, 32, 260, 92], radius=30, fill=(14, 16, 24))
    d.ellipse([58, 48, 86, 76], fill=(255, 52, 78))
    d.rounded_rectangle([104, 54, 232, 70], radius=6, fill=(255, 255, 255))

    img.save(os.path.join(OUT, "phone_rec_screen.png"))


def make_geometric_pillow():
    size = 1024
    img = Image.new("RGB", (size, size), (235, 231, 224))
    d = ImageDraw.Draw(img)
    s = 82
    dx = s * math.sqrt(3)
    dy = s * 1.5
    for row in range(-1, 14):
        for col in range(-1, 11):
            cx = col * dx + (0 if row % 2 == 0 else dx / 2)
            cy = row * dy
            pts = [(cx + s * math.cos(math.radians(60 * i - 30)),
                    cy + s * math.sin(math.radians(60 * i - 30))) for i in range(6)]
            # Top cream rhombus
            d.polygon([(cx, cy), pts[4], pts[5], pts[0]], fill=(238, 234, 227))
            # Left warm grey rhombus
            d.polygon([(cx, cy), pts[2], pts[3], pts[4]], fill=(154, 148, 145))
            # Right dark slate rhombus
            d.polygon([(cx, cy), pts[0], pts[1], pts[2]], fill=(88, 87, 96))
            d.polygon(pts, outline=(242, 240, 236))
    img.save(os.path.join(OUT, "pillow_geometric.png"))


def make_desk_mat_topo():
    w, h = 1600, 800
    img = Image.new("RGB", (w, h), (18, 20, 26))
    d = ImageDraw.Draw(img)
    centers = [(310, 260, 270), (820, 480, 340), (1320, 240, 290), (610, 170, 220)]
    for ci, (cx, cy, max_r) in enumerate(centers):
        for ring in range(1, 11):
            r = (max_r / 10) * ring
            pts = []
            for step in range(96):
                a = (step / 96) * math.tau
                wob = math.sin(a * 3 + ci) * (r * 0.14) + math.cos(a * 5 + ring * 0.45) * (r * 0.07)
                pts.append((cx + math.cos(a) * (r + wob), cy + math.sin(a) * (r * 0.72 + wob * 0.7)))
            pts.append(pts[0])
            d.line(pts, fill=(138, 145, 162), width=2)
    img.save(os.path.join(OUT, "desk_mat_topo.png"))


def make_area_rug():
    size = 1024
    rng = random.Random(42)
    img = Image.new("RGB", (size, size), (186, 181, 174))
    ov = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    palette = [
        (118, 114, 115), (226, 220, 210), (156, 150, 144),
        (96, 94, 98), (236, 230, 220), (140, 134, 128),
    ]
    for _ in range(520):
        x = rng.randint(0, size)
        y = rng.randint(0, size)
        rx = rng.randint(24, 135)
        ry = rng.randint(18, 92)
        col = rng.choice(palette) + (rng.randint(60, 130),)
        od.ellipse([x - rx, y - ry, x + rx, y + ry], fill=col)
    ov = ov.filter(ImageFilter.GaussianBlur(26))
    img = Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")

    # Subtle woven fabric grain (organic speckle, no scanline banding!)
    px = img.load()
    for y in range(0, size, 2):
        for x in range(0, size, 2):
            n = rng.randint(-9, 9)
            r, g, b = px[x, y]
            px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))

    d = ImageDraw.Draw(img)
    d.rectangle([8, 8, size - 9, size - 9], outline=(136, 131, 126), width=12)
    img.save(os.path.join(OUT, "area_rug.png"))


if __name__ == "__main__":
    make_monitor_screen()
    make_macbook_screen()
    make_left_laptop_screen()
    make_phone_rec_screen()
    make_geometric_pillow()
    make_desk_mat_topo()
    make_area_rug()
    print("Generated all 7 studio textures in:", OUT)
