"""
Expansion Pack (Phase 5) Robot Species Sprite Sheet Generators (+12 species -> 52 total!).
Includes:
- 3 Tiny species: t11_prism_snail, t12_leaf_glider, t13_magnet_twins
- 3 Medium species: m15_sand_hourglass, m16_origami_crane, m17_alchemy_pot
- 3 Large species: g09_sun_chariot, g10_reef_manta, g11_labyrinth_sphinx
- 2 Phenomenon species: p06_aurora_jelly, p07_pollen_dancer
- 1 True Legendary species: l04_chrono_phoenix
Every single species has a bespoke pixel silhouette, high-contrast warm/white palette, and 4 frames.
"""

from pathlib import Path
from PIL import Image
from palette import (
    CORAL_DARK,
    CORAL_RED,
    CREAM,
    CREAM_SHADE,
    CRIMSON,
    CRIMSON_DARK,
    DARK_VISOR,
    EYE_CYAN_BRIGHT,
    EYE_GOLD_BRIGHT,
    EYE_RUBY_BRIGHT,
    GOLD_AMBER,
    GOLD_DARK,
    LEMON_SHADE,
    LEMON_YELLOW,
    ORANGE_DARK,
    PEACH,
    PEACH_DARK,
    ROSE_PINK,
    VERMILION,
    VIVID_ORANGE,
    WARM_MAGENTA,
    WHITE_PURE,
    WHITE_SHADE,
    ellipse,
    hline,
    line,
    make_sheet,
    new_canvas,
    px,
    rect,
    ring,
    vline,
)


def draw_t11_prism_snail() -> Image.Image:
    """t11_prism_snail: 16x14 frame. Spiral White & Magenta nautilus shell with Coral foot & eye-stalks."""
    fw, fh = 16, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Spiral shell on back
        ellipse(im, 7, 7.5, 4.2, 3.8, WHITE_PURE)
        ring(im, 7, 7.5, 2.6, 1.3, WARM_MAGENTA)
        px(im, 7, 7, GOLD_AMBER)
        if f != 3:
            # Extended Coral snail foot & twin eye-stalks (right)
            stretch = 1 if f == 1 else 0
            hline(im, 3, 12 + stretch, 11, CORAL_RED)
            hline(im, 10, 12 + stretch, 10, PEACH)
            vline(im, 12, 7, 9, CREAM)
            px(im, 12, 6, EYE_CYAN_BRIGHT if f == 2 else EYE_GOLD_BRIGHT)
            px(im, 10, 7, EYE_GOLD_BRIGHT)
        else:
            # Retracted inside shell!
            hline(im, 5, 9, 11, CORAL_DARK)
        frames.append(im)
    return make_sheet(frames)


def draw_t12_leaf_glider() -> Image.Image:
    """t12_leaf_glider: 16x14 frame. Apricot-Orange flying-squirrel glider with Cream wing-membranes."""
    fw, fh = 16, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        if f in (1, 2):
            # Outstretched diamond glider wings!
            line(im, 3, 7, 8, 4, CREAM)
            line(im, 3, 8, 8, 11, CREAM)
            line(im, 8, 4, 13, 7, CREAM)
            line(im, 8, 11, 13, 8, CREAM)
            rect(im, 5, 6, 11, 9, VIVID_ORANGE)
            px(im, 11, 7, EYE_GOLD_BRIGHT)
            hline(im, 2, 4, 7, CORAL_RED)  # rudder tail
        else:
            # Perched upright squirrel posture
            rect(im, 7, 6, 10, 10, VIVID_ORANGE)
            line(im, 6, 10, 4, 6, CREAM)  # fluffy curled tail
            line(im, 5, 10, 4, 7, PEACH)
            px(im, 9, 7, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
            px(im, 8, 5, WHITE_PURE)
        frames.append(im)
    return make_sheet(frames)


def draw_t13_magnet_twins() -> Image.Image:
    """t13_magnet_twins: 16x14 frame. U-shaped horseshoe magnet bot (Red N-pole + White-Gold S-pole)."""
    fw, fh = 16, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        tilt = -1 if f == 1 else 0
        # U-magnet arch: upper arm Red (N), lower arm White (S), left curve Gold
        hline(im, 5, 11, 5 + tilt, VERMILION)
        hline(im, 5, 11, 6 + tilt, VERMILION)
        hline(im, 10, 12, 5 + tilt, WHITE_PURE)  # silver pole tip
        hline(im, 5, 11, 9 + tilt, WHITE_PURE)
        hline(im, 5, 11, 10 + tilt, CREAM_SHADE)
        hline(im, 10, 12, 10 + tilt, GOLD_AMBER)  # gold pole tip
        rect(im, 4, 6 + tilt, 6, 9 + tilt, GOLD_AMBER)
        px(im, 6, 7 + tilt, EYE_CYAN_BRIGHT)
        if f == 2:
            vline(im, 13, 6, 9, EYE_GOLD_BRIGHT)  # magnetic spark arc!
        frames.append(im)
    return make_sheet(frames)


def draw_m15_sand_hourglass() -> Image.Image:
    """m15_sand_hourglass: 24x28 frame. Twin-bulb glass hourglass framed in Gold & Coral pillars."""
    fw, fh = 24, 28
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Top & Bottom Golden end-plates
        rect(im, 6, 4, 17, 6, GOLD_AMBER)
        rect(im, 6, 20, 17, 22, GOLD_AMBER)
        # Side Coral pillars
        vline(im, 7, 6, 20, CORAL_RED)
        vline(im, 16, 6, 20, CORAL_RED)
        # Upper & Lower White-Glass Hourglass triangles!
        for dy in range(0, 6):
            w = 4 - dy // 2
            hline(im, 11 - w, 12 + w, 7 + dy, WHITE_PURE if dy < 3 else LEMON_YELLOW)
            hline(im, 11 - w, 12 + w, 19 - dy, LEMON_YELLOW if dy < 3 else WHITE_PURE)
        # Trickling golden sand stream in center waist
        if f in (0, 2):
            vline(im, 11, 12, 15, EYE_GOLD_BRIGHT)
        # Visor eyes on upper crown
        px(im, 10, 5, EYE_CYAN_BRIGHT)
        px(im, 13, 5, EYE_CYAN_BRIGHT)
        # Short walking feet
        s = 1 if f == 1 else 0
        rect(im, 8, 23, 10, 25 - s, WHITE_SHADE)
        rect(im, 13, 23, 15, 24 + s, WHITE_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_m16_origami_crane() -> Image.Image:
    """m16_origami_crane: 26x24 frame. Crisp geometric folded Origami Crane in Pure White & Vermilion."""
    fw, fh = 26, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Geometric triangular body
        for dx in range(-6, 7):
            h = max(1, 4 - abs(dx) // 2)
            vline(im, 12 + dx, 13 - h, 13 + h, WHITE_PURE)
        # Pointed origami tail (left-up) & folded crane neck/beak (right-up)
        line(im, 6, 13, 3, 7, VERMILION)
        line(im, 7, 13, 4, 8, WHITE_PURE)
        line(im, 17, 13, 21, 7, WHITE_PURE)
        hline(im, 21, 23, 7, GOLD_AMBER)  # crane beak!
        px(im, 20, 8, EYE_CYAN_BRIGHT)
        # Sweeping triangular origami wings (up in 0/2, down in 1)
        if f != 1:
            for wy in range(4, 12):
                span = max(1, (wy - 3))
                hline(im, 12 - span, 12 + span, wy, VERMILION if wy < 7 else WHITE_PURE)
        else:
            for wy in range(13, 20):
                span = max(1, 8 - (wy - 12))
                hline(im, 12 - span, 12 + span, wy, VERMILION if wy > 16 else WHITE_SHADE)
        if f == 2:
            ellipse(im, 12, 16, 2.0, 2.0, EYE_GOLD_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_m17_alchemy_pot() -> Image.Image:
    """m17_alchemy_pot: 26x26 frame. Plump Golden-Amber alchemist cauldron with bubbling Rose-Pink foam."""
    fw, fh = 26, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Bubbling Rose-Pink & Bright Gold potion froth at top mouth!
        hline(im, 8, 17, 7, ROSE_PINK)
        if f in (1, 2):
            ellipse(im, 10, 5, 1.8, 1.8, EYE_GOLD_BRIGHT)
            ellipse(im, 15, 6, 1.5, 1.5, WARM_MAGENTA)
        # Wide cauldron lip & side ring-handles
        rect(im, 6, 8, 19, 10, WHITE_PURE)
        ring(im, 5, 13, 2.2, 1.0, LEMON_YELLOW)
        ring(im, 20, 13, 2.2, 1.0, LEMON_YELLOW)
        # Round Amber-Orange cauldron belly
        ellipse(im, 12.5, 14.5, 6.5, 5.5, VIVID_ORANGE)
        hline(im, 8, 17, 18, ORANGE_DARK)
        # Cute alchemist rune eyes
        rect(im, 9, 12, 16, 14, DARK_VISOR)
        px(im, 10, 13, EYE_GOLD_BRIGHT if f != 3 else ORANGE_DARK)
        px(im, 15, 13, EYE_GOLD_BRIGHT if f != 3 else ORANGE_DARK)
        # 4 stubby cauldron feet
        s = 1 if f == 1 else 0
        rect(im, 8, 20, 10, 22 - s, GOLD_AMBER)
        rect(im, 15, 20, 17, 21 + s, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


def draw_g09_sun_chariot() -> Image.Image:
    """g09_sun_chariot: 46x40 frame. Magnificent Golden-Orange & White wheeled chariot bearing a radiant Sun Disc."""
    fw, fh = 46, 40
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Blazing 8-ray Solar Disc held high above chariot back!
        cx, cy = 20, 13
        for ang_dx, ang_dy in [(-9, 0), (9, 0), (0, -9), (0, 9), (-6, -6), (6, -6), (-6, 6), (6, 6)]:
            line(im, cx, cy, cx + ang_dx, cy + ang_dy, LEMON_YELLOW if f != 2 else EYE_GOLD_BRIGHT)
        ellipse(im, cx, cy, 5.5, 5.5, VIVID_ORANGE)
        ellipse(im, cx, cy, 3.2, 3.2, EYE_GOLD_BRIGHT)
        # Pure White & Vermilion Greek-style chariot hull
        rect(im, 9, 20, 34, 29, WHITE_PURE)
        hline(im, 9, 34, 20, GOLD_AMBER)
        hline(im, 10, 33, 25, VERMILION)
        # Curved armoured prow & visor on right
        rect(im, 33, 16, 40, 28, WHITE_PURE)
        rect(im, 36, 18, 40, 21, DARK_VISOR)
        hline(im, 37, 39, 19, EYE_CYAN_BRIGHT)
        # Twin large spoked Golden chariot wheels!
        for wx in (15, 31):
            ring(im, wx, 31, 5.2, 3.2, GOLD_AMBER)
            if f % 2 == 0:
                vline(im, wx, 26, 36, WHITE_PURE)
                hline(im, wx - 5, wx + 5, 31, WHITE_PURE)
            else:
                line(im, wx - 3, 28, wx + 3, 34, WHITE_PURE)
                line(im, wx + 3, 28, wx - 3, 34, WHITE_PURE)
        frames.append(im)
    return make_sheet(frames)


def draw_g10_reef_manta() -> Image.Image:
    """g10_reef_manta: 48x38 frame. Sweeping Coral-Rose & Alabaster-White hovering sky-manta ray."""
    fw, fh = 48, 38
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        flap = -2 if f == 1 else (2 if f == 2 else 0)
        # Long golden streaming tail-ribbon on left
        hline(im, 3, 14, 19, GOLD_AMBER)
        px(im, 3, 19 + (1 if f == 1 else 0), EYE_GOLD_BRIGHT)
        # Wide diamond manta wings!
        for dx in range(-12, 13):
            span = max(1, 13 - abs(dx))
            wy_shift = int(flap * (abs(dx) / 12))
            vline(im, 25 + dx, 19 - span + wy_shift, 19 + span + wy_shift, WHITE_PURE)
            if span > 4:
                vline(im, 25 + dx, 19 - span + 2 + wy_shift, 19 + span - 2 + wy_shift, ROSE_PINK)
        # Central dorsal spine & cephalic horn-fins on right bow
        hline(im, 16, 35, 19, GOLD_AMBER)
        line(im, 36, 16, 42, 14, WHITE_PURE)
        line(im, 36, 22, 42, 24, WHITE_PURE)
        px(im, 37, 17, EYE_CYAN_BRIGHT)
        px(im, 37, 21, EYE_CYAN_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_g11_labyrinth_sphinx() -> Image.Image:
    """g11_labyrinth_sphinx: 46x40 frame. Noble Cream-White & Crimson-Gold mechanical lion-sphinx."""
    fw, fh = 46, 40
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Seated/striding lion body in Cream-White & Gold armor
        rect(im, 10, 19, 32, 31, CREAM)
        hline(im, 11, 31, 22, GOLD_AMBER)
        # Curled tail with golden tip on left
        line(im, 10, 26, 6, 19, CORAL_RED)
        ellipse(im, 6, 18, 1.8, 1.8, LEMON_YELLOW)
        # Striped Crimson- & Gold Pharaoh Nemes headdress on right-top!
        rect(im, 27, 8, 38, 21, GOLD_AMBER)
        for hy in (10, 14, 18):
            hline(im, 27, 38, hy, CRIMSON)
        # Noble face & glowing Cyan eyes
        rect(im, 31, 11, 38, 16, WHITE_PURE)
        rect(im, 33, 12, 38, 14, DARK_VISOR)
        px(im, 35, 13, EYE_CYAN_BRIGHT)
        px(im, 37, 13, EYE_CYAN_BRIGHT)
        if f == 2:
            ellipse(im, 35, 7, 2.0, 2.0, EYE_GOLD_BRIGHT)  # brow uraeus gem!
        # Outstretched front lion paws (right) & rear paws
        s = 1 if f == 1 else 0
        rect(im, 30, 29, 41, 33 - s, WHITE_PURE)
        rect(im, 11, 30, 18, 33 + s, CREAM_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_p06_aurora_jelly() -> Image.Image:
    """p06_aurora_jelly: 28x32 frame. Floating Rose, Lemon-Gold & White bell jellyfish with luminous ribbons."""
    fw, fh = 28, 32
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        pulse = -1 if f in (1, 2) else 0
        # Scalloped luminous bell dome
        ellipse(im, 13.5, 11 + pulse, 8.5 + pulse, 6.5 - pulse, ROSE_PINK)
        ellipse(im, 13.5, 9 + pulse, 5.5, 3.5, WHITE_PURE)
        hline(im, 6, 21, 14 + pulse, LEMON_YELLOW)
        # Glowing core eyes inside bell
        px(im, 11, 12 + pulse, EYE_CYAN_BRIGHT)
        px(im, 16, 12 + pulse, EYE_CYAN_BRIGHT)
        # Trailing wavy aurora tentacles!
        sway = 1 if f % 2 == 1 else -1
        for tx, col in [(8, WHITE_PURE), (11, LEMON_YELLOW), (15, WARM_MAGENTA), (18, WHITE_PURE)]:
            line(im, tx, 16, tx + sway * 2, 23, col)
            line(im, tx + sway * 2, 23, tx - sway, 28, col)
        frames.append(im)
    return make_sheet(frames)


def draw_p07_pollen_dancer() -> Image.Image:
    """p07_pollen_dancer: 26x28 frame. Twirling Peach-Coral & White flower-skirt top automaton."""
    fw, fh = 26, 28
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Flower-bud crown antenna
        ellipse(im, 12.5, 5, 2.2, 2.0, LEMON_YELLOW)
        vline(im, 12, 7, 9, WHITE_PURE)
        # Slender White upper torso & visor
        rect(im, 10, 9, 15, 14, WHITE_PURE)
        px(im, 11, 11, EYE_GOLD_BRIGHT)
        px(im, 14, 11, EYE_GOLD_BRIGHT)
        # Wide spinning flower-petal tutu skirt!
        skirt_w = 9 if f in (0, 2) else 7
        for dy in range(0, 6):
            w = int(2 + (skirt_w - 2) * (dy / 5))
            col = CORAL_RED if dy < 4 else LEMON_YELLOW
            hline(im, 12 - w, 13 + w, 14 + dy, col)
        # Single spinning ballet point-foot!
        vline(im, 12 + (f % 2), 20, 24, WHITE_PURE)
        if f == 2:
            px(im, 4, 14, EYE_GOLD_BRIGHT)
            px(im, 21, 13, EYE_GOLD_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_l04_chrono_phoenix() -> Image.Image:
    """l04_chrono_phoenix: 48x48 frame. Legendary Vermilion, Blazing Gold & White mechanical Sun-Phoenix."""
    fw, fh = 48, 48
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        lift = -2 if f in (1, 2) else 0
        # Three sweeping tail-plume ribbons trailing bottom-left!
        for ty_off, col in [(-3, GOLD_AMBER), (1, VERMILION), (5, LEMON_YELLOW)]:
            line(im, 19, 27, 6, 34 + ty_off - lift, col)
            ellipse(im, 6, 34 + ty_off - lift, 1.8, 1.8, EYE_GOLD_BRIGHT)
        # Grand outspread feathered wings (top-left & top-right V-sweep!)
        for i in range(1, 17):
            # Left rear wing
            vline(im, 22 - i, 19 - i // 2 + lift, 25 - i // 3 + lift, VERMILION if i < 11 else GOLD_AMBER)
            px(im, 22 - i, 19 - i // 2 + lift, WHITE_PURE)
            # Right forward wing
            vline(im, 25 + i, 18 - i // 2 + lift, 24 - i // 3 + lift, VERMILION if i < 11 else LEMON_YELLOW)
            px(im, 25 + i, 18 - i // 2 + lift, WHITE_PURE)
        # Pure Alabaster-White & Gold armored bird chest
        ellipse(im, 24, 24, 5.5, 6.5, WHITE_PURE)
        ellipse(im, 24, 24, 2.8, 3.2, GOLD_AMBER)
        px(im, 24, 24, EYE_RUBY_BRIGHT if f != 2 else EYE_GOLD_BRIGHT)
        # Crowned phoenix head & golden crest (top-center-right)
        ellipse(im, 26, 14, 3.8, 3.5, WHITE_PURE)
        line(im, 25, 11, 21, 5, GOLD_AMBER)
        line(im, 27, 11, 25, 4, LEMON_YELLOW)
        hline(im, 29, 32, 14, GOLD_AMBER)  # golden beak
        px(im, 28, 13, EYE_CYAN_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


PHASE5_GENERATORS = {
    "t11_prism_snail": draw_t11_prism_snail,
    "t12_leaf_glider": draw_t12_leaf_glider,
    "t13_magnet_twins": draw_t13_magnet_twins,
    "m15_sand_hourglass": draw_m15_sand_hourglass,
    "m16_origami_crane": draw_m16_origami_crane,
    "m17_alchemy_pot": draw_m17_alchemy_pot,
    "g09_sun_chariot": draw_g09_sun_chariot,
    "g10_reef_manta": draw_g10_reef_manta,
    "g11_labyrinth_sphinx": draw_g11_labyrinth_sphinx,
    "p06_aurora_jelly": draw_p06_aurora_jelly,
    "p07_pollen_dancer": draw_p07_pollen_dancer,
    "l04_chrono_phoenix": draw_l04_chrono_phoenix,
}


def generate_phase5_robots(robots_dir: Path) -> list[str]:
    robots_dir.mkdir(parents=True, exist_ok=True)
    generated: list[str] = []
    for species_id, fn in PHASE5_GENERATORS.items():
        sheet = fn()
        sheet.save(robots_dir / f"{species_id}.png")
        generated.append(species_id)
    return generated
