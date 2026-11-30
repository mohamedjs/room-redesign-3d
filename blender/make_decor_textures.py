#!/usr/bin/env python3
"""Generate crisp gallery poster art, neon studio sign, and wood-slat textures for wall decor renders."""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = "/var/www/html/motion-graphic/blender-room-redesign/textures"
os.makedirs(OUT, exist_ok=True)


def load_font(size):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def make_poster_1():
    """Minimalist Geometric Warm Gold & Navy Bauhaus/Arch Art Poster."""
    w, h = 800, 1000
    img = Image.new("RGB", (w, h), (242, 238, 230))  # Warm mat board
    d = ImageDraw.Draw(img)

    # Inner artwork frame area
    ax0, ay0, ax1, ay1 = 80, 95, 720, 905
    d.rectangle([ax0, ay0, ax1, ay1], fill=(18, 24, 42))

    # Bauhaus arch & sun
    d.pieslice([150, 200, 650, 700], start=180, end=360, fill=(216, 152, 62))
    d.rectangle([150, 450, 650, 820], fill=(34, 48, 86))
    d.ellipse([260, 290, 540, 570], fill=(238, 226, 204))
    # Minimalist horizon lines
    for y in range(600, 790, 28):
        d.rectangle([190, y, 610, y + 8], fill=(216, 152, 62))

    img.save(os.path.join(OUT, "poster_arch.png"))


def make_poster_2():
    """Minimalist Abstract Blue & Cream Topography / Line Art Poster."""
    w, h = 800, 1000
    img = Image.new("RGB", (w, h), (242, 238, 230))
    d = ImageDraw.Draw(img)

    ax0, ay0, ax1, ay1 = 80, 95, 720, 905
    d.rectangle([ax0, ay0, ax1, ay1], fill=(232, 227, 218))

    # Deep navy circle & sweeping golden/blue waves
    d.ellipse([200, 190, 600, 590], fill=(32, 62, 138))
    d.ellipse([320, 310, 640, 630], fill=(224, 168, 84))
    for i in range(9):
        y_base = 640 + i * 24
        pts = [(ax0 + 30 + x, y_base + int(math.sin(x * 0.018 + i * 0.5) * 14)) for x in range(0, 581, 15)]
        d.line(pts, fill=(22, 30, 52), width=4)

    img.save(os.path.join(OUT, "poster_waves.png"))


def make_poster_3():
    """Minimalist Dark Tech Studio / Monogram Poster ('CREATE // BUILD')."""
    w, h = 800, 1000
    img = Image.new("RGB", (w, h), (242, 238, 230))
    d = ImageDraw.Draw(img)

    ax0, ay0, ax1, ay1 = 80, 95, 720, 905
    d.rectangle([ax0, ay0, ax1, ay1], fill=(16, 19, 28))

    # Subtle grid
    for gx in range(ax0 + 60, ax1, 80):
        d.line([(gx, ay0), (gx, ay1)], fill=(30, 36, 52), width=2)
    for gy in range(ay0 + 60, ay1, 80):
        d.line([(ax0, gy), (ax1, gy)], fill=(30, 36, 52), width=2)

    # Accent code brackets & play triangle
    f_big = load_font(118)
    f_sub = load_font(42)
    d.text((165, 290), "< / >", font=f_big, fill=(92, 146, 255))
    d.rounded_rectangle([180, 480, 620, 560], radius=16, fill=(235, 164, 64))
    d.text((228, 495), "STUDIO", font=f_sub, fill=(16, 19, 28))
    d.text((205, 620), "CREATE · SHIP", font=f_sub, fill=(215, 224, 245))

    img.save(os.path.join(OUT, "poster_studio.png"))


def make_neon_sign_texture():
    """Crisp backlit acrylic/neon studio sign texture ('STUDIO < / >')."""
    w, h = 1024, 320
    img = Image.new("RGB", (w, h), (8, 10, 18))
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)

    f_main = load_font(120)
    # Outer border neon tube
    gd.rounded_rectangle([24, 24, w - 24, h - 24], radius=38, outline=(40, 140, 255, 255), width=14)
    # Text
    gd.text((115, 92), "</>", font=f_main, fill=(255, 188, 72, 255))
    gd.text((355, 92), "STUDIO", font=f_main, fill=(95, 180, 255, 255))

    glow_blur = glow.filter(ImageFilter.GaussianBlur(14))
    base = Image.alpha_composite(img.convert("RGBA"), glow_blur)

    # Crisp bright white-core tube on top
    d = ImageDraw.Draw(base)
    d.rounded_rectangle([24, 24, w - 24, h - 24], radius=38, outline=(185, 225, 255, 255), width=6)
    d.text((115, 92), "</>", font=f_main, fill=(255, 232, 170, 255))
    d.text((355, 92), "STUDIO", font=f_main, fill=(225, 242, 255, 255))

    base.convert("RGB").save(os.path.join(OUT, "neon_sign.png"))


def make_leaf_variegated():
    """Rich green botanical leaf texture for hanging shelf plants."""
    w, h = 256, 256
    img = Image.new("RGB", (w, h), (34, 96, 44))
    d = ImageDraw.Draw(img)
    d.line([(128, 0), (128, 256)], fill=(66, 142, 68), width=6)
    for y in range(40, 220, 34):
        d.line([(128, y), (32, y + 40)], fill=(54, 128, 58), width=3)
        d.line([(128, y), (224, y + 40)], fill=(54, 128, 58), width=3)
    img.save(os.path.join(OUT, "green_leaf.png"))


if __name__ == "__main__":
    make_poster_1()
    make_poster_2()
    make_poster_3()
    make_neon_sign_texture()
    make_leaf_variegated()
    print("Generated all wall decor textures in:", OUT)
