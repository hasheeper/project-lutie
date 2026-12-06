"""Rebuild the nine aligned chamber plates. Requires psd-tools, Pillow and NumPy."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from psd_tools import PSDImage

ROOT = Path(__file__).resolve().parents[1] / "references/game-hud"
GROUPS = ((11, 2), (12, 13), (14,), (15,), (16,), (17,), (27,), (19,), (20, 24))


def read_plates(psd):
    by_id = {layer.layer_id: layer for layer in psd}
    plates = []
    for ids in GROUPS:
        plate = Image.new("RGBA", psd.size)
        for layer_id in ids:
            layer = by_id[layer_id]
            plate.alpha_composite(layer.topil().convert("RGBA"), (layer.left, layer.top))
        plates.append(np.array(plate))
    if plates[0][:, :, 3].min() != 255:
        raise ValueError("The far plate must be fully opaque")
    return plates


def box_sum(grid, radius):
    padded = np.pad(grid, radius)
    summed = np.pad(padded, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    w = radius * 2 + 1
    return summed[w:, w:] - summed[:-w, w:] - summed[w:, :-w] + summed[:-w, :-w]


def match_patch(plate, original, transmission):
    """Transfer low-frequency colour from exposed artwork to the reveal side only."""
    alpha = plate[:, :, 3]
    visible = (alpha >= 245) & (transmission >= .98)
    hidden = (alpha != 0) & (transmission < .9999)
    if not visible.any() or not hidden.any():
        return
    height, width = visible.shape
    # Compute the neighbourhood statistics on a 4 px grid, in a 68 px window.
    small = ((width + 3) // 4, (height + 3) // 4)

    def grid(v):
        return np.asarray(Image.fromarray(v.astype("float32")).resize(small, Image.Resampling.BOX))

    def full(v):
        return np.asarray(Image.fromarray(v.astype("float32")).resize((width, height), Image.Resampling.BILINEAR))

    weights = box_sum(grid(visible), 8)
    support = np.maximum(1, weights)
    confidence = full(np.clip(weights / 15, 0, 1))
    # At the first 2–3 px under an occluder, carry the colour of the exposed lip into the patch.
    edge_sample = Image.fromarray(visible.astype("uint8") * 255)
    close = np.asarray(edge_sample.filter(ImageFilter.BoxBlur(3)), dtype="float32") / 255
    feather = np.clip(close * 2, 0, 1)
    for c in range(3):
        base = plate[:, :, c].astype("float32")
        ref = original[:, :, c].astype("float32")

        def stats(v):
            mean = box_sum(grid(v * visible), 8) / support
            variance = box_sum(grid(v * v * visible), 8) / support - mean * mean
            return mean, np.sqrt(np.maximum(variance, 0))

        old, old_sd = stats(base)
        new, new_sd = stats(ref)
        gain = np.clip((new_sd + 3) / (old_sd + 3), .65, 1.5)
        corrected = base + confidence * (base * (full(gain) - 1) + full(new - old * gain))
        lip = Image.fromarray(np.where(visible, original[:, :, c], 0).astype("uint8"))
        near = np.asarray(lip.filter(ImageFilter.BoxBlur(3)), dtype="float32") / np.maximum(close, 1/255)
        corrected += (near - corrected) * feather
        plate[:, :, c][hidden] = np.clip(np.rint(corrected[hidden]), 0, 255)


def rebuild(plates, original):
    height, width = original.shape[:2]
    transmission = np.ones((height, width), dtype="float32")
    for plate in reversed(plates):
        match_patch(plate, original, transmission)
        transmission *= 1 - plate[:, :, 3] / np.float32(255)

    # At a feathered contour, the original already contains both foreground and background.
    # Keep the proposed underpaint as close as possible while solving source-over exactly.
    below = []
    stack = Image.new("RGBA", (width, height))
    for plate in plates:
        below.append(stack.convert("RGB"))
        stack.alpha_composite(Image.fromarray(plate))

    target = original.copy()
    exposed = np.ones((height, width), dtype=bool)
    for plate, under in zip(reversed(plates), reversed(below)):
        alpha = plate[:, :, 3]
        solid = exposed & (alpha == 255)
        plate[solid, :3] = target[solid]
        soft = exposed & (alpha > 0) & (alpha < 255)
        a = alpha[soft, None].astype("int32")
        t = target[soft].astype("int32") * 255
        rest = 255 - a
        lower = np.maximum(0, (t - 255*a + rest - 1) // rest)
        upper = np.minimum(255, t // rest)
        background = np.clip(np.asarray(under)[soft], lower, upper)
        plate[soft, :3] = (t - rest*background + a//2) // a
        target[soft] = background
        exposed[solid] = False


def regions(alpha, separate_plants):
    """Each plant gets its own root. Keep the nine delivered PNGs on the original canvas."""
    box = alpha.getbbox()
    if not separate_plants:
        return [box]
    has_ink = np.asarray(alpha).any(axis=0)
    columns = np.flatnonzero(has_ink)
    groups = np.split(columns, np.flatnonzero(np.diff(columns) > 10) + 1)
    parts = []
    for group in groups:
        left, right = int(group[0]), int(group[-1]) + 1
        _, top, _, bottom = alpha.crop((left, 0, right, alpha.height)).getbbox()
        parts.append((left, top, right, bottom))
    return parts


def export(psd_path, original_path, out):
    psd = PSDImage.open(psd_path)
    original = Image.open(original_path).convert("RGB")
    if psd.size != original.size:
        raise ValueError("Original and PSD must share the same canvas")
    plates = read_plates(psd)
    rebuild(plates, np.asarray(original))
    stack = Image.new("RGBA", original.size)
    out.mkdir(parents=True, exist_ok=True)
    manifest = {"size": psd.size, "regions": []}
    for i, plate in enumerate(plates, 1):
        image = Image.fromarray(plate)
        image.save(out / f"l{i:02}.png", compress_level=6)
        # Verify the published PNG, including its saved alpha.
        with Image.open(out / f"l{i:02}.png") as saved:
            stack.alpha_composite(saved)
        manifest["regions"].append(regions(image.getchannel("A"), i in (2, 8, 9)))
    difference = np.asarray(stack.convert("RGB")) != np.asarray(original)
    changed = int(difference.any(axis=2).sum())
    if changed:
        raise ValueError(f"Neutral composite differs at {changed} pixels")
    (out / "plates.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"{original.width} x {original.height}, nine plates, {changed} differing RGB pixels")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--psd", type=Path, default=ROOT/"backgrounds/source/observation-chamber.psd")
    p.add_argument("--original", type=Path, default=ROOT/"Koma-3-deep-bay.png")
    p.add_argument("--out", type=Path, default=ROOT/"backgrounds/observation")
    args = p.parse_args()
    export(args.psd, args.original, args.out)
