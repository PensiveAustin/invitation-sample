#!/usr/bin/env python3
"""Prepare the dress-code mannequin PNGs for the "What to wear" section.

    python3 tools/prepare-dress-images.py  <folder with the 10 original PNGs>  [images/dress]

Needs: pip install pillow numpy scipy

The originals are NOT modified. For every file this script only does three things, and never
repaints, recolours, rescales or adds a background to the clothing:

1. Suits: makes the fake "transparency checkerboard" that was baked into the arm gaps
   (opaque grey/white squares) and a torn neck remnant truly transparent.
2. All files: deletes everything not connected to the garment itself (stray edges of neighbouring
   garments, stand fragments, loose scraps), plus thin sliver remnants on the outer sleeves of the suits.
3. Trims each file to its garment and re-centres it on one shared transparent canvas per set
   (gowns / suits), so the figure does not jump sideways when the colour changes.

Output names follow CONFIG.dress ({id}-{her|him}.webp). There is no chocolate gown in the supplied set.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "images/dress")
OUT.mkdir(parents=True, exist_ok=True)

# colour id -> original file stem
HER = {"olive": "her-gown-deep-olive", "sage": "her-gown-muted-sage",
       "champagne": "her-gown-warm-champagne", "rose": "her-gown-dusty-rose"}
HIM = {"olive": "him-suit-deep-olive", "sage": "him-suit-muted-sage",
       "champagne": "him-suit-warm-champagne", "chocolate": "him-suit-chocolate-brown",
       "rose": "him-suit-dusty-rose"}
# ivory gown is deliberately not exported: guests are asked to leave ivory to the couple.

POCKET = (slice(95, 145), slice(195, 270))   # white pocket square on the suit: always kept
MARGIN = 6                                   # transparent px kept around the garment


def label(mask):
    return ndi.label(mask, structure=np.ones((3, 3)))


def keep_largest(a, thr=40, halo=2):
    """Keep only the main garment. Connectivity is judged on solid pixels (alpha > thr) because faint
    haze links the loose scraps to the garment; a small halo keeps the garment's soft edge."""
    solid = a[..., 3] > thr
    lab, n = label(solid)
    area = ndi.sum(solid, lab, range(1, n + 1))
    main = lab == 1 + int(np.argmax(area))
    zone = ndi.binary_dilation(main, structure=np.ones((3, 3)), iterations=halo)
    a[~zone, 3] = 0


def trim_edge_slivers(a, strip=34, erode=4):
    """Suits only: remove thin matte remnants and flat tabs hanging off the outer sleeves (left over from the
    sheet's crop line). They are thinner than the sleeve, so eroding the solid mask disconnects them from the
    arm; the arm is then grown back to its own edge. Only the outer `strip` px on each side are changed,
    so lapels, tie, cuffs and shoes are never touched."""
    solid = a[..., 3] > 40
    ys, xs = np.where(solid)
    x0, x1 = xs.min(), xs.max()
    core = ndi.binary_erosion(solid, structure=np.ones((3, 3)), iterations=erode)
    lab, n = label(core)
    area = ndi.sum(core, lab, range(1, n + 1))
    main = lab == 1 + int(np.argmax(area))
    zone = ndi.binary_dilation(main, structure=np.ones((3, 3)), iterations=erode + 1)
    cols = np.arange(a.shape[1])
    edge = (cols < x0 + strip) | (cols > x1 - strip)
    a[(~zone) & edge[None, :], 3] = 0


def clear_baked_checkerboard(a):
    rgb = a[..., :3].astype(int)
    mx, mn = rgb.max(2), rgb.min(2)
    sat = (mx - mn) / np.maximum(mx, 1)
    cand = (a[..., 3] > 200) & (sat < 0.10) & (mx > 150)          # neutral, light, opaque
    lab, n = label(cand)
    removed = np.zeros(cand.shape, bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = lab[sl] == i
        inside_pocket = (sl[0].start >= POCKET[0].start and sl[0].stop <= POCKET[0].stop and
                         sl[1].start >= POCKET[1].start and sl[1].stop <= POCKET[1].stop)
        if m.sum() >= 400 and not inside_pocket:
            removed[sl] |= m
    # light anti-aliased fringe left on the garment edge next to a removed patch
    ring = ndi.binary_dilation(removed, iterations=2) & ~removed
    fringe = ring & (a[..., 3] > 0) & (sat < 0.16) & (mx > 120)
    removed |= fringe
    a[removed, 3] = 0
    return int(removed.sum())


def load(stem, suit):
    a = np.array(Image.open(SRC / f"{stem}.png").convert("RGBA"))
    n = clear_baked_checkerboard(a) if suit else 0
    if suit:
        trim_edge_slivers(a)
    keep_largest(a)   # drop detached scraps: neck remnant, edge slivers of the neighbouring garment, stand fragments
    return a, n


def trim(a):
    ys, xs = np.where(a[..., 3] > 10)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def export(group, suit, who):
    tiles = {}
    for cid, stem in group.items():
        a, n = load(stem, suit)
        tiles[cid] = trim(a)
        print(f"  {stem}: cleared {n} baked px, garment {tiles[cid].shape[1]}x{tiles[cid].shape[0]}")
    W = max(t.shape[1] for t in tiles.values()) + 2 * MARGIN
    H = max(t.shape[0] for t in tiles.values()) + 2 * MARGIN
    for cid, t in tiles.items():
        canvas = np.zeros((H, W, 4), np.uint8)
        y0, x0 = (H - t.shape[0]) // 2, (W - t.shape[1]) // 2
        canvas[y0:y0 + t.shape[0], x0:x0 + t.shape[1]] = t
        Image.fromarray(canvas, "RGBA").save(OUT / f"{cid}-{who}.webp", "WEBP", quality=82, method=6)
    print(f"  -> {who}: {len(tiles)} files on a {W}x{H} canvas")


print("Her"); export(HER, False, "her")
print("Him"); export(HIM, True, "him")
