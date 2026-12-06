"""Register the nine-cell expression PSD against the shipped Lutie face.

Run with layer-rig/tools/psd/.venv/bin/python tools/import-expressions.py <source.psd> --closed-eye <reference.png>.
Re-running replaces the generated expression layers and retains the original art.
"""
import argparse
import json
from math import cos, radians, sin
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from psd_tools import PSDImage
from layer_rig_psd.slices import trim_stray_alpha_report


WORK = Path(__file__).resolve().parents[1] / "prototype/works/lutie"
# Registration reference, brow, eye components in drawing order, mouth.
CELLS = [
    (3, (9, "happy"), [(10, "eyes_happy")], (11, "smile_open")),
    (4, (12, "raised"), [(16, "sparkle_white"), (14, "sparkle_iris"),
                         (15, "sparkle_hi"), (13, "sparkle_lash")], (17, "small_o")),
    (5, (18, "squeeze"), [(19, "eyes_squeeze")], (20, "cat_w")),
    (23, (26, "flat"), [(27, "eyes_blank")], (25, "flat")),
    (29, (38, "worried"), [(39, "eyes_worried")], (40, "pout")),
    (30, (41, "dizzy"), [(42, "eyes_dizzy")], (43, "wavy")),
    (46, (52, "sad"), [(53, "eyes_teary")], (54, "sad")),
    (47, (55, "high"), [(56, "eyes_shock")], (57, "gasp_o")),
    (48, (58, "soft_droop"), [(59, "eyes_wet")], (60, "yummy")),
]
CONTROLS = [
    ("expr_brow_ctrl", "差分眉", "head", (842, 595)),
    ("expr_eye_ctrl", "差分眼眶", "head", (844, 624)),
    ("expr_sparkle_iris_ctrl", "星瞳视线", "expr_eye_ctrl", (844, 624)),
]


def read_json(path):
    return json.loads(path.read_text())


def write_json(path, doc):
    path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n")


def tint_ink(image, layer_id):
    if layer_id not in (52, 54, 55, 58, 60):
        return image
    rgba = np.array(image)
    rgb = rgba[:, :, :3].astype(float)
    peak = rgb.max(axis=2)
    neutral = ((rgb[:, :, 0] - rgb[:, :, 2]) < 20)
    weight = np.clip((72 - peak) / 32, 0, 1) * neutral * (rgba[:, :, 3] > 0)
    ink = np.array([78, 108, 108] if layer_id in (54, 60) else [64, 80, 90])
    target = ink + (rgb.mean(axis=2, keepdims=True) - 16) * .35
    rgba[:, :, :3] = np.rint(rgb + (target - rgb) * weight[:, :, None]).clip(0, 255)
    return Image.fromarray(rgba)


def registered(layer, reference, face_rect):
    ref = reference.topil().convert("RGBA")
    l, t, r, b = ref.getchannel("A").point(lambda a: 255 if a >= 40 else 0).getbbox()
    fx, fy, fw, fh = face_rect
    scale = (fw / (r - l) + fh / (b - t)) / 2
    image, dx, dy, _ = trim_stray_alpha_report(layer.topil().convert("RGBA"))
    image = tint_ink(image, layer.layer_id)
    x = fx + fw / 2 + (layer.left + dx - reference.left - (l + r) / 2) * scale
    y = fy + fh / 2 + (layer.top + dy - reference.top - (t + b) / 2) * scale
    w, h = round(x + image.width * scale) - round(x), round(y + image.height * scale) - round(y)
    return image.resize((w, h), Image.Resampling.LANCZOS), [round(x), round(y), w, h]


def fill_sparkle_white(white, rect, iris, iris_rect):
    """The source sclera has pupil-shaped holes. Extend its backing up to the iris outline."""
    underpaint = Image.new("RGBA", white.size)
    patch = Image.new("RGBA", iris.size, (251, 254, 249))
    patch.putalpha(iris.getchannel("A"))
    underpaint.alpha_composite(patch, (iris_rect[0] - rect[0], iris_rect[1] - rect[1]))
    underpaint.alpha_composite(white)
    return underpaint


def resting_lashes(reference, slices, original):
    """Matte the drawn lash fans and lid folds onto the matching 544px face study."""
    crop_x, crop_y = 576, 296
    size = (544, 544)
    src = np.asarray(Image.open(reference).convert("RGB").resize(size, Image.Resampling.LANCZOS), dtype=float)
    clean = Image.new("RGBA", size, "white")
    for layer in original:
        key = layer["layerId"]
        if key.startswith(("eye_white_", "iris_", "lash_", "lid_low_", "highlight_")):
            continue
        x, y = layer["rect"][:2]
        clean.alpha_composite(Image.open(slices / layer["texture"]).convert("RGBA"), (x-crop_x, y-crop_y))
    background = np.asarray(clean.convert("RGB"), dtype=float)
    # At the outer canthi the hair contour carries on vertically. Trace only the
    # lashes here. Use a soft matte from the unpainted face for the fine tips.
    outlines = [
        [(97,339),(111,338),(124,333),(128,329),(133,332),(141,336),
         (161,335),(191,333),(222,325),(225,348),(191,357),(155,363),
         (134,354),(128,347),(119,350),(121,346),(99,347)],
        [(310,327),(345,333),(381,334),(399,332),(406,328),(411,332),
         (416,338),(437,339),(436,346),(417,346),(419,351),(410,348),
         (395,355),(378,362),(337,357),(311,347)],
    ]
    mask = Image.new("L", size)
    for outline in outlines:
        ImageDraw.Draw(mask).polygon(outline, fill=255)
    within = np.asarray(mask.filter(ImageFilter.GaussianBlur(.55))) / 255
    ink = np.array([85, 102, 113])
    direction = background - ink
    weight = ((background - src) * direction).sum(axis=2) / np.maximum((direction * direction).sum(axis=2), 100)
    # Keep opaque ink at the canthi even where the dark outline already exists.
    dark = np.clip((145 - src[:, :, 1]) / 40, 0, 1)
    alpha = np.maximum(np.clip((weight-.05) / .86, 0, 1), dark) * within
    rgb = background + (src - background) / np.maximum(alpha[:, :, None], .015)
    pixels = np.dstack((np.rint(rgb).clip(0, 255), np.rint(alpha*255))).astype("uint8")
    result = Image.fromarray(pixels)
    l, t, r, b = result.getchannel("A").getbbox()
    return result.crop((l, t, r, b)), [crop_x+l, crop_y+t, r-l, b-t]


def make_overlay(kind, size):
    w, h = size
    y, x = np.mgrid[:h, :w]
    if kind == "blush":
        alpha = np.zeros((h, w))
        for cx, cy in ((70, 232), (280, 228)):
            blot = np.exp(-2 * (((x - cx) / 58) ** 2 + ((y - cy) / 34) ** 2))
            alpha += .58 * blot
            for offset in (-10, 0, 10):
                alpha += .11 * blot * np.exp(-((x - cx - offset - .4 * (y - cy)) / 1.1) ** 2)
        color = (255, 168, 152)
    else:
        alpha = np.interp(y / h, [0, .48, .66, 1], [.56, .26, 0, 0])
        alpha *= .98 + .02 * np.cos(x / 3)
        color = (42, 64, 82)
    image = Image.new("RGBA", size, color)
    image.putalpha(Image.fromarray(np.rint(255 * alpha.clip(0, 1)).astype("uint8")))
    return image


def slot(name, states):
    return dict(id=name, default=states[0], states=states,
                transitions=[{"from": a, "to": b, "minHoldMs": 0, "exitWindowMs": [0, 0]}
                             for a in states for b in states if a != b])


def build(psd, closed_eye, slices, stage):
    manifest = read_json(slices / "manifest.json")
    rig = read_json(slices / "rig.json")
    layers = {l.layer_id: l for l in PSDImage.open(psd).descendants() if l.kind == "pixel"}
    original = [l for l in manifest["layers"] if not l["layerId"].startswith("expr_")]
    face = next(l for l in original if l["layerId"] == "face")
    controls = {c[0] for c in CONTROLS}
    rig["bones"] = [b for b in rig["bones"] if b["boneId"] not in controls]
    bones = {b["boneId"]: b for b in rig["bones"]}

    def world(bone_id):
        if bone_id is None:
            return np.eye(3)
        bone = bones[bone_id]
        a = radians(bone["rotation"])
        local = [[cos(a), -sin(a), bone["x"]], [sin(a), cos(a), bone["y"]], [0, 0, 1]]
        return world(bone.get("parentBoneId")) @ local

    for name, label, parent, anchor in CONTROLS:
        x, y, _ = np.linalg.solve(world(parent), [*anchor, 1])
        bone = dict(boneId=name, name=label, parentBoneId=parent, x=round(x, 8),
                    y=round(y, 8), rotation=0, length=12)
        rig["bones"].append(bone)
        bones[name] = bone

    rig["bindings"] = [b for b in rig["bindings"] if not b["layerId"].startswith("expr_")]
    rig["layerSettings"] = [s for s in rig["layerSettings"] if not s["layerId"].startswith("expr_")]
    for setting in rig["layerSettings"]:
        if setting["layerId"].startswith("lash_up_"):
            setting["peekOpacity"] = 0.58
            setting["peekAfter"] = "sidelock_tip_l"
    for binding in rig["bindings"]:
        name = binding["layerId"]
        if name.startswith(("lid_low_", "eye_white_", "iris_", "highlight_", "lash_")):
            binding["variant"] = dict(slot="eye_expr", state="live")
        elif name in ("brow_r", "brow_l"):
            binding["variant"] = dict(slot="brow_expr", state="live")

    insertions = {}
    def add(key, image, rect, after, bone, variant, state, label, peek=None, clip=None):
        layer_id = "expr_" + key
        texture = "textures/" + layer_id + ".png"
        image.save(stage / texture)
        entry = dict(layerId=layer_id, name=label, groups=face["groups"], groupId=face["groupId"],
                     texture=texture, rect=rect, visible=False, opacity=1)
        insertions.setdefault(after, []).append(entry)
        x, y, w, h = rect
        translation = np.eye(3)
        translation[:2, 2] = [x, y]
        a = np.linalg.solve(world(bone), translation).round(8)
        rig["bindings"].append(dict(layerId=layer_id, pivot=[x+w/2, y+h/2], boneId=bone,
                                    restOffset=a[:2, :].T.flatten().tolist(), bindOrigin=[x, y],
                                    variant=dict(slot=variant, state=state)))
        if peek:
            rig["layerSettings"].append(dict(layerId=layer_id, peekOpacity=peek, peekAfter="sidelock_tip_l"))
        if clip:
            rig["layerSettings"].append(dict(layerId=layer_id, clipTo=clip))

    for ref, brow, eyes, mouth in CELLS:
        def extract(source):
            return registered(layers[source], layers[ref], face["rect"])
        i, key = brow
        add("brow_"+key, *extract(i), "brow_l", "expr_brow_ctrl", "brow_expr", key, layers[i].name, peek=.42)
        i, key = mouth
        add("mouth_"+key, *extract(i), "mouth", "mouth", "mouth_"+key, "on", layers[i].name)
        for i, key in eyes:
            iris = key in ("sparkle_iris", "sparkle_hi")
            state = "sparkle" if key.startswith("sparkle_") else key.removeprefix("eyes_")
            image, rect = extract(i)
            if key == "sparkle_white":
                image = fill_sparkle_white(image, rect, *extract(14))
            eye_peek = .56 if key in ("eyes_happy", "eyes_squeeze", "sparkle_lash") else (
                .18 if key.startswith("eyes_") else None
            )
            add(key, image, rect, "highlight_l", "expr_sparkle_iris_ctrl" if iris else "expr_eye_ctrl",
                "eye_expr", state, layers[i].name, peek=eye_peek, clip="expr_sparkle_white" if iris else None)
    add("blink_lashes", *resting_lashes(closed_eye, slices, original), "highlight_l",
        "expr_eye_ctrl", "eye_closure", "on", "闭合眼睑与睫毛", peek=.56)
    insertions["highlight_l"].sort(key=lambda l: not l["layerId"].startswith("expr_sparkle_"))
    for kind, label in (("blush", "透光颊晕"), ("strain", "深水额影")):
        add("fx_"+kind, make_overlay(kind, tuple(face["rect"][2:])), face["rect"], "face",
            "head", "face_"+kind, "on", label, clip="face")
    manifest["layers"] = [item for l in original for item in [l, *insertions.get(l["layerId"], [])]]
    declared = [
        slot("eye_expr", ["live", "happy", "sparkle", "squeeze", "blank", "worried", "dizzy", "teary", "shock", "wet"]),
        slot("brow_expr", ["live", *[b[1] for _, b, _, _ in CELLS]]),
        *[slot("mouth_"+m[1], ["none", "on"]) for _, _, _, m in CELLS],
        slot("face_blush", ["none", "on"]), slot("face_strain", ["none", "on"]),
        slot("eye_closure", ["none", "on"])]
    owned = {s["id"] for s in declared}
    rig["semantics"]["slots"] = [s for s in rig["semantics"]["slots"] if s["id"] not in owned] + declared
    write_json(stage / "manifest.json", manifest)
    write_json(stage / "rig.json", rig)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("psd", type=Path)
    parser.add_argument("--closed-eye", type=Path, required=True)
    parser.add_argument("--work", type=Path, default=WORK)
    args = parser.parse_args()
    slices = args.work / "slices"
    with TemporaryDirectory(dir=slices) as tmp:
        stage = Path(tmp)
        (stage / "textures").mkdir()
        build(args.psd, args.closed_eye, slices, stage)
        for file in sorted((stage / "textures").glob("*.png")):
            file.replace(slices / "textures" / file.name)
        for name in ("manifest.json", "rig.json"):
            (stage / name).replace(slices / name)
