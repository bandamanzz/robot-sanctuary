"""
Phase 4 Robot Species Sprite Sheet Generators (+6 species -> ALL 40 species complete!).
Includes 4 Phenomenon Visitors (p02..p05) and 2 True Legendaries (l02..l03).
"""

from pathlib import Path
from PIL import Image
from palette import (
    CORAL_RED,
    CREAM,
    CREAM_SHADE,
    CRIMSON,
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


def draw_p02_storm_rod() -> Image.Image:
    """p02_storm_rod: 28x34 frame. Tall tripod Tesla-coil spire with 3-prong lightning rod & plasma rings."""
    fw, fh = 28, 34
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # 3-prong Golden lightning rod crown at top!
        vline(im, 13, 2, 10, GOLD_AMBER)
        line(im, 13, 6, 9, 3, LEMON_YELLOW)
        line(im, 13, 6, 17, 3, LEMON_YELLOW)
        if f in (1, 2):
            # Crackling Magenta-Gold plasma arcs around spire!
            px(im, 7, 4, WARM_MAGENTA)
            px(im, 19, 5, EYE_GOLD_BRIGHT)
            hline(im, 8, 18, 8, WARM_MAGENTA)
        # Alternating White & Vivid-Orange insulator coil rings!
        for idx, ry in enumerate(range(10, 22, 2)):
            col = WHITE_PURE if idx % 2 == 0 else VIVID_ORANGE
            hline(im, 10 - (idx % 2), 16 + (idx % 2), ry, col)
            hline(im, 10, 16, ry + 1, col)
        # Central core visor
        rect(im, 11, 15, 15, 17, DARK_VISOR)
        px(im, 13, 16, EYE_CYAN_BRIGHT if f != 3 else ORANGE_DARK)
        # Tall tripod strider legs
        s = 1 if f == 1 else 0
        line(im, 10, 22, 5, 30 - s, WHITE_PURE)
        vline(im, 13, 22, 30, VIVID_ORANGE)
        line(im, 16, 22, 21, 29 + s, WHITE_PURE)
        frames.append(im)
    return make_sheet(frames)


def draw_p03_mist_gondola() -> Image.Image:
    """p03_mist_gondola: 34x26 frame. Venetian Cream crescent gondola with tall Amber bow fog-lamp."""
    fw, fh = 34, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        bob = -1 if f in (1, 2) else 0
        # Sweeping crescent Cream-Ivory gondola hull
        hline(im, 5, 27, 17 + bob, CREAM)
        hline(im, 7, 25, 18 + bob, CREAM_SHADE)
        hline(im, 9, 23, 19 + bob, GOLD_AMBER)
        # Upturned stern (left) with Coral pennant
        line(im, 5, 17 + bob, 3, 11 + bob, WHITE_PURE)
        hline(im, 4, 6, 11 + bob, CORAL_RED)
        # Cabin canopy in center
        rect(im, 12, 12 + bob, 19, 16 + bob, WHITE_PURE)
        rect(im, 14, 13 + bob, 18, 15 + bob, DARK_VISOR)
        px(im, 16, 14 + bob, EYE_CYAN_BRIGHT)
        # Tall curved prow (right) dangling a blazing Amber fog-beacon!
        line(im, 26, 17 + bob, 29, 8 + bob, WHITE_PURE)
        hline(im, 27, 30, 8 + bob, GOLD_AMBER)
        ellipse(im, 30, 11 + bob, 2.2, 2.2, EYE_GOLD_BRIGHT if f != 3 else GOLD_DARK)
        # Side oar-fin stroke
        oar_x = 15 if f == 0 else (18 if f == 1 else 16)
        line(im, 16, 18 + bob, oar_x, 22 + bob, VIVID_ORANGE)
        frames.append(im)
    return make_sheet(frames)


def draw_p04_dawn_dewcatcher() -> Image.Image:
    """p04_dawn_dewcatcher: 28x24 frame. Rose-Peach & White crystalline luna-moth carrying a Gold dew vial."""
    fw, fh = 28, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Graceful wide moth wings (spread in 0/2, lifted in 1, folded in 3)
        if f == 3:
            ellipse(im, 13.5, 10, 4.0, 5.5, ROSE_PINK)
        else:
            span = 10 if f in (0, 2) else 7
            wy = 9 if f == 1 else 11
            ellipse(im, 13.5 - span * 0.55, wy, 5.0, 4.2, ROSE_PINK)
            ellipse(im, 13.5 + span * 0.55, wy, 5.0, 4.2, ROSE_PINK)
            ellipse(im, 13.5 - span * 0.5, wy - 1, 3.0, 2.2, WHITE_PURE)
            ellipse(im, 13.5 + span * 0.5, wy - 1, 3.0, 2.2, WHITE_PURE)
        # Slender White moth body & feathery Gold antennae
        rect(im, 12, 8, 15, 15, WHITE_PURE)
        px(im, 11, 6, GOLD_AMBER)
        px(im, 16, 6, GOLD_AMBER)
        px(im, 13, 9, EYE_CYAN_BRIGHT)
        px(im, 14, 9, EYE_CYAN_BRIGHT)
        # Hanging shimmering dewdrop ampoule below thorax!
        ellipse(im, 13.5, 18, 2.2, 2.6, EYE_GOLD_BRIGHT if f == 2 else LEMON_YELLOW)
        px(im, 13, 17, WHITE_PURE)
        frames.append(im)
    return make_sheet(frames)


def draw_p05_star_sweeper() -> Image.Image:
    """p05_star_sweeper: 26x26 frame. Starlight-White wheeled rover with Tangerine parabolic star-net."""
    fw, fh = 26, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Angled Tangerine-Gold parabolic star-catching net held aloft on left-top!
        sw = 2 if f == 2 else 0
        ring(im, 9 + sw, 8, 5.2, 3.4, VIVID_ORANGE)
        ellipse(im, 9 + sw, 8, 3.2, 3.2, LEMON_YELLOW if f == 2 else CREAM)
        if f == 2:
            px(im, 9 + sw, 8, WHITE_PURE)
        line(im, 12 + sw, 11, 14, 15, WHITE_PURE)
        # Crisp Starlight-White rover chassis
        rect(im, 10, 14, 19, 20, WHITE_PURE)
        hline(im, 10, 19, 14, GOLD_AMBER)
        # Angled sky-gazing visor!
        rect(im, 14, 15, 19, 17, DARK_VISOR)
        px(im, 16, 15, EYE_GOLD_BRIGHT)
        px(im, 18, 16, EYE_CYAN_BRIGHT)
        # Bouncy rover wheels
        ellipse(im, 11.5, 21, 2.0, 2.0, CORAL_RED)
        ellipse(im, 17.5, 21, 2.0, 2.0, CORAL_RED)
        frames.append(im)
    return make_sheet(frames)


def draw_l02_crystal_tuner() -> Image.Image:
    """l02_crystal_tuner: 48x48 frame. Legendary 6-wing Crimson-Coral & White tuning-fork seraph."""
    fw, fh = 48, 48
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        cx = 23.5
        bob = -1 if f in (1, 2) else 0
        # Giant Crown Golden Tuning-Fork Spire!
        vline(im, 20, 3 + bob, 13 + bob, GOLD_AMBER)
        vline(im, 27, 3 + bob, 13 + bob, GOLD_AMBER)
        hline(im, 20, 27, 13 + bob, GOLD_AMBER)
        if f in (1, 2):
            hline(im, 21, 26, 5 + bob, EYE_GOLD_BRIGHT)
        # 6 Symmetrical Crimson-Coral & Pure White harmonic wings!
        for tier_idx, wy in enumerate([16, 23, 30]):
            span = 16 - tier_idx * 3
            col = CRIMSON if tier_idx % 2 == 0 else WHITE_PURE
            hline(im, int(cx - 5 - span), int(cx - 5), wy + bob, col)
            hline(im, int(cx - 4 - span), int(cx - 5), wy + 1 + bob, GOLD_AMBER)
            hline(im, int(cx + 6), int(cx + 6 + span), wy + bob, col)
            hline(im, int(cx + 6), int(cx + 5 + span), wy + 1 + bob, GOLD_AMBER)
        # Central Porcelain-White geometric diamond prism chassis
        for dy in range(-10, 13):
            half = max(1, 6 - abs(dy) // 2)
            hline(im, int(cx - half), int(cx + half + 1), 25 + dy + bob, WHITE_PURE)
        # Radiant Golden-Ruby harmonic core
        ellipse(im, cx, 24 + bob, 3.6, 3.6, GOLD_AMBER)
        ellipse(im, cx, 24 + bob, 1.8, 1.8, EYE_GOLD_BRIGHT if f == 2 else CRIMSON)
        # 4 Orbiting floating golden resonator chimes!
        orb_shift = 2 if f % 2 == 1 else 0
        for ox, oy in [(8, 11 + orb_shift), (39, 11 + orb_shift), (10, 38 - orb_shift), (37, 38 - orb_shift)]:
            rect(im, ox, oy, ox + 1, oy + 3, LEMON_YELLOW)
        frames.append(im)
    return make_sheet(frames)


def draw_l03_primordial_warden() -> Image.Image:
    """l03_primordial_warden: 48x48 frame. Legendary flower-crowned Ivory & Terracotta ancient guardian."""
    fw, fh = 48, 48
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        bob = -1 if f == 1 else 0
        # Broad asymmetric Porcelain-Ivory & Terracotta-Gold ancient shoulders!
        rect(im, 8, 15 + bob, 39, 31 + bob, CREAM)
        rect(im, 6, 16 + bob, 14, 26 + bob, PEACH)
        rect(im, 33, 16 + bob, 41, 26 + bob, VIVID_ORANGE)
        hline(im, 10, 37, 22 + bob, VERMILION)
        # Blooming Coral & Gold ruin-flowers sprouting on left shoulder & crown!
        ellipse(im, 11, 12 + bob, 3.0, 2.5, CORAL_RED)
        px(im, 11, 12 + bob, EYE_GOLD_BRIGHT)
        ellipse(im, 16, 13 + bob, 2.2, 2.0, LEMON_YELLOW)
        # Rounded gentle ancient head with single warm Golden Cyclops lens!
        ellipse(im, 23.5, 11 + bob, 5.8, 5.2, WHITE_PURE)
        rect(im, 20, 9 + bob, 27, 13 + bob, DARK_VISOR)
        ellipse(im, 23.5, 11 + bob, 2.2, 2.0, EYE_GOLD_BRIGHT)
        # Long gentle caretaker arms — right hand cradling a glowing flower in Frame 2!
        rect(im, 7, 27 + bob, 12, 37, CREAM_SHADE)
        rect(im, 35, 26 + bob, 41, 35, CREAM)
        if f == 2:
            ellipse(im, 42, 24, 2.5, 2.5, EYE_RUBY_BRIGHT)
            px(im, 42, 24, EYE_GOLD_BRIGHT)
        # Sturdy ancient pillar legs
        s = 1 if f == 1 else 0
        rect(im, 15, 32, 21, 43 - s, CREAM_SHADE)
        rect(im, 26, 32, 32, 42 + s, CREAM_SHADE)
        hline(im, 14, 22, 43 - s, GOLD_AMBER)
        hline(im, 25, 33, 42 + s, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


PHASE4_GENERATORS = {
    "p02_storm_rod": draw_p02_storm_rod,
    "p03_mist_gondola": draw_p03_mist_gondola,
    "p04_dawn_dewcatcher": draw_p04_dawn_dewcatcher,
    "p05_star_sweeper": draw_p05_star_sweeper,
    "l02_crystal_tuner": draw_l02_crystal_tuner,
    "l03_primordial_warden": draw_l03_primordial_warden,
}


def generate_phase4_robots(robots_dir: Path) -> list[str]:
    robots_dir.mkdir(parents=True, exist_ok=True)
    generated: list[str] = []
    for species_id, fn in PHASE4_GENERATORS.items():
        sheet = fn()
        sheet.save(robots_dir / f"{species_id}.png")
        generated.append(species_id)
    return generated
