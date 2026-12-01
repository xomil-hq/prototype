"""Builds a tiny icon font with only the Material Community icons the app uses.

The full MaterialCommunityIcons.ttf is ~1.3 MB; the app uses a handful of icons.
Run after adding an icon name to ICONS (needs: pip install fonttools):
    python scripts/subset-icons.py
Writes assets/fonts/flames-icons.ttf and src/flames-icons.json (name -> codepoint).
"""
import json, pathlib
from fontTools import subset

ICONS = [
    "fire", "table-furniture", "auto-fix", "silverware-fork-knife", "glass-cocktail",
    "gift-outline", "star-four-points", "lock-outline",
]

root = pathlib.Path(__file__).resolve().parent.parent
vendor = root / "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons"
glyphs = json.loads((vendor / "glyphmaps/MaterialCommunityIcons.json").read_text())
missing = [n for n in ICONS if n not in glyphs]
if missing:
    raise SystemExit(f"Unknown icon names: {missing}")
used = {n: glyphs[n] for n in ICONS}

opts = subset.Options()
opts.layout_features = []
opts.name_IDs = ["*"]
opts.notdef_outline = True
font = subset.load_font(str(vendor / "Fonts/MaterialCommunityIcons.ttf"), opts)
sub = subset.Subsetter(opts)
sub.populate(unicodes=list(used.values()))
sub.subset(font)
out = root / "assets/fonts/flames-icons.ttf"
subset.save_font(font, str(out), opts)
(root / "src/flames-icons.json").write_text(json.dumps(used, indent=2) + "\n")
print(f"{out.relative_to(root)}: {out.stat().st_size} bytes, {len(used)} icons")
