"""
Generates public/assets/objects/eggs.png (12 sprites of 24x24 px = 4 egg types x 3 incubation stages).
Frame layout: eggTypeIndex * 3 + stage (0=dormant, 1=pulsing/warming, 2=cracked/imminent hatch).
  0..2:  egg_tiny   (星屑の種繭 - warm amber-ivory core seed)
  3..5:  egg_medium (真鍮の歯車繭 - brass mechanical gear cocoon)
  6..8:  egg_water  (水泡の真珠卵 - luminous aqua glass pearl)
  9..11: egg_large  (古代の巨核   - sovereign ivory-gold monolith egg)
"""

from pathlib import Path
from PIL import Image
from palette import (
    EYE_CYAN_BRIGHT,
    EYE_GOLD_BRIGHT,
    GOLD_AMBER,
    GOLD_DARK,
    OUTLINE,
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

# High-clarity warm/luminous foreground egg palettes (stand out crisply over muted slate terrain)
IVORY_HI = (252, 248, 236, 255)
IVORY_MID = (232, 222, 200, 255)
IVORY_LO = (182, 168, 146, 255)

AMBER_HI = (255, 230, 148, 255)
AMBER_MID = (238, 178, 76, 255)
AMBER_LO = (176, 114, 42, 255)

BRASS_HI = (242, 204, 124, 255)
BRASS_MID = (196, 148, 76, 255)
BRASS_LO = (132, 94, 48, 255)

AQUA_HI = (224, 252, 255, 255)
AQUA_MID = (118, 222, 238, 255)
AQUA_LO = (64, 154, 184, 255)

WHITE_CORE = (255, 255, 248, 255)


def draw_egg_tiny(stage: int) -> Image.Image:
    """星屑の種繭: compact warm ivory-amber seed pod in a tiny brass cradle."""
    im = new_canvas(24, 24)
    # Tiny brass cradle foot
    rect(im, 9, 18, 14, 20, BRASS_LO)
    hline(im, 9, 14, 18, BRASS_HI)
    # Egg shell body (compact ovoid)
    ellipse(im, 11.5, 13.5, 4.6, 5.6, IVORY_MID)
    ellipse(im, 10.6, 12.2, 2.8, 3.6, IVORY_HI)
    # Lower warm shading
    hline(im, 9, 14, 17, IVORY_LO)
    # Center amber core gem
    if stage == 0:
        ellipse(im, 11.5, 14.0, 1.8, 2.0, AMBER_LO)
        px(im, 11, 13, AMBER_MID)
    elif stage == 1:
        ellipse(im, 11.5, 14.0, 2.3, 2.5, AMBER_MID)
        ellipse(im, 11.5, 13.8, 1.3, 1.4, EYE_GOLD_BRIGHT)
        px(im, 11, 13, WHITE_CORE)
    else:
        # Stage 2: glowing cracks radiating across shell
        ellipse(im, 11.5, 13.8, 2.6, 2.8, EYE_GOLD_BRIGHT)
        line(im, 9, 11, 11, 13, WHITE_CORE)
        line(im, 12, 13, 15, 11, EYE_GOLD_BRIGHT)
        line(im, 11, 14, 9, 16, AMBER_HI)
        line(im, 12, 14, 14, 16, WHITE_CORE)
        px(im, 11, 13, WHITE_CORE)
        # Tiny escaping star sparks
        px(im, 7, 8, EYE_GOLD_BRIGHT)
        px(im, 16, 9, WHITE_CORE)
    return apply_dark_outline(im, OUTLINE)


def draw_egg_medium(stage: int) -> Image.Image:
    """真鍮の歯車繭: burnished brass mechanical cocoon with equatorial cog-band & porthole."""
    im = new_canvas(24, 24)
    # Lower tripod clamp feet
    px(im, 7, 19, BRASS_LO)
    px(im, 8, 19, BRASS_MID)
    px(im, 15, 19, BRASS_MID)
    px(im, 16, 19, BRASS_LO)
    # Rounded brass mechanical egg
    ellipse(im, 11.5, 13.0, 6.0, 6.8, BRASS_MID)
    ellipse(im, 10.2, 11.2, 3.6, 4.2, BRASS_HI)
    hline(im, 8, 15, 18, BRASS_LO)
    # Equatorial mechanical gear seam
    hline(im, 6, 17, 13, GOLD_DARK)
    for gx in (7, 10, 13, 16):
        px(im, gx, 12, BRASS_HI)
        px(im, gx, 14, BRASS_LO)
    # Top antenna cap
    rect(im, 10, 5, 13, 6, BRASS_HI)
    px(im, 11, 4, EYE_GOLD_BRIGHT if stage >= 1 else BRASS_LO)
    # Central porthole window
    if stage == 0:
        ellipse(im, 11.5, 10.5, 2.0, 2.0, GOLD_DARK)
        px(im, 11, 10, AMBER_MID)
    elif stage == 1:
        ellipse(im, 11.5, 10.5, 2.3, 2.3, GOLD_AMBER)
        ellipse(im, 11.5, 10.5, 1.3, 1.3, EYE_GOLD_BRIGHT)
        px(im, 11, 10, WHITE_CORE)
    else:
        # Stage 2: equatorial seam opens with bright inner light!
        hline(im, 6, 17, 13, EYE_GOLD_BRIGHT)
        hline(im, 8, 15, 13, WHITE_CORE)
        ellipse(im, 11.5, 10.5, 2.4, 2.4, EYE_GOLD_BRIGHT)
        px(im, 11, 10, WHITE_CORE)
        line(im, 11, 7, 13, 12, WHITE_CORE)
        px(im, 5, 10, EYE_GOLD_BRIGHT)
        px(im, 18, 11, WHITE_CORE)
    return apply_dark_outline(im, OUTLINE)


def draw_egg_water(stage: int) -> Image.Image:
    """水泡の真珠卵: translucent aqua pearl orb cradled in a silver ripple halo."""
    im = new_canvas(24, 24)
    # Soft floating water-ring base
    ellipse(im, 11.5, 18.2, 6.8, 2.4, AQUA_LO)
    ellipse(im, 11.5, 18.0, 5.2, 1.6, AQUA_MID)
    # Translucent pearl sphere
    ellipse(im, 11.5, 12.2, 5.6, 5.8, AQUA_LO)
    ellipse(im, 11.5, 11.8, 4.6, 4.8, AQUA_MID)
    ellipse(im, 10.0, 10.0, 2.4, 2.6, AQUA_HI)
    # Specular droplet highlight
    px(im, 9, 9, WHITE_CORE)
    px(im, 10, 8, WHITE_CORE)
    # Inner pearl heart
    if stage == 0:
        ellipse(im, 11.5, 13.0, 1.8, 1.8, IVORY_MID)
    elif stage == 1:
        ellipse(im, 11.5, 12.6, 2.4, 2.4, EYE_CYAN_BRIGHT)
        px(im, 11, 12, WHITE_CORE)
        px(im, 12, 12, WHITE_CORE)
    else:
        # Stage 2: luminous aqua crackle & rising bubbles
        ellipse(im, 11.5, 12.4, 3.0, 3.0, AQUA_HI)
        line(im, 8, 10, 11, 13, WHITE_CORE)
        line(im, 12, 12, 15, 10, WHITE_CORE)
        line(im, 11, 13, 14, 16, EYE_CYAN_BRIGHT)
        px(im, 7, 7, AQUA_HI)
        px(im, 16, 6, WHITE_CORE)
        px(im, 17, 9, EYE_CYAN_BRIGHT)
    return apply_dark_outline(im, OUTLINE)


def draw_egg_large(stage: int) -> Image.Image:
    """古代の巨核: regal ivory-and-gold monolith egg bound in antique bronze hoops."""
    im = new_canvas(24, 24)
    # Stepped bronze altar pedestal
    rect(im, 6, 19, 17, 21, BRASS_LO)
    hline(im, 6, 17, 19, BRASS_HI)
    # Tall sovereign ivory monolith egg
    ellipse(im, 11.5, 12.0, 6.8, 8.2, IVORY_MID)
    ellipse(im, 10.2, 10.2, 4.4, 5.4, IVORY_HI)
    # Bronze ornamental bands & sacred vertical rune
    hline(im, 6, 17, 15, BRASS_MID)
    hline(im, 7, 16, 8, BRASS_MID)
    vline(im, 11, 6, 18, BRASS_LO)
    vline(im, 12, 6, 18, BRASS_HI)
    # Crown crest
    rect(im, 10, 3, 13, 5, GOLD_AMBER)
    px(im, 11, 2, EYE_GOLD_BRIGHT if stage >= 1 else BRASS_HI)
    # Central sanctuary sigil core
    if stage == 0:
        ellipse(im, 11.5, 11.8, 2.2, 2.4, GOLD_DARK)
        px(im, 11, 11, GOLD_AMBER)
    elif stage == 1:
        ellipse(im, 11.5, 11.8, 2.8, 3.0, GOLD_AMBER)
        ellipse(im, 11.5, 11.8, 1.6, 1.8, EYE_GOLD_BRIGHT)
        px(im, 11, 11, WHITE_CORE)
        px(im, 7, 11, EYE_CYAN_BRIGHT)
        px(im, 16, 11, EYE_CYAN_BRIGHT)
    else:
        # Stage 2: sacred fissure glowing gold & cyan
        ellipse(im, 11.5, 11.8, 3.4, 3.6, EYE_GOLD_BRIGHT)
        ring(im, 11.5, 11.8, 4.6, 3.8, EYE_CYAN_BRIGHT)
        line(im, 7, 8, 11, 12, WHITE_CORE)
        line(im, 12, 11, 16, 8, WHITE_CORE)
        line(im, 11, 12, 8, 17, EYE_GOLD_BRIGHT)
        line(im, 12, 12, 15, 17, WHITE_CORE)
        px(im, 11, 11, WHITE_CORE)
        px(im, 4, 6, EYE_GOLD_BRIGHT)
        px(im, 19, 6, EYE_CYAN_BRIGHT)
        px(im, 11, 2, WHITE_CORE)
    return apply_dark_outline(im, OUTLINE)


def generate_eggs(out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    builders = [draw_egg_tiny, draw_egg_medium, draw_egg_water, draw_egg_large]
    sheet = Image.new("RGBA", (24 * len(builders) * 3, 24), (0, 0, 0, 0))
    idx = 0
    for fn in builders:
        for stage in range(3):
            sheet.paste(fn(stage), (idx * 24, 0))
            idx += 1
    sheet.save(out_path)
