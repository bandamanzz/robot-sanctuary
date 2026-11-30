"""
Phase 1 Robot Species Sprite Sheet Generators (8 distinct species across all 5 ecological tiers).
Each species generates an independent 4-frame horizontal PNG sheet in public/assets/robots/<species_id>.png.
Frame 0: Idle / Move A
Frame 1: Move B
Frame 2: Work / Special Action
Frame 3: Rest / Dormant / Alternate State
"""

from pathlib import Path
from PIL import Image
from palette import (
    CORAL_DARK,
    CORAL_RED,
    CREAM,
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
    VERMILION,
    VERMILION_DARK,
    VIVID_ORANGE,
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


def draw_t01_march_ant() -> Image.Image:
    """t01_march_ant: 14x14 frame. Horizontal 3-segment ant in Pure White + Vermilion stripe."""
    fw, fh = 14, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        by = 7 if f != 3 else 8
        # Abdomen (left), thorax (mid), head (right)
        rect(im, 2, by - 1, 5, by + 1, VERMILION)
        hline(im, 3, 4, by - 1, WHITE_PURE)
        rect(im, 6, by, 7, by + 1, WHITE_SHADE)
        rect(im, 8, by - 2, 11, by + 1, WHITE_PURE)
        # Eye
        px(im, 10, by - 1, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        # Antennae
        if f == 2:
            px(im, 11, by - 3, GOLD_AMBER)
            px(im, 12, by - 4, EYE_GOLD_BRIGHT)
        elif f != 3:
            px(im, 11, by - 3, CORAL_RED)
            px(im, 9, by - 3, CORAL_RED)
        # 6 tiny legs
        if f != 3:
            shift = 0 if f % 2 == 0 else 1
            px(im, 3 + shift, by + 2, WHITE_SHADE)
            px(im, 6, by + 2, WHITE_SHADE)
            px(im, 9 - shift, by + 2, WHITE_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_t02_strider_skater() -> Image.Image:
    """t02_strider_skater: 16x14 frame. X-shaped hydro-skater in Lemon Yellow + Vivid Orange."""
    fw, fh = 16, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        spread = 4 if f in (0, 2) else (3 if f == 1 else 2)
        cx, cy = 7, 7
        # 4 diagonal outriggers
        line(im, cx - 1, cy, cx - spread - 1, cy - 3, VIVID_ORANGE)
        line(im, cx + 2, cy, cx + spread + 2, cy - 3, VIVID_ORANGE)
        line(im, cx - 1, cy + 1, cx - spread - 1, cy + 4, VIVID_ORANGE)
        line(im, cx + 2, cy + 1, cx + spread + 2, cy + 4, VIVID_ORANGE)
        # Float pads at tips
        for tx, ty in [
            (cx - spread - 1, cy - 3),
            (cx + spread + 2, cy - 3),
            (cx - spread - 1, cy + 4),
            (cx + spread + 2, cy + 4),
        ]:
            px(im, tx, ty, WHITE_PURE)
        # Central lemon pod
        rect(im, cx - 1, cy - 2, cx + 2, cy + 1, LEMON_YELLOW)
        hline(im, cx - 1, cx + 2, cy + 1, LEMON_SHADE)
        px(im, cx, cy - 1, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        px(im, cx + 1, cy - 1, EYE_CYAN_BRIGHT if f == 2 else LEMON_YELLOW)
        frames.append(im)
    return make_sheet(frames)


def draw_m01_moss_roller() -> Image.Image:
    """m01_moss_roller: 26x24 frame. Horned scarab beetle in Vermilion-Orange + White push-horns."""
    fw, fh = 26, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        tilt = 1 if f == 2 else 0
        # Domed scarab shell
        ellipse(im, 11, 13 + tilt, 6.5, 5.2, VERMILION)
        ellipse(im, 10, 11.5 + tilt, 4.5, 3.0, VIVID_ORANGE)
        hline(im, 6, 16, 16 + tilt, VERMILION_DARK)
        # White stripe on shell
        vline(im, 9, 9 + tilt, 15 + tilt, WHITE_PURE)
        # Head & bulldozer front horns (facing right)
        rect(im, 16, 11 + tilt, 19, 16 + tilt, DARK_VISOR)
        px(im, 18, 12 + tilt, EYE_GOLD_BRIGHT if f != 3 else VERMILION_DARK)
        # White twin pusher horns
        if f == 2:
            line(im, 19, 12, 23, 10, WHITE_PURE)
            line(im, 19, 16, 23, 17, WHITE_PURE)
            # Small moss ball preview in push action
            ellipse(im, 22, 13.5, 2.0, 2.0, (116, 168, 118, 255))
        else:
            line(im, 19, 11 + tilt, 22, 9 + tilt, WHITE_PURE)
            line(im, 19, 15 + tilt, 22, 16 + tilt, WHITE_SHADE)
        # Sturdy beetle legs
        if f != 3:
            off = 1 if f == 1 else 0
            for lx in (7 + off, 11, 15 - off):
                vline(im, lx, 17, 20, WHITE_SHADE)
                px(im, lx + 1, 20, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


def draw_m02_cairn_builder() -> Image.Image:
    """m02_cairn_builder: 24x26 frame. Boxy Construction Yellow mason with overhead Coral crane clamps."""
    fw, fh = 24, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        by = 13 if f != 3 else 15
        # Boxy body
        rect(im, 7, by - 3, 16, by + 5, LEMON_YELLOW)
        rect(im, 7, by + 3, 16, by + 5, LEMON_SHADE)
        # Flat carry-tray head top
        hline(im, 6, 17, by - 4, WHITE_PURE)
        # Visor window with dual eyes
        rect(im, 9, by - 2, 15, by, DARK_VISOR)
        if f != 3:
            px(im, 10, by - 1, EYE_CYAN_BRIGHT)
            px(im, 14, by - 1, EYE_CYAN_BRIGHT)
        # Chest hazard stripe
        hline(im, 8, 15, by + 2, CORAL_RED)
        # Articulated twin crane arms
        if f == 2:
            # Raised high holding stone block
            vline(im, 6, by - 9, by, CORAL_RED)
            vline(im, 17, by - 9, by, CORAL_RED)
            rect(im, 9, by - 9, 14, by - 6, WHITE_SHADE)
        elif f != 3:
            arm_y = by - 5 if f == 0 else by - 6
            vline(im, 5, arm_y, by + 1, CORAL_RED)
            vline(im, 18, arm_y, by + 1, CORAL_RED)
            hline(im, 5, 7, arm_y, WHITE_PURE)
            hline(im, 16, 18, arm_y, WHITE_PURE)
        # Biped treads/feet
        if f != 3:
            ly = 21 if f == 0 else 20
            ry = 20 if f == 0 else 21
            rect(im, 8, by + 6, 10, ly, DARK_VISOR)
            rect(im, 13, by + 6, 15, ry, DARK_VISOR)
        frames.append(im)
    return make_sheet(frames)


def draw_m03_pulse_charger() -> Image.Image:
    """m03_pulse_charger: 24x26 frame. Porcelain White bell-nurse with Crimson heart & Gold halo."""
    fw, fh = 24, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        bob = -1 if f in (1, 2) else (1 if f == 3 else 0)
        # Floating golden induction ring above head
        halo_r = 5.5 if f == 2 else 4.2
        ring(im, 11.5, 6 + bob, halo_r, halo_r - 1.4, GOLD_AMBER if f != 3 else GOLD_DARK)
        if f == 2:
            px(im, 4, 6 + bob, EYE_GOLD_BRIGHT)
            px(im, 19, 6 + bob, EYE_GOLD_BRIGHT)
        # Rounded porcelain bell chassis
        ellipse(im, 11.5, 15 + bob, 5.5, 6.0, WHITE_PURE)
        rect(im, 6, 16 + bob, 17, 20 + bob, WHITE_PURE)
        hline(im, 6, 17, 20 + bob, WHITE_SHADE)
        # Visor eyes
        rect(im, 9, 11 + bob, 14, 13 + bob, DARK_VISOR)
        if f != 3:
            px(im, 10, 12 + bob, EYE_GOLD_BRIGHT)
            px(im, 13, 12 + bob, EYE_GOLD_BRIGHT)
        # Warm Crimson heart core in chest
        heart_col = EYE_RUBY_BRIGHT if f == 2 else CRIMSON
        rect(im, 10, 15 + bob, 13, 18 + bob, heart_col)
        px(im, 11, 16 + bob, WHITE_PURE if f == 2 else heart_col)
        frames.append(im)
    return make_sheet(frames)


def draw_g01_ark_carrier() -> Image.Image:
    """g01_ark_carrier: 46x38 frame. Grand 6-legged Pure White + Vermilion tortoise carrier with flat deck."""
    fw, fh = 46, 38
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        by = 18 if f != 3 else 20
        # 6 heavy articulated tortoise legs
        leg_shift = 1 if f == 1 else (-1 if f == 2 else 0)
        for idx, lx in enumerate([9, 20, 31]):
            s = leg_shift if idx % 2 == 0 else -leg_shift
            rect(im, lx + s, by + 8, lx + s + 4, 33, WHITE_SHADE)
            rect(im, lx + s, 31, lx + s + 5, 34, VERMILION_DARK)
        # Lower armored hull
        rect(im, 6, by + 2, 37, by + 9, WHITE_SHADE)
        rect(im, 8, by + 5, 35, by + 8, VERMILION)
        # Upper wide flat carrier flight/garden deck
        rect(im, 4, by - 5, 38, by + 2, WHITE_PURE)
        hline(im, 4, 38, by - 5, GOLD_AMBER)
        # Runway stripe & landing pads on deck
        hline(im, 7, 34, by - 2, VERMILION)
        for px_x in (10, 18, 26):
            rect(im, px_x, by - 3, px_x + 2, by - 1, EYE_GOLD_BRIGHT if f == 2 else WHITE_PURE)
        # Forward command head / bridge (right side)
        rect(im, 36, by - 1, 42, by + 6, WHITE_PURE)
        rect(im, 38, by + 1, 42, by + 3, DARK_VISOR)
        hline(im, 39, 41, by + 2, EYE_CYAN_BRIGHT if f != 3 else VERMILION_DARK)
        # Rear warm thruster vents (left side)
        rect(im, 3, by, 5, by + 5, GOLD_AMBER if f != 3 else GOLD_DARK)
        if f in (1, 2):
            px(im, 2, by + 2, EYE_GOLD_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_p01_rain_parasol() -> Image.Image:
    """p01_rain_parasol: 28x30 frame. Canary-Yellow raincoat bot with wide Vermilion-Red scalloped umbrella."""
    fw, fh = 28, 30
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        if f == 3:
            # Folded umbrella posture
            vline(im, 14, 3, 22, WHITE_SHADE)
            rect(im, 12, 5, 16, 14, VERMILION)
        else:
            # Wide open scalloped umbrella!
            tilt = -1 if f == 2 else 0
            ellipse(im, 13.5, 9 + tilt, 10.5, 5.5, VERMILION)
            rect(im, 3, 10 + tilt, 24, 14 + tilt, (0, 0, 0, 0))
            # White festive ribs/stripes on umbrella
            line(im, 13, 4 + tilt, 7, 9 + tilt, WHITE_PURE)
            line(im, 14, 4 + tilt, 20, 9 + tilt, WHITE_PURE)
            vline(im, 13, 3 + tilt, 9 + tilt, GOLD_AMBER)
            # Umbrella shaft
            vline(im, 13, 10 + tilt, 21, WHITE_PURE)
        # Cute Canary-Yellow A-line raincoat body underneath
        line(im, 13, 13, 8, 24, LEMON_YELLOW)
        line(im, 14, 13, 19, 24, LEMON_YELLOW)
        rect(im, 9, 15, 18, 24, LEMON_YELLOW)
        hline(im, 8, 19, 24, LEMON_SHADE)
        # Glowing eyes under hood
        rect(im, 11, 15, 16, 17, DARK_VISOR)
        px(im, 12, 16, EYE_GOLD_BRIGHT)
        px(im, 15, 16, EYE_GOLD_BRIGHT)
        # Little red rain boots
        step = 1 if f == 1 else 0
        rect(im, 10, 25, 11, 26 - step, CORAL_RED)
        rect(im, 16, 25, 17, 25 + step, CORAL_RED)
        frames.append(im)
    return make_sheet(frames)


def draw_l01_astral_observer() -> Image.Image:
    """l01_astral_observer: 48x48 frame. Legendary Alabaster-White celestial astrolabe seraph."""
    fw, fh = 48, 48
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        cx, cy = 23.5, 23.5
        # Outer interlocking golden armillary ring
        ring(im, cx, cy, 18.5, 16.8, GOLD_AMBER)
        # Diagonal or tilted celestial gimbal ring (rotates across frames)
        if f % 2 == 0:
            for i in range(-15, 16):
                px(im, int(cx + i), int(cy + i * 0.45), EYE_GOLD_BRIGHT)
                px(im, int(cx + i), int(cy - i * 0.45), GOLD_DARK)
        else:
            for i in range(-15, 16):
                px(im, int(cx + i * 0.45), int(cy + i), EYE_GOLD_BRIGHT)
                px(im, int(cx - i * 0.45), int(cy + i), GOLD_DARK)
        # Unfolded Pure White astral wings (left & right)
        wing_lift = -2 if f in (1, 2) else 0
        for wy in range(14, 31):
            span = max(2, 12 - abs(wy - 21))
            hline(im, int(cx - 6 - span), int(cx - 6), wy + wing_lift, WHITE_PURE)
            hline(im, int(cx + 7), int(cx + 7 + span), wy + wing_lift, WHITE_PURE)
        # Slender alabaster central spire body
        rect(im, 20, 10, 27, 36, WHITE_PURE)
        vline(im, 20, 12, 35, WHITE_SHADE)
        vline(im, 27, 12, 35, WHITE_SHADE)
        # Crown star spire
        vline(im, 23, 4, 9, GOLD_AMBER)
        vline(im, 24, 4, 9, EYE_GOLD_BRIGHT)
        # Crimson-Ruby celestial heart & bright star eye
        ellipse(im, cx, 22, 3.2, 3.2, CRIMSON)
        ellipse(im, cx, 22, 1.6, 1.6, EYE_GOLD_BRIGHT if f == 2 else EYE_RUBY_BRIGHT)
        rect(im, 21, 14, 26, 16, DARK_VISOR)
        hline(im, 22, 25, 15, EYE_CYAN_BRIGHT)
        # Cardinal star-nodes on outer ring
        for sx, sy in [(23, 5), (23, 42), (5, 23), (42, 23)]:
            rect(im, sx, sy, sx + 1, sy + 1, WHITE_PURE if f == 2 else GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


PHASE1_GENERATORS = {
    "t01_march_ant": draw_t01_march_ant,
    "t02_strider_skater": draw_t02_strider_skater,
    "m01_moss_roller": draw_m01_moss_roller,
    "m02_cairn_builder": draw_m02_cairn_builder,
    "m03_pulse_charger": draw_m03_pulse_charger,
    "g01_ark_carrier": draw_g01_ark_carrier,
    "p01_rain_parasol": draw_p01_rain_parasol,
    "l01_astral_observer": draw_l01_astral_observer,
}


def generate_phase1_robots(robots_dir: Path) -> list[str]:
    robots_dir.mkdir(parents=True, exist_ok=True)
    generated: list[str] = []
    for species_id, fn in PHASE1_GENERATORS.items():
        sheet = fn()
        sheet.save(robots_dir / f"{species_id}.png")
        generated.append(species_id)
    return generated
