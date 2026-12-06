#!/usr/bin/env python3
# Draw Road Ready's icon (a road going into the distance under a night sky)
# at every size the web, iPhone and Android need. Pure Python, no extras.
import os, struct, zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def color_at(x, y):
    # x and y run from 0 to 1, top left to bottom right.
    sky_top, sky_low = (16, 20, 28), (38, 52, 84)
    if y < 0.45:
        t = y / 0.45
        return tuple(int(a + (b - a) * t) for a, b in zip(sky_top, sky_low))
    # The road narrows toward the horizon at y = 0.45.
    t = (y - 0.45) / 0.55
    half = 0.04 + 0.42 * t
    dx = abs(x - 0.5)
    if dx > half:
        return (34, 86, 52)                      # grass
    if dx > half * 0.93:
        return (245, 247, 250)                   # white edge lines
    # Yellow dashes down the middle, longer as they get closer.
    if dx < half * 0.06 and int((t ** 0.5) * 9) % 2 == 0:
        return (255, 210, 63)
    return (60, 64, 72)                          # asphalt


def png(size, path):
    rows = []
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            row += bytes(color_at((px + 0.5) / size, (py + 0.5) / size))
        rows.append(bytes(row))
    raw = zlib.compress(b"".join(rows), 9)

    def chunk(kind, data):
        c = struct.pack(">I", len(data)) + kind + data
        return c + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    head = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", raw) + chunk(b"IEND", b""))


for s in (180, 192, 512):
    png(s, os.path.join(ROOT, "web", "icons", "icon-%d.png" % s))
for name, s in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
    png(s, os.path.join(ROOT, "android", "res", "mipmap-" + name, "ic_launcher.png"))
print("Icons made.")
