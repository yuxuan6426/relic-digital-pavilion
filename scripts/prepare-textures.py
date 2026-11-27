import sys
import json
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None


def save_webp(img: Image.Image, out_path: Path, quality: int) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_path), format="WEBP", quality=quality, method=4)


def make_basecolor(src: Path, size: int, out_path: Path, quality: int) -> None:
    with Image.open(src) as im:
        rgb = im.convert("RGB").resize((size, size), Image.Resampling.LANCZOS)
        save_webp(rgb, out_path, quality)


def make_normal_direct(src: Path, size: int, out_path: Path, quality: int) -> None:
    with Image.open(src) as im:
        rgb = im.convert("RGB").resize((size, size), Image.Resampling.LANCZOS)
        save_webp(rgb, out_path, quality)


def make_normal_from_bump(src: Path, size: int, strength: float, out_path: Path, quality: int) -> None:
    with Image.open(src) as im:
        gray = im.convert("L").resize((size, size), Image.Resampling.LANCZOS)
        h = np.asarray(gray, dtype=np.float32) / 255.0

    # Vectorized 3x3 Sobel height -> tangent-space normal
    p = np.pad(h, 1, mode="edge")
    tl, t, tr = p[:-2, :-2], p[:-2, 1:-1], p[:-2, 2:]
    l, r = p[1:-1, :-2], p[1:-1, 2:]
    bl, b, br = p[2:, :-2], p[2:, 1:-1], p[2:, 2:]

    dx = ((tr + 2.0 * r + br) - (tl + 2.0 * l + bl)) * 0.25
    dy = ((bl + 2.0 * b + br) - (tl + 2.0 * t + tr)) * 0.25

    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nx *= inv_len
    ny *= inv_len
    nz *= inv_len

    rgb_arr = np.stack(
        [
            np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
        ],
        axis=-1,
    ).astype(np.uint8)

    save_webp(Image.fromarray(rgb_arr, mode="RGB"), out_path, quality)


def make_orm_packed(occ_src: Path, rough_src: Path, metal_src: Path, size: int, out_path: Path, quality: int) -> None:
    with Image.open(occ_src) as io:
        occ = np.asarray(io.convert("L").resize((size, size), Image.Resampling.BILINEAR), dtype=np.uint8)
    with Image.open(rough_src) as ir:
        rough = np.asarray(ir.convert("L").resize((size, size), Image.Resampling.BILINEAR), dtype=np.uint8)
    with Image.open(metal_src) as im:
        metal = np.asarray(im.convert("L").resize((size, size), Image.Resampling.BILINEAR), dtype=np.uint8)

    orm = np.stack([occ, rough, metal], axis=-1)
    save_webp(Image.fromarray(orm, mode="RGB"), out_path, quality)


def make_orm_from_spec(spec_src: Path, mode: str, size: int, out_path: Path, quality: int) -> None:
    with Image.open(spec_src) as im:
        s = np.asarray(im.convert("L").resize((size, size), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    occ = np.full(s.shape, 255, dtype=np.uint8)
    if mode == "bronze":
        rough = np.clip((0.80 - s * 0.50) * 255.0, 60, 232).astype(np.uint8)
        metal = np.clip((0.22 + s * 0.56) * 255.0, 46, 226).astype(np.uint8)
    elif mode == "ceramic":
        rough = np.clip((0.46 - s * 0.28) * 255.0, 36, 160).astype(np.uint8)
        metal = np.full(s.shape, 10, dtype=np.uint8)
    else:
        rough = np.clip((0.76 - s * 0.44) * 255.0, 66, 220).astype(np.uint8)
        metal = np.clip((s * 0.54) * 255.0, 20, 176).astype(np.uint8)

    orm = np.stack([occ, rough, metal], axis=-1)
    save_webp(Image.fromarray(orm, mode="RGB"), out_path, quality)


def main() -> None:
    spec_file = Path(sys.argv[1])
    jobs = json.loads(spec_file.read_text(encoding="utf-8"))

    for job in jobs:
        jid = job["id"]
        base_dir = Path(job["baseDir"])
        cache_dir = Path(job["cacheDir"])
        tex = job["textures"]
        print(f"  [Texture] Processing {jid} PBR maps (HD + Mobile WebP)...", flush=True)

        make_basecolor(base_dir / tex["baseColor"], 3072, cache_dir / f"{jid}-hd-base.webp", 86)
        make_basecolor(base_dir / tex["baseColor"], 1024, cache_dir / f"{jid}-mob-base.webp", 80)

        if tex.get("normal"):
            make_normal_direct(base_dir / tex["normal"], 2048, cache_dir / f"{jid}-hd-norm.webp", 84)
            make_normal_direct(base_dir / tex["normal"], 1024, cache_dir / f"{jid}-mob-norm.webp", 78)
        elif tex.get("bump"):
            strength = float(tex.get("bumpStrength", 2.6))
            make_normal_from_bump(base_dir / tex["bump"], 2048, strength, cache_dir / f"{jid}-hd-norm.webp", 84)
            make_normal_from_bump(base_dir / tex["bump"], 1024, strength, cache_dir / f"{jid}-mob-norm.webp", 78)

        if tex.get("occlusion") and tex.get("roughness") and tex.get("metalness"):
            make_orm_packed(
                base_dir / tex["occlusion"],
                base_dir / tex["roughness"],
                base_dir / tex["metalness"],
                2048,
                cache_dir / f"{jid}-hd-orm.webp",
                84,
            )
            make_orm_packed(
                base_dir / tex["occlusion"],
                base_dir / tex["roughness"],
                base_dir / tex["metalness"],
                1024,
                cache_dir / f"{jid}-mob-orm.webp",
                78,
            )
        elif tex.get("specularToOrm"):
            mode = tex.get("specMode", "bronze")
            make_orm_from_spec(base_dir / tex["specularToOrm"], mode, 2048, cache_dir / f"{jid}-hd-orm.webp", 84)
            make_orm_from_spec(base_dir / tex["specularToOrm"], mode, 1024, cache_dir / f"{jid}-mob-orm.webp", 78)


if __name__ == "__main__":
    main()
