"""
Generates public/assets/facilities/facilities.png (12 sprites of 32x32 px = 6 facilities x 2 states: idle & active).
Follows strict Figure-Ground separation:
- Architectural stone/slate/bronze body tones stay calm and slightly muted so bright warm/white robots
  standing beside or in front of facilities always remain the visual focus.
- Small warm-amber or cool-cyan indicator beacons brighten gently in the active frame (frame 1).
"""

from pathlib import Path
from PIL import Image
from palette import (
    EYE_CYAN_BRIGHT,
    EYE_GOLD_BRIGHT,
    GOLD_AMBER,
    GOLD_DARK,
    MOSS_BASE,
    MOSS_LIGHT,
    OUTLINE,
    SLATE_BASE,
    SLATE_DARK,
    SLATE_LIGHT,
    WATER_MID,
    WATER_RIPPLE,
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

# Calm architectural facility palette (distinct from both flat floor & bright high-sat robots)
STONE_BODY = (104, 114, 126, 255)
STONE_HI = (132, 144, 158, 255)
STONE_LO = (76, 85, 96, 255)
BRONZE_MID = (146, 118, 86, 255)
BRONZE_HI = (178, 148, 110, 255)
BRONZE_LO = (104, 82, 58, 255)
COPPER_PATINA = (86, 134, 132, 255)
COPPER_HI = (114, 166, 162, 255)
GLASS_DARK = (58, 84, 98, 255)
GLASS_HI = (128, 178, 194, 255)
BEACON_WARM = (242, 192, 88, 255)
BEACON_CYAN = (122, 214, 228, 255)


def draw_solar_pylon(active: bool) -> Image.Image:
    """0: 集光充電塔 (Solar Charging Pylon) - stepped stone plinth + bronze collector spire + glowing orb."""
    im = new_canvas(32, 32)
    # Stepped stone pedestal base
    rect(im, 7, 23, 24, 28, STONE_LO)
    rect(im, 9, 20, 22, 24, STONE_BODY)
    hline(im, 9, 22, 20, STONE_HI)
    # Tapered pylon column
    rect(im, 12, 11, 19, 20, STONE_BODY)
    vline(im, 12, 12, 19, STONE_LO)
    vline(im, 19, 12, 19, STONE_HI)
    # Side bronze solar collector fins
    rect(im, 7, 13, 11, 17, BRONZE_MID)
    rect(im, 20, 13, 24, 17, BRONZE_MID)
    hline(im, 7, 11, 13, BRONZE_HI)
    hline(im, 20, 24, 13, BRONZE_HI)
    # Top induction cradle & luminous solar crystal core
    hline(im, 11, 20, 10, BRONZE_HI)
    orb_col = EYE_GOLD_BRIGHT if active else BEACON_WARM
    ellipse(im, 15.5, 6.5, 3.2, 3.2, orb_col)
    if active:
        ring(im, 15.5, 6.5, 5.2, 4.4, GOLD_AMBER)
        px(im, 15, 6, (255, 255, 245, 255))
    # Front power gauge slit
    vline(im, 15, 13, 18, EYE_GOLD_BRIGHT if active else GOLD_DARK)
    vline(im, 16, 13, 18, EYE_GOLD_BRIGHT if active else GOLD_DARK)
    return apply_dark_outline(im, OUTLINE)


def draw_cooling_fountain(active: bool) -> Image.Image:
    """1: 冷却ミスト噴水 (Cooling Mist Fountain) - carved basin + central spout + mist arc."""
    im = new_canvas(32, 32)
    # Wide stone octagonal basin
    ellipse(im, 15.5, 22, 11.5, 5.8, STONE_BODY)
    ellipse(im, 15.5, 21, 9.2, 4.2, WATER_MID)
    ellipse(im, 15.5, 21.5, 6.5, 2.6, WATER_RIPPLE if active else WATER_MID)
    hline(im, 6, 25, 26, STONE_LO)
    # Central bronze water-spout pillar
    rect(im, 13, 11, 18, 21, STONE_HI)
    vline(im, 13, 12, 20, STONE_LO)
    rect(im, 12, 10, 19, 12, COPPER_PATINA)
    # Water fountain jets arcing down into basin
    jet_col = EYE_CYAN_BRIGHT if active else BEACON_CYAN
    line(im, 15, 9, 10, 16, jet_col)
    line(im, 16, 9, 21, 16, jet_col)
    vline(im, 15, 5 if active else 7, 10, jet_col)
    vline(im, 16, 5 if active else 7, 10, EYE_CYAN_BRIGHT if active else WATER_RIPPLE)
    if active:
        px(im, 12, 6, (220, 250, 255, 255))
        px(im, 19, 6, (220, 250, 255, 255))
        px(im, 9, 18, EYE_CYAN_BRIGHT)
        px(im, 22, 18, EYE_CYAN_BRIGHT)
    return apply_dark_outline(im, OUTLINE)


def draw_tinker_workshop(active: bool) -> Image.Image:
    """2: 古代パーツ工房 (Tinker Workshop) - open-sided bronze canopy over anvil & spinning cog."""
    im = new_canvas(32, 32)
    # Stone workshop floor pad
    rect(im, 5, 23, 26, 28, STONE_LO)
    rect(im, 6, 22, 25, 25, STONE_BODY)
    # Rear posts supporting angled patinated roof
    vline(im, 7, 10, 23, BRONZE_LO)
    vline(im, 8, 10, 23, BRONZE_MID)
    vline(im, 23, 10, 23, BRONZE_LO)
    vline(im, 24, 10, 23, BRONZE_MID)
    # Slanted roof canopy
    rect(im, 4, 7, 27, 11, COPPER_PATINA)
    hline(im, 5, 26, 7, COPPER_HI)
    hline(im, 4, 27, 11, STONE_LO)
    # Workbench table & mounted brass gear wheel inside
    rect(im, 10, 18, 21, 22, BRONZE_MID)
    hline(im, 10, 21, 18, BRONZE_HI)
    # Spinning gear on back wall
    ring(im, 15.5, 14.5, 3.0, 1.3, GOLD_AMBER if active else BRONZE_HI)
    if active:
        px(im, 15, 14, EYE_GOLD_BRIGHT)
        px(im, 19, 16, EYE_CYAN_BRIGHT)
        px(im, 12, 16, EYE_GOLD_BRIGHT)
    else:
        px(im, 15, 14, BRONZE_LO)
    # Small vise/anvil on bench
    rect(im, 11, 16, 14, 18, STONE_HI)
    return apply_dark_outline(im, OUTLINE)


def draw_star_observatory(active: bool) -> Image.Image:
    """3: 天体観測ドーム (Star Observatory) - cylindrical ruin tower + verdigris dome + brass telescope."""
    im = new_canvas(32, 32)
    # Cylindrical stone base
    rect(im, 7, 17, 24, 27, STONE_BODY)
    vline(im, 7, 18, 26, STONE_LO)
    vline(im, 24, 18, 26, STONE_HI)
    hline(im, 6, 25, 27, STONE_LO)
    # Small arched observatory doorway
    rect(im, 14, 21, 17, 27, SLATE_DARK)
    hline(im, 14, 17, 21, BRONZE_HI)
    # Patinated hemispherical dome roof
    ellipse(im, 15.5, 15.5, 8.8, 7.2, COPPER_PATINA)
    ellipse(im, 14, 13.5, 5.2, 3.6, COPPER_HI)
    # Dark observation slit cutting up the dome
    rect(im, 15, 9, 19, 17, SLATE_DARK)
    # Protruding brass telescope barrel pointing skyward!
    line(im, 16, 14, 24, 6, BRONZE_HI)
    line(im, 17, 15, 25, 7, BRONZE_MID)
    px(im, 25, 6, EYE_CYAN_BRIGHT if active else GLASS_HI)
    if active:
        # Subtle starlight glint at lens tip
        px(im, 26, 5, EYE_GOLD_BRIGHT)
        px(im, 24, 4, EYE_CYAN_BRIGHT)
        px(im, 15, 23, EYE_GOLD_BRIGHT)
    return apply_dark_outline(im, OUTLINE)


def draw_chime_belfry(active: bool) -> Image.Image:
    """4: 共鳴鐘楼 (Chime Belfry) - graceful double-pillar stone arch suspending a golden bell."""
    im = new_canvas(32, 32)
    # Raised stone terrace steps
    rect(im, 6, 24, 25, 28, STONE_LO)
    rect(im, 8, 22, 23, 25, STONE_BODY)
    # Twin tall stone arch pillars
    rect(im, 8, 9, 11, 22, STONE_BODY)
    rect(im, 20, 9, 23, 22, STONE_BODY)
    vline(im, 8, 10, 21, STONE_LO)
    vline(im, 23, 10, 21, STONE_HI)
    # Curved pagoda-style bronze crossbeam roof
    rect(im, 5, 6, 26, 9, BRONZE_MID)
    hline(im, 7, 24, 5, BRONZE_HI)
    hline(im, 6, 25, 9, BRONZE_LO)
    # Hanging golden resonance bell (swings slightly when active!)
    bx = 16 if active else 15
    vline(im, 15, 9, 12, BRONZE_HI)
    rect(im, bx - 2, 12, bx + 2, 17, GOLD_AMBER if active else BRONZE_HI)
    hline(im, bx - 3, bx + 3, 17, EYE_GOLD_BRIGHT if active else GOLD_AMBER)
    px(im, bx, 18, EYE_GOLD_BRIGHT if active else BRONZE_LO)
    if active:
        # Crisp tiny harmonic arcs beside bell
        px(im, bx - 5, 14, EYE_GOLD_BRIGHT)
        px(im, bx + 5, 14, EYE_GOLD_BRIGHT)
        px(im, bx - 6, 15, BEACON_WARM)
        px(im, bx + 6, 15, BEACON_WARM)
    return apply_dark_outline(im, OUTLINE)


def draw_moss_nursery(active: bool) -> Image.Image:
    """5: 発光草の苗床 (Moss & Glow-Herb Nursery) - low stone planter frame with glass cloche & herbs."""
    im = new_canvas(32, 32)
    # Rectangular carved stone garden bed
    rect(im, 5, 19, 26, 27, STONE_BODY)
    hline(im, 5, 26, 19, STONE_HI)
    hline(im, 5, 26, 27, STONE_LO)
    # Rich sage moss soil inside bed
    rect(im, 7, 17, 24, 21, MOSS_BASE)
    for mx in (9, 14, 20, 22):
        px(im, mx, 18, MOSS_LIGHT)
    # Arched glass greenhouse dome ribs over planter
    ring(im, 15.5, 18, 9.2, 8.0, GLASS_HI)
    rect(im, 6, 19, 25, 28, (0, 0, 0, 0))  # trim bottom half of ring cleanly before redrawing planter
    # Re-paint solid stone bed cleanly in front of lower ring
    rect(im, 5, 19, 26, 27, STONE_BODY)
    hline(im, 5, 26, 19, STONE_HI)
    hline(im, 5, 26, 27, STONE_LO)
    rect(im, 7, 18, 24, 20, MOSS_BASE)
    # Translucent glass highlight stripes inside dome
    line(im, 10, 12, 12, 17, GLASS_DARK)
    line(im, 21, 12, 19, 17, GLASS_DARK)
    vline(im, 15, 9, 18, BRONZE_HI)
    # Growing miniature glow-herbs inside the cloche!
    vline(im, 11, 14, 18, MOSS_LIGHT)
    vline(im, 19, 13, 18, MOSS_LIGHT)
    vline(im, 15, 12, 18, MOSS_LIGHT)
    bud_col = EYE_GOLD_BRIGHT if active else BEACON_WARM
    px(im, 11, 13, BEACON_CYAN if active else MOSS_LIGHT)
    px(im, 19, 12, bud_col)
    ellipse(im, 15.5, 11.5, 1.5, 1.5, bud_col)
    if active:
        px(im, 13, 10, EYE_CYAN_BRIGHT)
        px(im, 18, 10, EYE_GOLD_BRIGHT)
    return apply_dark_outline(im, OUTLINE)


FACILITY_DRAWERS = [
    draw_solar_pylon,
    draw_cooling_fountain,
    draw_tinker_workshop,
    draw_star_observatory,
    draw_chime_belfry,
    draw_moss_nursery,
]


def generate_facilities(out_path: Path) -> None:
    fw, fh = 32, 32
    frames: list[Image.Image] = []
    for drawer in FACILITY_DRAWERS:
        frames.append(drawer(False))
        frames.append(drawer(True))
    sheet = new_canvas(fw * len(frames), fh)
    for idx, frame in enumerate(frames):
        sheet.paste(frame, (idx * fw, 0))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)
