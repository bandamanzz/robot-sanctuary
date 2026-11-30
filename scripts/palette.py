"""
Palette definitions and pixel-art helper primitives for the Robot Sanctuary asset pipeline.
Enforces strict Figure-Ground separation:
- Ground (Terrain): Low-saturation cool slate, muted sage green, deep teal-navy.
- Figure (Robots): High-saturation warm colors & pure white, wrapped in a crisp dark outline.
"""

from PIL import Image

RGBA = tuple[int, int, int, int]

# Dark outline mandatory for all robots
OUTLINE: RGBA = (18, 15, 24, 255)
OUTLINE_SOFT: RGBA = (30, 26, 38, 255)

# High-contrast warm & white robot palettes
WHITE_PURE: RGBA = (252, 253, 255, 255)
WHITE_SHADE: RGBA = (214, 220, 232, 255)
CREAM: RGBA = (255, 245, 224, 255)
CREAM_SHADE: RGBA = (227, 206, 174, 255)

CORAL_RED: RGBA = (255, 75, 75, 255)
CORAL_DARK: RGBA = (204, 43, 52, 255)
VERMILION: RGBA = (255, 68, 46, 255)
VERMILION_DARK: RGBA = (196, 41, 26, 255)
CRIMSON: RGBA = (235, 45, 75, 255)
CRIMSON_DARK: RGBA = (176, 26, 52, 255)

LEMON_YELLOW: RGBA = (255, 224, 51, 255)
LEMON_SHADE: RGBA = (224, 176, 20, 255)
GOLD_AMBER: RGBA = (255, 183, 3, 255)
GOLD_DARK: RGBA = (204, 132, 0, 255)

VIVID_ORANGE: RGBA = (255, 130, 28, 255)
ORANGE_DARK: RGBA = (201, 86, 12, 255)
PEACH: RGBA = (255, 166, 128, 255)
PEACH_DARK: RGBA = (214, 116, 84, 255)

WARM_MAGENTA: RGBA = (255, 77, 148, 255)
MAGENTA_DARK: RGBA = (196, 41, 106, 255)
ROSE_PINK: RGBA = (255, 117, 143, 255)

# Glowing eye / core accents (bright at night too)
EYE_CYAN_BRIGHT: RGBA = (168, 255, 250, 255)
EYE_GOLD_BRIGHT: RGBA = (255, 243, 148, 255)
EYE_RUBY_BRIGHT: RGBA = (255, 92, 112, 255)
DARK_VISOR: RGBA = (36, 30, 46, 255)

# Low-saturation cool terrain palettes (Ground)
SLATE_BASE: RGBA = (54, 62, 72, 255)
SLATE_LIGHT: RGBA = (62, 71, 82, 255)
SLATE_DARK: RGBA = (45, 52, 61, 255)
SLATE_MORTAR: RGBA = (39, 45, 53, 255)

MOSS_BASE: RGBA = (58, 77, 68, 255)
MOSS_LIGHT: RGBA = (67, 89, 78, 255)
MOSS_DARK: RGBA = (48, 64, 57, 255)

WATER_DEEP: RGBA = (25, 44, 56, 255)
WATER_MID: RGBA = (31, 54, 69, 255)
WATER_RIPPLE: RGBA = (44, 74, 92, 255)
WATER_SHALLOW: RGBA = (36, 62, 77, 255)


def new_canvas(w: int, h: int) -> Image.Image:
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def px(img: Image.Image, x: int, y: int, color: RGBA) -> None:
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)


def rect(img: Image.Image, x0: int, y0: int, x1: int, y1: int, color: RGBA) -> None:
    for y in range(min(y0, y1), max(y0, y1) + 1):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            px(img, x, y, color)


def hline(img: Image.Image, x0: int, x1: int, y: int, color: RGBA) -> None:
    for x in range(min(x0, x1), max(x0, x1) + 1):
        px(img, x, y, color)


def vline(img: Image.Image, x: int, y0: int, y1: int, color: RGBA) -> None:
    for y in range(min(y0, y1), max(y0, y1) + 1):
        px(img, x, y, color)


def line(img: Image.Image, x0: int, y0: int, x1: int, y1: int, color: RGBA) -> None:
    dx = abs(x1 - x0)
    dy = -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx + dy
    x, y = x0, y0
    while True:
        px(img, x, y, color)
        if x == x1 and y == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x += sx
        if e2 <= dx:
            err += dx
            y += sy


def ellipse(img: Image.Image, cx: float, cy: float, rx: float, ry: float, color: RGBA) -> None:
    if rx <= 0 or ry <= 0:
        return
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            nx = (x - cx) / rx
            ny = (y - cy) / ry
            if nx * nx + ny * ny <= 1.0:
                px(img, x, y, color)


def ring(img: Image.Image, cx: float, cy: float, r_outer: float, r_inner: float, color: RGBA) -> None:
    for y in range(int(cy - r_outer - 1), int(cy + r_outer + 2)):
        for x in range(int(cx - r_outer - 1), int(cx + r_outer + 2)):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if r_inner * r_inner <= d2 <= r_outer * r_outer:
                px(img, x, y, color)


def apply_dark_outline(frame: Image.Image, outline_color: RGBA = OUTLINE) -> Image.Image:
    """Wraps all opaque pixel clusters in a crisp 1px dark outline without clipping interior pixels."""
    w, h = frame.size
    out = frame.copy()
    src = frame.load()
    dst = out.load()
    assert src is not None and dst is not None
    neighbors = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in neighbors:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 128:
                        dst[x, y] = outline_color
                        break
    return out


def make_sheet(frames: list[Image.Image], outline: bool = True) -> Image.Image:
    """Packs animation frames horizontally into a sprite sheet PNG."""
    assert len(frames) > 0
    fw, fh = frames[0].size
    sheet = new_canvas(fw * len(frames), fh)
    for idx, f in enumerate(frames):
        processed = apply_dark_outline(f) if outline else f
        sheet.paste(processed, (idx * fw, 0))
    return sheet
