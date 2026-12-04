"""Generate the two synthetic, photo-like sample images shipped in app/samples/.

They are SYNTHETIC (no camera or licensed photos were available): a receipt and a printed page, each drawn flat,
then perspective-warped onto a textured desk with a lighting gradient, a soft shadow, blur and sensor noise.
Ground-truth corners (TL, TR, BR, BL in image pixels) are written to tests/fixtures/samples.json.

Run from the repo root:  python3 -I tests/tools/make-samples.py
Deterministic (fixed seeds), so re-running reproduces the same files.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_DIR = os.path.join(ROOT, 'app', 'samples')
LABELS = os.path.join(ROOT, 'tests', 'fixtures', 'samples.json')


def font(size):
    for name in ('DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default(size=size)


def mono(size):
    for name in ('DejaVuSansMono.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return font(size)


def make_receipt():
    w, h = 520, 1300
    img = Image.new('RGB', (w, h), (246, 244, 236))
    d = ImageDraw.Draw(img)
    f_big, f = mono(40), mono(26)
    y = 50
    d.text((w // 2, y), 'CORNER CAFE', font=f_big, fill=(25, 25, 25), anchor='mt'); y += 70
    for line in ('12 Market Street', 'Tel 555-0142', '2026-11-28  09:41'):
        d.text((w // 2, y), line, font=f, fill=(40, 40, 40), anchor='mt'); y += 38
    y += 20; d.line((30, y, w - 30, y), fill=(60, 60, 60), width=2); y += 30
    items = [('Flat white', '3.80'), ('Croissant', '2.90'), ('Orange juice', '3.20'), ('Bagel + cream', '4.10'),
             ('Espresso x2', '5.00'), ('Muffin', '2.60'), ('Water', '1.50')]
    for name, price in items:
        d.text((40, y), name, font=f, fill=(30, 30, 30)); d.text((w - 40 - d.textlength(price, font=f), y), price, font=f, fill=(30, 30, 30)); y += 44
    y += 10; d.line((30, y, w - 30, y), fill=(60, 60, 60), width=2); y += 30
    for name, price in (('Subtotal', '23.10'), ('Tax 8%', '1.85'), ('TOTAL', '24.95')):
        d.text((40, y), name, font=f, fill=(20, 20, 20)); d.text((w - 40 - d.textlength(price, font=f), y), price, font=f, fill=(20, 20, 20)); y += 44
    y += 30
    d.text((w // 2, y), 'Thank you!', font=f_big, fill=(25, 25, 25), anchor='mt'); y += 80
    # barcode
    rng = np.random.default_rng(3)
    x = 60
    while x < w - 60:
        bw = int(rng.integers(2, 7)); d.rectangle((x, y, x + bw, y + 90), fill=(20, 20, 20)); x += bw + int(rng.integers(2, 6))
    return img


def make_page():
    w, h = 850, 1100  # US Letter proportions
    img = Image.new('RGB', (w, h), (250, 250, 248))
    d = ImageDraw.Draw(img)
    d.text((70, 70), 'Lab Report 3: Edge Detection', font=font(40), fill=(15, 15, 15))
    d.text((70, 130), 'Computer Vision, Fall term', font=font(24), fill=(70, 70, 70))
    rng = np.random.default_rng(5)
    y = 200
    f = font(20)
    words = ('image gradient threshold contour edge pixel kernel blur sigma canny hysteresis corner warp homography '
             'matrix point line page scan result method value').split()
    for para in range(4):
        for _ in range(int(rng.integers(4, 6))):
            line = ''
            for i in rng.integers(0, len(words), 14):
                nxt = (line + ' ' + words[int(i)]).strip()
                if d.textlength(nxt, font=f) > 700 * float(rng.uniform(0.75, 1.0)):
                    break
                line = nxt
            d.text((70, y), line, font=f, fill=(30, 30, 30)); y += 30
        y += 22
        if para == 2:
            d.rectangle((70, y, 780, y + 150), outline=(40, 40, 40), width=2)
            pts = [(90 + i * 34, y + 130 - int(100 * abs(np.sin(i / 3)))) for i in range(20)]
            d.line(pts, fill=(20, 60, 160), width=3); y += 175
    d.text((w // 2, h - 60), '- 3 -', font=f, fill=(60, 60, 60), anchor='mt')
    return img


def desk(W, H, kind, seed):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    if kind == 'wood':
        grain = np.sin((yy * 0.035 + 6 * np.sin(xx * 0.004)) + rng.normal(0, 0.5, (H, W)).astype(np.float32) * 0.15)
        base = np.stack([118 + 22 * grain, 78 + 15 * grain, 48 + 10 * grain], -1)
    else:  # dark fabric
        weave = (np.sin(xx * 0.9) * np.sin(yy * 0.9)) * 6
        base = np.stack([70 + weave, 74 + weave, 82 + weave], -1)
    base += rng.normal(0, 4, (H, W, 1))
    return base


def perspective_coeffs(dst_pts, src_pts):
    # coefficients for PIL Image.transform(PERSPECTIVE): maps OUTPUT (dst) -> INPUT (src)
    A, b = [], []
    for (x, y), (u, v) in zip(dst_pts, src_pts):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    return np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()


def compose(doc, W, H, corners, kind, seed, light_dir):
    rng = np.random.default_rng(seed)
    bg = desk(W, H, kind, seed)
    dw, dh = doc.size
    coeffs = perspective_coeffs(corners, [(0, 0), (dw, 0), (dw, dh), (0, dh)])
    warped = np.asarray(doc.transform((W, H), Image.PERSPECTIVE, coeffs, Image.BICUBIC), np.float32)
    mask_img = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask_img).polygon([tuple(p) for p in corners], fill=255)
    # soft drop shadow under the paper
    shadow = np.asarray(mask_img.filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
    shadow = np.roll(shadow, (10, 8), (0, 1))
    bg = bg * (1 - 0.45 * shadow[..., None])
    mask = np.asarray(mask_img.filter(ImageFilter.GaussianBlur(1.2)), np.float32)[..., None] / 255
    out = bg * (1 - mask) + warped * mask
    # uneven light: linear gradient + a soft vignette
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    gx, gy = light_dir
    grad = 1.08 - 0.32 * ((xx / W) * gx + (yy / H) * gy)
    vign = 1 - 0.18 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    out = out * (grad * vign)[..., None] * np.array([1.0, 0.98, 0.93])  # warm indoor light
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    arr = np.asarray(img, np.float32) + rng.normal(0, 3.5, (H, W, 3))
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def main():
    os.makedirs(OUT_DIR, exist_ok=True); os.makedirs(os.path.dirname(LABELS), exist_ok=True)
    specs = {
        'receipt.jpg': dict(doc=make_receipt(), W=1600, H=1200, kind='wood', seed=11, light=(1.0, 0.4),
                            corners=[(630, 135), (975, 158), (915, 1090), (545, 1060)]),
        'page.jpg': dict(doc=make_page(), W=1600, H=1200, kind='fabric', seed=21, light=(0.3, 1.0),
                         corners=[(420, 150), (1170, 105), (1250, 1080), (360, 1110)]),
    }
    labels = {'_note': 'Synthetic sample photos made by tests/tools/make-samples.py. Corners are TL, TR, BR, BL in pixels.'}
    for name, s in specs.items():
        img = compose(s['doc'], s['W'], s['H'], s['corners'], s['kind'], s['seed'], s['light'])
        img.save(os.path.join(OUT_DIR, name), 'JPEG', quality=86, optimize=True)
        labels[name] = {'size': [s['W'], s['H']], 'corners': [list(p) for p in s['corners']],
                        'aspect': s['doc'].size[0] / s['doc'].size[1]}
        print(name, os.path.getsize(os.path.join(OUT_DIR, name)), 'bytes')
    with open(LABELS, 'w') as fh:
        json.dump(labels, fh, indent=2)
    return 0


if __name__ == '__main__':
    sys.exit(main())
