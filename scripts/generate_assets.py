"""
Master Asset Pipeline for Robot Sanctuary.
Generates:
- public/assets/terrain/tileset.png
- public/assets/objects/objects.png
- public/assets/robots/<species_id>.png (4-frame horizontal sprite sheets)
Also validates that every generated robot species has a unique silhouette mask.
"""

from pathlib import Path
from PIL import Image
from draw_eggs import generate_eggs
from draw_facilities import generate_facilities
from draw_terrain_objects import generate_objects, generate_tileset
from sprites_phase1 import generate_phase1_robots


def verify_unique_silhouettes(robots_dir: Path) -> None:
    masks: dict[bytes, str] = {}
    pngs = sorted(robots_dir.glob("*.png"))
    for p in pngs:
        im = Image.open(p).convert("RGBA")
        # Extract frame 0 alpha silhouette normalized to 48x48
        fw = im.width // 4
        fh = im.height
        f0 = im.crop((0, 0, fw, fh))
        pixels = getattr(f0, "get_flattened_data", f0.getdata)()
        alpha = bytes(1 if px[3] > 0 else 0 for px in pixels)
        sig = f"{fw}x{fh}:".encode() + alpha
        if sig in masks:
            raise ValueError(f"Duplicate silhouette detected between {p.stem} and {masks[sig]}!")
        masks[sig] = p.stem
    print(f"[OK] Verified {len(pngs)} unique robot sprite sheets (zero duplicate silhouettes).")


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    assets_dir = root / "public" / "assets"
    robots_dir = assets_dir / "robots"

    generate_tileset(assets_dir / "terrain" / "tileset.png")
    generate_objects(assets_dir / "objects" / "objects.png")
    generate_eggs(assets_dir / "objects" / "eggs.png")
    generate_facilities(assets_dir / "facilities" / "facilities.png")
    print("[OK] Generated terrain/tileset.png, objects/objects.png, objects/eggs.png, and facilities/facilities.png")

    all_ids: list[str] = []
    all_ids.extend(generate_phase1_robots(robots_dir))

    # Optional later phases (imported dynamically as each phase is built)
    try:
        from sprites_phase2 import generate_phase2_robots  # type: ignore

        all_ids.extend(generate_phase2_robots(robots_dir))
    except ImportError:
        pass

    try:
        from sprites_phase3 import generate_phase3_robots  # type: ignore

        all_ids.extend(generate_phase3_robots(robots_dir))
    except ImportError:
        pass

    try:
        from sprites_phase4 import generate_phase4_robots  # type: ignore

        all_ids.extend(generate_phase4_robots(robots_dir))
    except ImportError:
        pass

    try:
        from sprites_phase5 import generate_phase5_robots  # type: ignore

        all_ids.extend(generate_phase5_robots(robots_dir))
    except ImportError:
        pass

    print(f"[OK] Generated {len(all_ids)} robot sprite sheets: {', '.join(all_ids)}")
    verify_unique_silhouettes(robots_dir)


if __name__ == "__main__":
    main()
