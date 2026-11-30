"""
Phase 3 Robot Species Sprite Sheet Generators (+14 species -> 34 total).
Completes all 10 Tiny (t09..t10), all 14 Medium (m10..m14), and all 8 Large Sovereigns (g02..g08).
Every species has a completely unique pixel silhouette, warm/white high-contrast palette, and 4 frames.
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


def draw_t09_dew_tadpole() -> Image.Image:
    """t09_dew_tadpole: 16x14 frame. Bulbous Coral-Orange droplet head with oscillating Cream fin-tail."""
    fw, fh = 16, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Waving Cream rudder tail (left)
        ty_off = -1 if f == 0 else (1 if f == 1 else 0)
        hline(im, 2, 6, 7 + ty_off, CREAM)
        hline(im, 4, 6, 8 + ty_off, PEACH)
        # Plump Coral-Orange round head (right)
        ellipse(im, 9.5, 7.5, 3.6, 2.8, VIVID_ORANGE)
        hline(im, 8, 11, 6, CORAL_RED)
        px(im, 11, 7, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        if f == 2:
            px(im, 13, 7, WHITE_PURE)  # tiny water bubble!
        frames.append(im)
    return make_sheet(frames)


def draw_t10_echo_cricket() -> Image.Image:
    """t10_echo_cricket: 14x14 frame. Gold-Ochre angled resonator bell-wings over White thorax."""
    fw, fh = 14, 14
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # White thorax & head (right)
        rect(im, 7, 7, 10, 9, WHITE_PURE)
        px(im, 9, 8, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        # Angled Gold resonator wing-bells (raised when chirping in Frame 2!)
        wing_y = 4 if f == 2 else (5 if f == 1 else 6)
        line(im, 3, wing_y + 2, 8, wing_y, GOLD_AMBER)
        line(im, 3, wing_y + 3, 7, wing_y + 1, LEMON_YELLOW)
        # Folded jumper hind-leg
        line(im, 5, 9, 3, 7, CORAL_RED)
        line(im, 3, 7, 2, 10, CORAL_RED)
        px(im, 8, 10, WHITE_SHADE)
        if f == 2:
            px(im, 11, 4, EYE_GOLD_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_m10_bridge_pontoon() -> Image.Image:
    """m10_bridge_pontoon: 28x20 frame. Flat-backed Safety-Orange & White catamaran ferry barge."""
    fw, fh = 28, 20
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        by = 9 if f != 2 else 10
        # Long flat crocodile-pontoon hull
        rect(im, 2, by + 2, 24, by + 6, VIVID_ORANGE)
        hline(im, 2, 24, by + 6, ORANGE_DARK)
        # Flat white-striped stepping-stone deck on top!
        rect(im, 3, by, 21, by + 2, WHITE_PURE)
        for sx in (6, 11, 16):
            vline(im, sx, by, by + 1, CORAL_RED)
        # Crocodile-like low snout on right
        rect(im, 21, by + 1, 25, by + 5, VIVID_ORANGE)
        px(im, 23, by + 2, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        if f == 2:
            # Anchor lock lights lit on deck corners!
            px(im, 4, by - 1, EYE_CYAN_BRIGHT)
            px(im, 20, by - 1, EYE_CYAN_BRIGHT)
        frames.append(im)
    return make_sheet(frames)


def draw_m11_chimney_cooler() -> Image.Image:
    """m11_chimney_cooler: 24x26 frame. Crimson pot-bellied tripod boiler with twin White steam stacks."""
    fw, fh = 24, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Twin Pure White top smokestacks
        rect(im, 8, 5, 10, 10, WHITE_PURE)
        rect(im, 13, 4, 15, 10, WHITE_PURE)
        hline(im, 8, 10, 5, GOLD_AMBER)
        hline(im, 13, 15, 4, GOLD_AMBER)
        if f == 2:
            px(im, 9, 2, WHITE_PURE)
            px(im, 14, 1, WHITE_PURE)
        # Pot-bellied Crimson kettle torso
        ellipse(im, 11.5, 14.5, 6.2, 5.2, CRIMSON)
        hline(im, 7, 16, 17, CRIMSON_DARK)
        # Brass pressure gauge & visor
        rect(im, 10, 12, 15, 14, DARK_VISOR)
        px(im, 11, 13, EYE_CYAN_BRIGHT if f != 3 else CRIMSON_DARK)
        px(im, 14, 13, EYE_CYAN_BRIGHT if f != 3 else CRIMSON_DARK)
        ellipse(im, 9, 16, 1.5, 1.5, LEMON_YELLOW)
        # Tripod legs
        s = 1 if f == 1 else 0
        vline(im, 7, 19, 22 - s, WHITE_SHADE)
        vline(im, 11, 19, 22, WHITE_SHADE)
        vline(im, 16, 19, 21 + s, WHITE_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_m12_crystal_miner() -> Image.Image:
    """m12_crystal_miner: 26x22 frame. Low-slung Lemon-Gold armored mole with Magenta spiral nose drill."""
    fw, fh = 26, 22
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Armored Lemon-Gold mole dome (left-mid)
        ellipse(im, 10.5, 13, 6.2, 4.8, GOLD_AMBER)
        hline(im, 6, 15, 10, LEMON_YELLOW)
        vline(im, 9, 9, 16, WHITE_PURE)
        # Miner headlamp on forehead
        rect(im, 13, 9, 15, 11, WHITE_PURE)
        px(im, 15, 10, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        # Spiral Magenta-Crimson nose drill cone pointing right!
        rect(im, 16, 11, 19, 16, WARM_MAGENTA)
        rect(im, 20, 12, 22, 15, CRIMSON)
        px(im, 23, 13 + (f % 2), WHITE_PURE)
        if f == 2:
            vline(im, 18, 11, 16, EYE_GOLD_BRIGHT)
        # Shovel mole claws
        s = 1 if f == 1 else 0
        rect(im, 6 + s, 17, 9 + s, 19, WHITE_SHADE)
        rect(im, 13 - s, 17, 16 - s, 19, WHITE_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_m13_vine_trimmer() -> Image.Image:
    """m13_vine_trimmer: 26x24 frame. Flamingo-Coral gardener with wide Cream sun-hat & White twin shears."""
    fw, fh = 26, 24
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Wide Cream sun-hat dish on top!
        hline(im, 5, 18, 7, CREAM)
        hline(im, 7, 16, 6, WHITE_PURE)
        hline(im, 9, 14, 5, GOLD_AMBER)
        # Flamingo-Coral upright body
        rect(im, 8, 8, 15, 17, CORAL_RED)
        rect(im, 10, 9, 15, 11, DARK_VISOR)
        px(im, 11, 10, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        px(im, 14, 10, EYE_GOLD_BRIGHT if f != 3 else DARK_VISOR)
        # Crisp White twin pruning-shear blades extending right!
        if f == 2:
            # Open V-scissor snip!
            line(im, 16, 13, 23, 9, WHITE_PURE)
            line(im, 16, 14, 23, 17, WHITE_PURE)
        else:
            # Closed sleek shear blades
            hline(im, 16, 22, 13, WHITE_PURE)
            hline(im, 16, 21, 14, WHITE_SHADE)
        # Neat boots
        s = 1 if f == 1 else 0
        vline(im, 9, 18, 21 - s, CREAM)
        vline(im, 14, 18, 20 + s, CREAM)
        frames.append(im)
    return make_sheet(frames)


def draw_m14_bell_chorus() -> Image.Image:
    """m14_bell_chorus: 24x26 frame. Ivory-White lyre-arch automaton with twin swinging Golden bells."""
    fw, fh = 24, 26
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Outer Ivory-White tuning-fork / lyre arch
        hline(im, 6, 17, 5, WHITE_PURE)
        vline(im, 5, 6, 18, WHITE_PURE)
        vline(im, 18, 6, 18, WHITE_PURE)
        rect(im, 6, 17, 17, 20, CREAM)
        # Twin Golden bells hanging inside the open frame!
        swing = -1 if f == 1 else (1 if f == 2 else 0)
        rect(im, 8 + swing, 8, 10 + swing, 12, GOLD_AMBER)
        rect(im, 13 + swing, 9, 15 + swing, 13, LEMON_YELLOW)
        px(im, 9 + swing, 13, CORAL_RED)
        px(im, 14 + swing, 14, CORAL_RED)
        # Small visor eyes on lower base
        rect(im, 9, 18, 14, 19, DARK_VISOR)
        px(im, 10, 18, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        px(im, 13, 18, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        # Tiny feet
        s = 1 if f == 1 else 0
        vline(im, 8, 21, 23 - s, GOLD_DARK)
        vline(im, 15, 21, 22 + s, GOLD_DARK)
        frames.append(im)
    return make_sheet(frames)


def draw_g02_flora_sower() -> Image.Image:
    """g02_flora_sower: 42x46 frame. Graceful Ivory-Peach 4-legged deer-strider with Coral-Gold seed antlers."""
    fw, fh = 42, 46
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Branching Coral-Gold glowing antlers above head (right side)
        line(im, 27, 13, 23, 5, CORAL_RED)
        line(im, 25, 9, 20, 7, CORAL_RED)
        line(im, 29, 13, 34, 5, CORAL_RED)
        line(im, 32, 9, 37, 8, CORAL_RED)
        for bx, by in [(23, 4), (20, 6), (34, 4), (37, 7)]:
            ellipse(im, bx, by, 1.6, 1.6, EYE_GOLD_BRIGHT if f == 2 else LEMON_YELLOW)
        # Slender neck & head (right)
        rect(im, 26, 13, 31, 23, CREAM)
        rect(im, 28, 14, 34, 18, WHITE_PURE)
        px(im, 32, 15, EYE_CYAN_BRIGHT if f != 3 else DARK_VISOR)
        # Graceful arched torso with glowing seed-pod saddle
        ellipse(im, 19, 24, 10.5, 5.5, CREAM)
        ellipse(im, 18, 22, 5.5, 3.0, PEACH)
        hline(im, 14, 22, 22, GOLD_AMBER)
        # Rear planter tail-tube (left) dropping glowing seed in Frame 2
        line(im, 9, 23, 5, 28, CORAL_RED)
        if f == 2:
            ellipse(im, 5, 31, 2.0, 2.0, EYE_GOLD_BRIGHT)
        # 4 tall slender stilt-legs
        s = 2 if f == 1 else (-1 if f == 2 else 0)
        for idx, lx in enumerate([11, 16, 23, 28]):
            off = s if idx % 2 == 0 else -s
            vline(im, lx + off, 28, 41, WHITE_PURE if idx % 2 == 0 else CREAM_SHADE)
            hline(im, lx + off - 1, lx + off + 1, 41, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


def draw_g03_pillar_mimic() -> Image.Image:
    """g03_pillar_mimic: 38x46 frame. Sandstone-Ivory fluted obelisk that unfolds chunky Terracotta golem limbs."""
    fw, fh = 38, 46
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        if f == 3:
            # Dormant Obelisk Monument posture!
            rect(im, 11, 6, 26, 41, CREAM)
            rect(im, 9, 38, 28, 42, CREAM_SHADE)
            rect(im, 10, 5, 27, 8, PEACH)
            for vx in (14, 18, 22):
                vline(im, vx, 9, 37, CREAM_SHADE)
            hline(im, 14, 23, 15, VERMILION_DARK)  # sleeping visor slit
        else:
            # Awakened Walking Monument Golem!
            bob = -1 if f == 1 else 0
            rect(im, 11, 8 + bob, 26, 34 + bob, CREAM)
            rect(im, 10, 6 + bob, 27, 9 + bob, VIVID_ORANGE)
            for vx in (14, 19, 23):
                vline(im, vx, 19 + bob, 32 + bob, CREAM_SHADE)
            # Glowing Ruby Visor!
            rect(im, 13, 13 + bob, 24, 16 + bob, DARK_VISOR)
            hline(im, 15, 22, 14 + bob, EYE_RUBY_BRIGHT if f == 2 else VERMILION)
            # Unfolded chunky side golem arms!
            ay = 16 if f == 2 else 20
            rect(im, 4, ay, 10, ay + 10, PEACH)
            rect(im, 27, ay, 33, ay + 10, PEACH)
            hline(im, 4, 10, ay, GOLD_AMBER)
            hline(im, 27, 33, ay, GOLD_AMBER)
            # Sturdy walking stone feet
            s = 1 if f == 1 else 0
            rect(im, 12, 35, 17, 42 - s, VERMILION)
            rect(im, 20, 35, 25, 41 + s, VERMILION)
        frames.append(im)
    return make_sheet(frames)


def draw_g04_beacon_tower() -> Image.Image:
    """g04_beacon_tower: 38x48 frame. Classic Red-and-White striped lighthouse tower on 4 spider legs."""
    fw, fh = 38, 48
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Conical Golden roof & Fresnel lamp lantern room at top!
        hline(im, 16, 21, 4, VERMILION)
        hline(im, 14, 23, 5, VERMILION)
        rect(im, 14, 6, 23, 12, DARK_VISOR)
        # Rotating bright golden beacon beam inside lantern room
        bx = 16 if f == 0 else (19 if f == 1 else 17)
        rect(im, bx, 7, bx + 3, 11, EYE_GOLD_BRIGHT if f != 3 else GOLD_DARK)
        if f == 2:
            hline(im, 9, 13, 9, LEMON_YELLOW)
            hline(im, 24, 28, 9, LEMON_YELLOW)
        # Balcony rail
        hline(im, 12, 25, 13, WHITE_PURE)
        # Tapered Red & Pure White striped lighthouse tower shaft!
        rect(im, 14, 14, 23, 19, WHITE_PURE)
        rect(im, 13, 20, 24, 25, VERMILION)
        rect(im, 12, 26, 25, 31, WHITE_PURE)
        rect(im, 11, 32, 26, 35, VERMILION)
        # 4 articulated spider-stabilizer legs
        s = 2 if f == 1 else 0
        line(im, 11, 34, 5, 38 - s, WHITE_SHADE)
        vline(im, 5, 38 - s, 43, GOLD_AMBER)
        line(im, 14, 35, 10, 44, WHITE_PURE)
        line(im, 23, 35, 27, 44, WHITE_PURE)
        line(im, 26, 34, 32, 37 + s, WHITE_SHADE)
        vline(im, 32, 37 + s, 43, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


def draw_g05_reef_whale() -> Image.Image:
    """g05_reef_whale: 48x36 frame. Broad Alabaster-White & Coral-Orange plated whale skimmer."""
    fw, fh = 48, 36
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        bob = -1 if f in (1, 2) else 0
        # Whale tail fluke on left
        tail_y = 16 + (2 if f == 1 else -1)
        line(im, 4, tail_y - 4, 11, 18 + bob, CORAL_RED)
        line(im, 4, tail_y + 4, 11, 20 + bob, CORAL_RED)
        vline(im, 5, tail_y - 3, tail_y + 3, VIVID_ORANGE)
        # Broad streamlined whale body
        ellipse(im, 26, 19 + bob, 16.5, 8.2, WHITE_PURE)
        # Coral-Orange dorsal saddle & belly ribbing
        ellipse(im, 27, 14 + bob, 12.0, 3.5, VIVID_ORANGE)
        hline(im, 15, 39, 24 + bob, CREAM_SHADE)
        # Warm glowing golden portholes along flank!
        for px_x in (19, 24, 29):
            rect(im, px_x, 18 + bob, px_x + 1, 19 + bob, EYE_GOLD_BRIGHT if f != 3 else GOLD_DARK)
        # Gentle whale eye on right bow
        rect(im, 36, 18 + bob, 39, 20 + bob, DARK_VISOR)
        px(im, 38, 19 + bob, EYE_CYAN_BRIGHT)
        # Side pectoral fin
        line(im, 26, 23 + bob, 21, 29 + bob, CORAL_RED)
        line(im, 27, 23 + bob, 23, 29 + bob, WHITE_PURE)
        # Top mist-spout fountain in Frame 2!
        if f == 2:
            vline(im, 31, 5, 10, EYE_CYAN_BRIGHT)
            px(im, 29, 4, WHITE_PURE)
            px(im, 33, 4, WHITE_PURE)
        frames.append(im)
    return make_sheet(frames)


def draw_g06_forge_foundry() -> Image.Image:
    """g06_forge_foundry: 46x40 frame. Heavy Crimson mammoth-foundry with blazing Orange furnace belly & White tusks."""
    fw, fh = 46, 40
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Twin rear brass chimneys on back (left-top)
        rect(im, 9, 6, 12, 13, GOLD_AMBER)
        rect(im, 15, 5, 18, 13, GOLD_AMBER)
        if f in (1, 2):
            px(im, 10, 3, WHITE_PURE)
            px(im, 16, 2, LEMON_YELLOW)
        # Massive Terracotta-Crimson armored mammoth hull
        rect(im, 7, 12, 35, 29, CRIMSON)
        hline(im, 8, 34, 12, CORAL_RED)
        # Blazing Molten-Orange open hearth furnace in belly!
        rect(im, 14, 19, 25, 27, DARK_VISOR)
        rect(im, 16, 21, 23, 26, VIVID_ORANGE if f != 3 else ORANGE_DARK)
        if f == 2:
            rect(im, 18, 22, 21, 25, EYE_GOLD_BRIGHT)
        # Mammoth head & curved Pure White crane-tusks on right!
        rect(im, 33, 14, 39, 25, CRIMSON)
        rect(im, 35, 16, 39, 18, DARK_VISOR)
        px(im, 38, 17, EYE_GOLD_BRIGHT)
        line(im, 36, 24, 42, 26, WHITE_PURE)
        line(im, 42, 26, 43, 21, WHITE_PURE)
        # Heavy caterpillar treads
        rect(im, 8, 30, 36, 35, DARK_VISOR)
        for wx in (11, 18, 25, 32):
            rect(im, wx + (f % 2), 31, wx + 2 + (f % 2), 33, CREAM_SHADE)
        frames.append(im)
    return make_sheet(frames)


def draw_g07_canopy_banyan() -> Image.Image:
    """g07_canopy_banyan: 46x44 frame. Walking mechanical banyan tree with wide Amber-Coral canopy."""
    fw, fh = 46, 44
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        sway = 1 if f == 2 else 0
        # Wide tiered Autumn-Amber & Coral hexagonal parasol canopy!
        ellipse(im, 22.5 + sway, 14, 18.0, 6.5, VIVID_ORANGE)
        ellipse(im, 22.5 + sway, 10, 12.5, 4.8, GOLD_AMBER)
        ellipse(im, 22.5 + sway, 7, 6.5, 2.8, LEMON_YELLOW)
        hline(im, 6, 39, 18, CORAL_RED)
        # Hanging warm glowing fruit-lanterns under canopy eaves!
        for lx in (9, 35):
            vline(im, lx, 19, 21, CREAM)
            rect(im, lx - 1, 22, lx + 1, 24, EYE_GOLD_BRIGHT if f != 3 else GOLD_DARK)
        # Central Cream mechanical trunk with gentle spirit eyes
        rect(im, 18, 19, 27, 32, CREAM)
        vline(im, 20, 20, 31, CREAM_SHADE)
        vline(im, 25, 20, 31, CREAM_SHADE)
        rect(im, 20, 23, 25, 25, DARK_VISOR)
        px(im, 21, 24, EYE_CYAN_BRIGHT)
        px(im, 24, 24, EYE_CYAN_BRIGHT)
        # 4 root-legs striding gently
        s = 1 if f == 1 else 0
        line(im, 18, 31, 13, 39 - s, CREAM)
        line(im, 20, 32, 18, 40 + s, WHITE_PURE)
        line(im, 25, 32, 27, 39 - s, WHITE_PURE)
        line(im, 27, 31, 32, 40 + s, CREAM)
        frames.append(im)
    return make_sheet(frames)


def draw_g08_chrono_pendulum() -> Image.Image:
    """g08_chrono_pendulum: 40x48 frame. Porcelain-White cathedral clock-organ walker with swinging Gold pendulum."""
    fw, fh = 40, 48
    frames: list[Image.Image] = []
    for f in range(4):
        im = new_canvas(fw, fh)
        # Golden pipe-organ spires on crown!
        for px_x, top_h in [(14, 7), (17, 4), (20, 3), (23, 4), (26, 7)]:
            vline(im, px_x, top_h, 11, GOLD_AMBER if px_x != 20 else LEMON_YELLOW)
        # Porcelain-White cathedral clock housing
        rect(im, 11, 11, 29, 36, WHITE_PURE)
        vline(im, 11, 12, 35, WHITE_SHADE)
        vline(im, 29, 12, 35, WHITE_SHADE)
        # Circular Magenta-Rose stained clock-rose core in upper chest!
        ellipse(im, 20, 17, 4.8, 4.8, WARM_MAGENTA)
        ring(im, 20, 17, 4.8, 3.5, GOLD_AMBER)
        px(im, 20, 17, EYE_GOLD_BRIGHT)
        line(im, 20, 17, 20, 14, WHITE_PURE)
        line(im, 20, 17, 23 if f % 2 == 0 else 17, 17, WHITE_PURE)
        # Open lower arch with visibly swinging Golden Pendulum!
        rect(im, 14, 24, 26, 35, DARK_VISOR)
        pend_x = 17 if f == 0 else (23 if f == 1 else 20)
        line(im, 20, 24, pend_x, 32, GOLD_AMBER)
        ellipse(im, pend_x, 32.5, 2.2, 2.2, EYE_GOLD_BRIGHT if f == 2 else LEMON_YELLOW)
        # 4 stately cathedral legs
        s = 1 if f == 1 else 0
        rect(im, 12, 37, 15, 44 - s, WHITE_SHADE)
        rect(im, 25, 37, 28, 43 + s, WHITE_SHADE)
        hline(im, 11, 15, 44 - s, GOLD_AMBER)
        hline(im, 25, 29, 43 + s, GOLD_AMBER)
        frames.append(im)
    return make_sheet(frames)


PHASE3_GENERATORS = {
    "t09_dew_tadpole": draw_t09_dew_tadpole,
    "t10_echo_cricket": draw_t10_echo_cricket,
    "m10_bridge_pontoon": draw_m10_bridge_pontoon,
    "m11_chimney_cooler": draw_m11_chimney_cooler,
    "m12_crystal_miner": draw_m12_crystal_miner,
    "m13_vine_trimmer": draw_m13_vine_trimmer,
    "m14_bell_chorus": draw_m14_bell_chorus,
    "g02_flora_sower": draw_g02_flora_sower,
    "g03_pillar_mimic": draw_g03_pillar_mimic,
    "g04_beacon_tower": draw_g04_beacon_tower,
    "g05_reef_whale": draw_g05_reef_whale,
    "g06_forge_foundry": draw_g06_forge_foundry,
    "g07_canopy_banyan": draw_g07_canopy_banyan,
    "g08_chrono_pendulum": draw_g08_chrono_pendulum,
}


def generate_phase3_robots(robots_dir: Path) -> list[str]:
    robots_dir.mkdir(parents=True, exist_ok=True)
    generated: list[str] = []
    for species_id, fn in PHASE3_GENERATORS.items():
        sheet = fn()
        sheet.save(robots_dir / f"{species_id}.png")
        generated.append(species_id)
    return generated
