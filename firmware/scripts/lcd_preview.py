"""Render LCD CTest captures, including the power settings and warning."""
from pathlib import Path
from struct import pack, iter_unpack
import zlib

root = Path(__file__).resolve().parents[1]
folder = root / "build/gcc/lcd_test"


def frame(name, prefix):
    raw = (folder / f"{prefix}lcd-{name}.rgb565").read_bytes()
    assert len(raw) == 240 * 240 * 2
    data = bytearray()
    for (p,) in iter_unpack(">H", raw):
        data.extend(((p >> 11) * 255 // 31, ((p >> 5) & 63) * 255 // 63,
                     (p & 31) * 255 // 31))
    return data


def chunk(kind, data):
    return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind+data))


def render(prefix, target, rows):
    scanlines = bytearray()
    gap = b"\x03\x09\x10"
    width, height = len(rows[0])*252-12, len(rows)*252-12
    for names in rows:
        captures = [frame(name, prefix) for name in names]
        assert len({bytes(f) for f in captures}) == len(rows[0])
        if scanlines:
            scanlines.extend((b"\0"+gap*width)*12)
        for y in range(240):
            scanlines.append(0)
            scanlines.extend((gap*12).join(f[y*720:(y+1)*720] for f in captures))
    header = pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    (root / target).write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(scanlines)) + chunk(b"IEND", b""))


for prefix, target in (("zh-", "lcd-preview-zh.png"), ("", "lcd-preview.png")):
    render(prefix, target, [("fix", "trend", "diag"), ("audio", "manual", "warning")])
render("zh-", "lcd-sleep.png", [("manual", "timeout", "warning")])
