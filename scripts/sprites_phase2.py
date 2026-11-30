"""
Phase 2 Robot Species Sprite Sheet Generators (+12 species -> 20 total).
Includes 6 Tiny Swarm species (t03..t08) and 6 Medium Worker/Symbiont species (m04..m09).
Every species has a bespoke pixel silhouette, distinct warm/white color palette, and 4 animation frames.
"""

from pathlib import Path
from PIL import Image
from palette import (
    CORAL_DARK,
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
    MAGENTA_DARK,
    ORANGE_DARK,
    PEACH,
    PEACH_DARK,
    ROSE_PINK,
    VERMILION,
    VERMILION_DARK,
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


def draw_t03_lumen_firefly() -> Image.Image:
    """t03_lumen_firefly: 14x14 frame. Cream-winged micro-firefly with glowing Amber lantern abdomen."""
    fw, fh = 14, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        by = 7 if f != 3 else 8
        # Glowing tail bulb (left-bottom)
        glow_col = EYE_GOLD_BRIGHT if f in (0, 2) else GOLD_AMBER
        ellipse(im, 4.5, by + 1, 2.4, 2.0, glow_col if f != 3 else GOLD_DARK)
        # Thorax & head (right)
        rect(im, 7, by - 1, 10, by + 1, CORAL_RED)
        px(im, 9, by, WHITE_PURE)
        # Translucent Cream wings flapping on top
        if f in (0, 2):
            line(im, 6, by - 1, 4, by - 4, CREAM)
            line(im, 7, by - 1, 8, by - 4, WHITE_PURE)
        elif f == 1:
            hline(im, 4, 8, by - 2, CREAM)
        else:
            hline(im, 5, 8, by - 1, CREAM_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_t04_crumb_sweeper() -> Image.Image:
    """t04_crumb_sweeper: 14x14 frame. Flat D-wedge Coral-Red micro-sweeper with White front dust scoop."""
    fw, fh = 14, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Rounded rear Coral-Red shell
        rect(im, 2, 6, 9, 10, CORAL_RED)
        hline(im, 3, 8, 5, CORAL_RED)
        hline(im, 2, 9, 10, CORAL_DARK)
        # Top status dot & visor
        px(im, 5, 6, LEMON_YELLOW if f == 2 else WHITE_PURE)
        px(im, 8, 7, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        # White front dustpan scoop & rotating whisker brush (right side)
        rect(im, 10, 8, 11, 10, WHITE_PURE)
        if f % 2 == 0 and f != 3:
            px(im, 12, 9, GOLD_AMBER)
            px(im, 11, 11, WHITE_SHADE)
        elif f == 1:
            px(im, 12, 10, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


def draw_t05_spring_flea() -> Image.Image:
    """t05_spring_flea: 14x16 frame. Vertical Tangerine capsule on coiled White spring foot with V-ears."""
    fw, fh = 14, 16
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Squash & stretch across hop cycle
        top_y = 3 if f in (1, 2) else 5
        # Rabbit-like sensor ears
        px(im, 5, top_y - 1, WHITE_PURE)
        px(im, 8, top_y - 1, WHITE_PURE)
        # Capsule head/body
        rect(im, 5, top_y, 8, top_y + 4, VIVID_ORANGE)
        hline(im, 5, 8, top_y + 4, ORANGE_DARK)
        px(im, 7, top_y + 1, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        # Coiled spring leg underneath
        if f in (1, 2):
            # Extended spring in mid-leap
            px(im, 6, top_y + 5, WHITE_PURE)
            px(im, 7, top_y + 6, WHITE_SHADE)
            px(im, 6, top_y + 7, WHITE_PURE)
            hline(im, 5, 8, top_y + 8, LEMON_YELLOW)
        else:
            # Compressed spring
            hline(im, 5, 8, top_y + 5, WHITE_PURE)
            hline(im, 5, 8, top_y + 6, LEMON_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_t06_pill_roller() -> Image.Image:
    """t06_pill_roller: 14x14 frame. Segmented Rose-Magenta isopod that curls into a striped sphere."""
    fw, fh = 14, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        if f in (2, 3):
            # Curled up into a neat striped ball!
            ellipse(im, 6.5, 7.5, 4.0, 4.0, WARM_MAGENTA)
            line(im, 4, 6, 9, 9, CREAM if f == 2 else MAGENTA_DARK)
            px(im, 6, 5, WHITE_PURE)
            if f == 2:
                px(im, 8, 8, EYE_GOLD_BRIGHT)
        else:
            # Walking segmented dome
            ellipse(im, 6.5, 8, 4.8, 3.0, WARM_MAGENTA)
            vline(im, 5, 6, 9, CREAM)
            vline(im, 8, 6, 9, CREAM)
            hline(im, 3, 10, 10, MAGENTA_DARK)
            px(im, 10, 8, EYE_CYAN_BRIGHT)
            shift = 0 if f == 0 else 1
            px(im, 4 + shift, 11, WHITE_SHADE)
            px(im, 8 - shift, 11, WHITE_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_t07_spore_puff() -> Image.Image:
    """t07_spore_puff: 14x16 frame. Snow-White dandelion parachute carrying a Warm Peach seed-pod."""
    fw, fh = 14, 16
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        sway = -1 if f == 1 else (1 if f == 2 else 0)
        # Fluffy White parachute crown
        hline(im, 3 + sway, 10 + sway, 3, WHITE_PURE)
        hline(im, 2 + sway, 11 + sway, 4, WHITE_PURE)
        px(im, 4 + sway, 2, WHITE_PURE)
        px(im, 9 + sway, 2, WHITE_PURE)
        # Thin tether stem
        vline(im, 6 + sway, 5, 8, CREAM_SHADE)
        # Warm Peach seed-bulb body
        rect(im, 5, 9, 8, 12, PEACH)
        hline(im, 5, 8, 12, PEACH_DARK)
        px(im, 7, 10, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        if f == 2:
            px(im, 6, 13, LEMON_YELLOW)
        frames.append(im)
    return make_sheet(frames)


def draw_t08_spark_mite() -> Image.Image:
    """t08_spark_mite: 14x14 frame. Diamond Marigold-Yellow static mite with twin Crimson prongs."""
    fw, fh = 14, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Twin Crimson tuning prongs on top
        vline(im, 5, 3, 5, CRIMSON)
        vline(im, 8, 3, 5, CRIMSON)
        if f in (1, 2):
            hline(im, 6, 7, 3, EYE_GOLD_BRIGHT)  # electric arc between prongs!
        # Diamond-shaped yellow body
        hline(im, 5, 8, 6, LEMON_YELLOW)
        rect(im, 4, 7, 9, 9, LEMON_YELLOW)
        hline(im, 5, 8, 10, GOLD_AMBER)
        px(im, 6, 8, DARK_VISOR)
        px(im, 8, 8, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        # Tiny corner feet
        if f != 3:
            s = 0 if f % 2 == 0 else 1
            px(im, 4, 11 - s, WHITE_PURE)
            px(im, 9, 10 + s, WHITE_PURE)
        frames.append(im)
    return make_sheet(frames)


def draw_m04_canal_wheel() -> Image.Image:
    """m04_canal_wheel: 26x24 frame. Burnt-Orange crab walker straddling a large Lemon-Yellow paddlewheel."""
    fw, fh = 26, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        cx, cy = 12.5, 11.5
        # Central spinning Lemon-Yellow waterwheel
        ring(im, cx, cy, 7.2, 4.8, LEMON_YELLOW)
        if f % 2 == 0:
            vline(im, 12, 4, 19, GOLD_AMBER)
            hline(im, 5, 20, 11, GOLD_AMBER)
        else:
            line(im, 7, 6, 18, 17, GOLD_AMBER)
            line(im, 18, 6, 7, 17, GOLD_AMBER)
        # Side Burnt-Orange amphibious crab pods holding the axle
        rect(im, 3, 10, 8, 15, VIVID_ORANGE)
        rect(im, 17, 10, 22, 15, VIVID_ORANGE)
        hline(im, 3, 8, 10, WHITE_PURE)
        hline(im, 17, 22, 10, WHITE_PURE)
        # Front visor on right pod
        rect(im, 19, 11, 22, 13, DARK_VISOR)
        px(im, 21, 12, EYE_CYAN_BRIGHT if f != 3 else ORANGE_DARK)
        # Center axle hub
        rect(im, 11, 10, 14, 13, WHITE_PURE)
        px(im, 12, 11, CORAL_RED if f == 2 else GOLD_DARK)
        # Crab stabilizer legs
        step = 1 if f == 1 else 0
        vline(im, 5, 16, 19 + step, ORANGE_DARK)
        vline(im, 20, 16, 20 - step, ORANGE_DARK)
        frames.append(im)
    return make_sheet(frames)


def draw_m05_mend_wrench() -> Image.Image:
    """m05_mend_wrench: 26x24 frame. Cream spiral shell mechanic on treads with oversized Red wrench arm."""
    fw, fh = 26, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Coiled Cream-White hermit-shell workshop on back (left)
        ellipse(im, 9.5, 12.5, 6.0, 5.5, CREAM)
        ring(im, 9.5, 12.5, 3.5, 2.0, GOLD_AMBER)
        # Cab & visor (mid-right)
        rect(im, 13, 10, 18, 16, WHITE_PURE)
        rect(im, 15, 11, 18, 13, DARK_VISOR)
        px(im, 17, 12, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        # Tracked caterpillar base
        rect(im, 5, 17, 18, 20, DARK_VISOR)
        for tx in (7, 11, 15):
            px(im, tx + (f % 2), 18, CREAM_SHADE)
        # Oversized Vermilion-Red C-wrench arm on front!
        wy = 8 if f == 2 else 11
        line(im, 18, 14, 21, wy + 1, VERMILION)
        # C-shaped spanner jaws
        vline(im, 21, wy - 1, wy + 3, VERMILION)
        hline(im, 21, 23, wy - 1, WHITE_PURE)
        hline(im, 21, 23, wy + 3, WHITE_PURE)
        if f == 2:
            px(im, 23, wy + 1, EYE_GOLD_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_m06_prism_basker() -> Image.Image:
    """m06_prism_basker: 26x26 frame. 4-legged walker crowned with unfolding Golden-Amber solar petals."""
    fw, fh = 26, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        if f == 3:
            # Closed night bud
            ellipse(im, 12.5, 11, 4.5, 5.5, GOLD_DARK)
            vline(im, 12, 6, 15, CREAM)
        else:
            # Open blooming octagonal solar petals!
            span = 8 if f == 2 else 6
            # 4 diagonal/cardinal golden petals
            ellipse(im, 12.5 - span * 0.55, 10, 3.5, 2.6, GOLD_AMBER)
            ellipse(im, 12.5 + span * 0.55, 10, 3.5, 2.6, GOLD_AMBER)
            ellipse(im, 12.5, 10 - span * 0.45, 3.2, 2.5, LEMON_YELLOW)
            # Radiant Pure White prism center
            ellipse(im, 12.5, 10.5, 3.2, 3.0, WHITE_PURE)
            px(im, 12, 10, EYE_CYAN_BRIGHT if f == 2 else CORAL_RED)
        # Stem & quadruped base
        rect(im, 9, 14, 16, 18, WHITE_PURE)
        rect(im, 10, 15, 15, 17, DARK_VISOR)
        px(im, 11, 16, EYE_GOLD_BRIGHT)
        px(im, 14, 16, EYE_GOLD_BRIGHT)
        s = 1 if f == 1 else 0
        vline(im, 8, 18, 22 - s, CORAL_RED)
        vline(im, 11, 18, 21 + s, CORAL_DARK)
        vline(im, 14, 18, 22 - s, CORAL_DARK)
        vline(im, 17, 18, 21 + s, CORAL_RED)
        frames.append(im)
    return make_sheet(frames)


def draw_m07_water_pitcher() -> Image.Image:
    """m07_water_pitcher: 24x26 frame. Coral-Pink ceramic watering-pot bot with Ivory spout & rear handle."""
    fw, fh = 24, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        tilt = 1 if f == 2 else 0
        # Rear loop handle (left)
        ring(im, 6.5, 13, 3.2, 1.8, CREAM)
        # Plump Coral-Pink pitcher belly
        ellipse(im, 11.5, 14, 5.2, 6.0, ROSE_PINK)
        hline(im, 8, 15, 9, WHITE_PURE)  # ceramic rim
        # Long pouring spout on right
        line(im, 16, 14, 20, 10 + tilt * 2, WHITE_PURE)
        line(im, 16, 15, 20, 11 + tilt * 2, CREAM_SHADE)
        if f == 2:
            # Water droplets sprinkling from spout!
            px(im, 21, 14, EYE_CYAN_BRIGHT)
            px(im, 22, 17, EYE_CYAN_BRIGHT)
        # Eyes on belly
        rect(im, 10, 12, 15, 14, DARK_VISOR)
        if f != 3:
            px(im, 11, 13, EYE_GOLD_BRIGHT)
            px(im, 14, 13, EYE_GOLD_BRIGHT)
        # Waddling duck-feet
        step = 1 if f == 1 else 0
        rect(im, 9, 20, 11, 22 - step, GOLD_AMBER)
        rect(im, 13, 20, 15, 21 + step, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


def draw_m08_lantern_guide() -> Image.Image:
    """m08_lantern_guide: 24x28 frame. Slender White arched crook-neck biped dangling a glowing Orange lantern."""
    fw, fh = 24, 28
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Tall slender White body (left-center)
        rect(im, 7, 11, 12, 20, WHITE_PURE)
        vline(im, 7, 12, 19, WHITE_SHADE)
        # Arched shepherd-crook neck curving up and over to the right!
        vline(im, 9, 4, 10, WHITE_PURE)
        hline(im, 9, 17, 4, WHITE_PURE)
        vline(im, 17, 4, 7, WHITE_SHADE)
        # Swinging glowing paper-lantern orb hanging at x=17
        lx = 17 + (1 if f == 1 else (-1 if f == 2 else 0))
        ellipse(im, lx, 11, 3.2, 3.8, VIVID_ORANGE if f != 3 else ORANGE_DARK)
        hline(im, lx - 2, lx + 2, 11, EYE_GOLD_BRIGHT if f != 3 else GOLD_DARK)
        hline(im, lx - 2, lx + 2, 8, DARK_VISOR)
        # Gentle visor eye on torso
        rect(im, 9, 13, 12, 15, DARK_VISOR)
        px(im, 11, 14, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        # Slender stilt legs
        if f != 3:
            s = 1 if f == 1 else 0
            vline(im, 8, 21, 25 - s, WHITE_SHADE)
            vline(im, 11, 21, 24 + s, WHITE_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_m09_stone_carver() -> Image.Image:
    """m09_stone_carver: 24x24 frame. Terracotta-Red hunched owl-scholar with Gold monocle & stylus."""
    fw, fh = 24, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Owl-like Terracotta mantle & ear-tufts
        ellipse(im, 11.5, 13.5, 5.8, 5.5, VERMILION)
        px(im, 7, 7, GOLD_AMBER)
        px(im, 16, 7, GOLD_AMBER)
        # White scholar bib
        rect(im, 9, 14, 14, 18, CREAM)
        # Asymmetric oversized Golden Monocle eye on right!
        ring(im, 14, 11, 2.8, 1.4, LEMON_YELLOW)
        px(im, 14, 11, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        px(im, 9, 11, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        # Precision chisel arm tapping forward in Frame 2
        cx_end = 20 if f == 2 else 18
        line(im, 15, 15, cx_end, 16, WHITE_PURE)
        if f == 2:
            px(im, 21, 15, EYE_GOLD_BRIGHT)
        # Short talons
        s = 1 if f == 1 else 0
        hline(im, 8, 10, 20 - s, GOLD_AMBER)
        hline(im, 13, 15, 19 + s, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


PHASE2_GENERATORS = {
    "t03_lumen_firefly": draw_t03_lumen_firefly,
    "t04_crumb_sweeper": draw_t04_crumb_sweeper,
    "t05_spring_flea": draw_t05_spring_flea,
    "t06_pill_roller": draw_t06_pill_roller,
    "t07_spore_puff": draw_t07_spore_puff,
    "t08_spark_mite": draw_t08_spark_mite,
    "m04_canal_wheel": draw_m04_canal_wheel,
    "m05_mend_wrench": draw_m05_mend_wrench,
    "m06_prism_basker": draw_m06_prism_basker,
    "m07_water_pitcher": draw_m07_water_pitcher,
    "m08_lantern_guide": draw_m08_lantern_guide,
    "m09_stone_carver": draw_m09_stone_carver,
}


def generate_phase2_robots(robots_dir: Path) -> list[str]:
    robots_dir.mkdir(parents=True, exist_ok=True)
    generated: list[str] = []
    for species_id, fn in PHASE2_GENERATORS.items():
        sheet = fn()
        sheet.save(robots_dir / f"{species_id}.png")
        generated.append(species_id)
    return generated
