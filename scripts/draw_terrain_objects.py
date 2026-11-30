"""
Generates external PNG sheets for terrain tiles (16x16) and world objects (24x24).
Strictly adheres to low-saturation cool tones for ground tiles so warm/white robots stand out cleanly.
"""

from pathlib import Path
from PIL import Image
from palette import (
    MOSS_BASE,
    MOSS_DARK,
    MOSS_LIGHT,
    SLATE_BASE,
    SLATE_DARK,
    SLATE_LIGHT,
    SLATE_MORTAR,
    WATER_DEEP,
    WATER_MID,
    WATER_RIPPLE,
    WATER_SHALLOW,
    apply_dark_outline,
    ellipse,
    hline,
    line,
    new_canvas,
    px,
    rect,
    ring,
    vline,
)


def generate_tileset(out_path: Path) -> None:
    tw, th = 16, 16
    tiles: list[Image.Image] = []

    # 0: Stone A (calm slate cobblestone)
    t0 = new_canvas(tw, th)
    rect(t0, 0, 0, 15, 15, SLATE_BASE)
    hline(t0, 0, 15, 0, SLATE_MORTAR)
    hline(t0, 0, 15, 8, SLATE_MORTAR)
    vline(t0, 0, 0, 7, SLATE_MORTAR)
    vline(t0, 8, 8, 15, SLATE_MORTAR)
    px(t0, 3, 3, SLATE_LIGHT)
    px(t0, 11, 11, SLATE_LIGHT)
    px(t0, 13, 4, SLATE_DARK)
    tiles.append(t0)

    # 1: Stone B (subtle ruin flagstone)
    t1 = new_canvas(tw, th)
    rect(t1, 0, 0, 15, 15, SLATE_BASE)
    hline(t1, 0, 15, 15, SLATE_MORTAR)
    vline(t1, 15, 0, 15, SLATE_MORTAR)
    hline(t1, 3, 11, 7, SLATE_DARK)
    px(t1, 2, 2, SLATE_LIGHT)
    px(t1, 10, 12, SLATE_LIGHT)
    tiles.append(t1)

    # 2: Smooth Plaza Stone (around core & walkways)
    t2 = new_canvas(tw, th)
    rect(t2, 0, 0, 15, 15, (57, 65, 76, 255))
    hline(t2, 0, 15, 0, SLATE_DARK)
    vline(t2, 0, 0, 15, SLATE_DARK)
    px(t2, 4, 4, SLATE_LIGHT)
    px(t2, 11, 11, SLATE_DARK)
    tiles.append(t2)

    # 3: Dry Canal / Basin Bed (cool recessed slate when sluice closed)
    t3 = new_canvas(tw, th)
    rect(t3, 0, 0, 15, 15, (42, 50, 59, 255))
    hline(t3, 0, 15, 0, (35, 42, 50, 255))
    px(t3, 4, 6, (49, 58, 68, 255))
    px(t3, 5, 6, (49, 58, 68, 255))
    px(t3, 11, 11, (36, 43, 51, 255))
    px(t3, 9, 4, (50, 60, 69, 255))
    tiles.append(t3)

    # 4: Moss A (muted sage green)
    t4 = new_canvas(tw, th)
    rect(t4, 0, 0, 15, 15, MOSS_BASE)
    for mx, my in [(2, 3), (6, 2), (12, 5), (4, 11), (10, 13)]:
        px(t4, mx, my, MOSS_LIGHT)
    for mx, my in [(8, 7), (1, 13), (14, 10), (3, 7)]:
        px(t4, mx, my, MOSS_DARK)
    tiles.append(t4)

    # 5: Moss B (sage green with subtle stone edge & soft tuft)
    t5 = new_canvas(tw, th)
    rect(t5, 0, 0, 15, 15, MOSS_BASE)
    rect(t5, 5, 5, 6, 6, MOSS_LIGHT)
    rect(t5, 11, 9, 12, 10, MOSS_LIGHT)
    px(t5, 2, 10, SLATE_BASE)
    px(t5, 3, 10, SLATE_BASE)
    px(t5, 9, 3, MOSS_DARK)
    px(t5, 13, 14, MOSS_DARK)
    tiles.append(t5)

    # 6: Canal Water Frame 0 (deep teal-navy)
    t6 = new_canvas(tw, th)
    rect(t6, 0, 0, 15, 15, WATER_DEEP)
    hline(t6, 2, 6, 4, WATER_MID)
    hline(t6, 9, 13, 11, WATER_MID)
    hline(t6, 3, 5, 4, WATER_RIPPLE)
    hline(t6, 10, 11, 11, WATER_RIPPLE)
    tiles.append(t6)

    # 7: Canal Water Frame 1 (shifted subtle flow)
    t7 = new_canvas(tw, th)
    rect(t7, 0, 0, 15, 15, WATER_DEEP)
    hline(t7, 5, 9, 4, WATER_MID)
    hline(t7, 1, 5, 11, WATER_MID)
    hline(t7, 6, 8, 4, WATER_RIPPLE)
    hline(t7, 2, 3, 11, WATER_RIPPLE)
    tiles.append(t7)

    # 8: Shallow Basin Water Frame 0
    t8 = new_canvas(tw, th)
    rect(t8, 0, 0, 15, 15, WATER_MID)
    rect(t8, 1, 1, 14, 14, WATER_SHALLOW)
    hline(t8, 3, 6, 6, WATER_RIPPLE)
    hline(t8, 9, 11, 12, WATER_DEEP)
    tiles.append(t8)

    # 9: Shallow Basin Water Frame 1
    t9 = new_canvas(tw, th)
    rect(t9, 0, 0, 15, 15, WATER_MID)
    rect(t9, 1, 1, 14, 14, WATER_SHALLOW)
    hline(t9, 7, 10, 6, WATER_RIPPLE)
    hline(t9, 4, 6, 12, WATER_DEEP)
    tiles.append(t9)

    # 10: Stone Bridge Horizontal
    t10 = new_canvas(tw, th)
    rect(t10, 0, 0, 15, 15, (64, 73, 84, 255))
    rect(t10, 0, 0, 15, 2, (46, 54, 63, 255))
    rect(t10, 0, 13, 15, 15, (46, 54, 63, 255))
    hline(t10, 0, 15, 2, (74, 84, 96, 255))
    hline(t10, 0, 15, 13, (74, 84, 96, 255))
    vline(t10, 5, 3, 12, (54, 62, 72, 255))
    vline(t10, 11, 3, 12, (54, 62, 72, 255))
    tiles.append(t10)

    # 11: Stone Bridge Vertical
    t11 = new_canvas(tw, th)
    rect(t11, 0, 0, 15, 15, (64, 73, 84, 255))
    rect(t11, 0, 0, 2, 15, (46, 54, 63, 255))
    rect(t11, 13, 0, 15, 15, (46, 54, 63, 255))
    vline(t11, 2, 0, 15, (74, 84, 96, 255))
    vline(t11, 13, 0, 15, (74, 84, 96, 255))
    hline(t11, 3, 12, 5, (54, 62, 72, 255))
    hline(t11, 3, 12, 11, (54, 62, 72, 255))
    tiles.append(t11)

    # 12: Ruin Pillar (cool slate carved column)
    t12 = new_canvas(tw, th)
    rect(t12, 0, 0, 15, 15, SLATE_DARK)
    rect(t12, 2, 2, 13, 13, (66, 76, 88, 255))
    rect(t12, 4, 4, 11, 11, (75, 86, 99, 255))
    vline(t12, 6, 4, 11, (55, 64, 75, 255))
    vline(t12, 9, 4, 11, (55, 64, 75, 255))
    tiles.append(t12)

    # 13: Sluice Gate CLOSED (blocked cool iron-slate gate)
    t13 = new_canvas(tw, th)
    rect(t13, 0, 0, 15, 15, (38, 46, 55, 255))
    rect(t13, 1, 3, 14, 12, (68, 79, 92, 255))
    hline(t13, 1, 14, 5, (46, 54, 64, 255))
    hline(t13, 1, 14, 9, (46, 54, 64, 255))
    rect(t13, 6, 6, 9, 8, (148, 118, 88, 255))  # subtle muted bronze lock indicator
    tiles.append(t13)

    # 14: Sluice Gate OPEN (flowing teal channel through gate posts)
    t14 = new_canvas(tw, th)
    rect(t14, 0, 0, 15, 15, WATER_DEEP)
    rect(t14, 0, 0, 2, 15, (68, 79, 92, 255))
    rect(t14, 13, 0, 15, 15, (68, 79, 92, 255))
    vline(t14, 5, 1, 14, WATER_RIPPLE)
    vline(t14, 10, 2, 13, WATER_RIPPLE)
    px(t14, 1, 2, (112, 184, 196, 255))
    px(t14, 14, 2, (112, 184, 196, 255))
    tiles.append(t14)

    # 15: Ancient Core Sanctuary Tile
    t15 = new_canvas(tw, th)
    rect(t15, 0, 0, 15, 15, (48, 57, 68, 255))
    ring(t15, 7.5, 7.5, 6.2, 4.2, (70, 92, 108, 255))
    ellipse(t15, 7.5, 7.5, 3.0, 3.0, (98, 146, 166, 255))
    ellipse(t15, 7.5, 7.5, 1.5, 1.5, (156, 212, 224, 255))
    tiles.append(t15)

    sheet = new_canvas(tw * len(tiles), th)
    for i, t in enumerate(tiles):
        sheet.paste(t, (i * tw, 0))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)


def generate_objects(out_path: Path) -> None:
    ow, oh = 24, 24
    objs: list[Image.Image] = []

    # 0: Natural energy crystal (small warm-cyan/ivory shard)
    o0 = new_canvas(ow, oh)
    line(o0, 12, 7, 9, 16, (180, 238, 245, 255))
    line(o0, 12, 7, 15, 16, (130, 206, 224, 255))
    rect(o0, 10, 10, 14, 17, (162, 228, 240, 255))
    vline(o0, 11, 8, 16, (235, 252, 255, 255))
    objs.append(apply_dark_outline(o0))

    # 1: Player-dropped radiant energy crystal (warm golden-amber cluster)
    o1 = new_canvas(ow, oh)
    rect(o1, 10, 6, 14, 18, (255, 214, 74, 255))
    vline(o1, 12, 4, 18, (255, 246, 186, 255))
    rect(o1, 7, 11, 9, 18, (255, 176, 46, 255))
    rect(o1, 15, 10, 17, 18, (255, 176, 46, 255))
    objs.append(apply_dark_outline(o1))

    # 2: Ancient part - Gear (warm muted brass cog)
    o2 = new_canvas(ow, oh)
    ring(o2, 12, 13, 5.2, 2.2, (224, 182, 108, 255))
    for gx, gy in [(12, 7), (12, 19), (6, 13), (18, 13), (8, 9), (16, 17), (16, 9), (8, 17)]:
        rect(o2, gx - 1, gy - 1, gx, gy, (242, 206, 138, 255))
    objs.append(apply_dark_outline(o2))

    # 3: Ancient part - Carved Stone Block
    o3 = new_canvas(ow, oh)
    rect(o3, 7, 11, 17, 18, (186, 192, 202, 255))
    hline(o3, 7, 17, 11, (218, 224, 232, 255))
    hline(o3, 9, 15, 14, (132, 140, 152, 255))
    objs.append(apply_dark_outline(o3))

    # 4: Stone Tower stage 1 (2 stones)
    o4 = new_canvas(ow, oh)
    ellipse(o4, 12, 17, 5.5, 2.5, (176, 184, 194, 255))
    ellipse(o4, 12, 13, 4.0, 2.0, (202, 210, 220, 255))
    objs.append(apply_dark_outline(o4))

    # 5: Stone Tower stage 2 (4 stones)
    o5 = new_canvas(ow, oh)
    ellipse(o5, 12, 18, 6.0, 2.5, (168, 176, 186, 255))
    ellipse(o5, 12, 14, 4.8, 2.0, (192, 200, 210, 255))
    ellipse(o5, 12, 10.5, 3.5, 1.8, (212, 218, 226, 255))
    ellipse(o5, 12, 7.5, 2.3, 1.4, (232, 226, 212, 255))
    objs.append(apply_dark_outline(o5))

    # 6: Stone Tower stage 3 (complete cairn with warm top pebble)
    o6 = new_canvas(ow, oh)
    ellipse(o6, 12, 18.5, 6.2, 2.4, (168, 176, 186, 255))
    ellipse(o6, 12, 15, 5.0, 2.0, (192, 200, 210, 255))
    ellipse(o6, 12, 11.5, 3.8, 1.8, (212, 218, 226, 255))
    ellipse(o6, 12, 8.5, 2.6, 1.5, (236, 230, 218, 255))
    ellipse(o6, 12, 5.5, 1.6, 1.5, (255, 184, 77, 255))
    objs.append(apply_dark_outline(o6))

    # 7: Moss Ball (rolled by m01_moss_roller)
    o7 = new_canvas(ow, oh)
    ellipse(o7, 12, 14, 5.2, 5.0, (94, 136, 98, 255))
    ellipse(o7, 10.5, 12.5, 2.5, 2.2, (124, 168, 122, 255))
    px(o7, 14, 15, (70, 104, 74, 255))
    px(o7, 12, 11, (255, 214, 102, 255))
    objs.append(apply_dark_outline(o7))

    # 8: Glow Herb (planted by g02_flora_sower)
    o8 = new_canvas(ow, oh)
    vline(o8, 12, 11, 18, (88, 142, 118, 255))
    line(o8, 12, 15, 9, 12, (88, 142, 118, 255))
    line(o8, 12, 14, 15, 11, (88, 142, 118, 255))
    ellipse(o8, 12, 9.5, 2.0, 2.0, (255, 238, 148, 255))
    ellipse(o8, 8.5, 11.5, 1.5, 1.5, (176, 250, 232, 255))
    ellipse(o8, 15.5, 10.5, 1.5, 1.5, (255, 214, 128, 255))
    objs.append(apply_dark_outline(o8))

    # 9: Relic Crystal #1 - Astral Echo Crystal (l01_astral_observer)
    o9 = new_canvas(ow, oh)
    ring(o9, 12, 12, 7.0, 5.5, (255, 214, 74, 255))
    rect(o9, 10, 5, 14, 19, (248, 252, 255, 255))
    vline(o9, 12, 3, 20, (255, 232, 128, 255))
    px(o9, 12, 12, (255, 72, 104, 255))
    objs.append(apply_dark_outline(o9))

    # 10: Relic Crystal #2 - Harmonic Amber Crystal (l02_crystal_tuner)
    o10 = new_canvas(ow, oh)
    rect(o10, 9, 6, 15, 19, (255, 178, 36, 255))
    rect(o10, 6, 10, 8, 18, (255, 92, 118, 255))
    rect(o10, 16, 10, 18, 18, (255, 92, 118, 255))
    vline(o10, 12, 4, 18, (255, 245, 196, 255))
    objs.append(apply_dark_outline(o10))

    # 11: Relic Crystal #3 - Primordial Relic Crystal (l03_primordial_warden)
    o11 = new_canvas(ow, oh)
    rect(o11, 8, 8, 16, 19, (255, 242, 218, 255))
    rect(o11, 10, 5, 14, 16, (244, 122, 82, 255))
    ellipse(o11, 12, 5, 2.5, 2.0, (255, 222, 77, 255))
    hline(o11, 7, 17, 18, (106, 164, 124, 255))
    objs.append(apply_dark_outline(o11))

    # 12: Relic Crystal #4 - Phoenix Sun-Plume Crystal (l04_chrono_phoenix)
    o12 = new_canvas(ow, oh)
    line(o12, 12, 4, 7, 15, (255, 88, 64, 255))
    line(o12, 12, 4, 17, 15, (255, 88, 64, 255))
    rect(o12, 9, 8, 15, 18, (255, 162, 36, 255))
    vline(o12, 12, 3, 19, (255, 244, 168, 255))
    hline(o12, 8, 16, 18, (255, 252, 255, 255))
    objs.append(apply_dark_outline(o12))

    sheet = new_canvas(ow * len(objs), oh)
    for i, o in enumerate(objs):
        sheet.paste(o, (i * ow, 0))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)
