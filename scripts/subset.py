#!/usr/bin/env python3
"""Use Fusion Pixel 12px monospaced zh_hans.ttf (OFL) for the bundled UI subset."""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
code = ''.join(p.read_text() for p in [*Path("src").glob("*.js"),Path("src/index.html"),Path("courts.json")])
chars = {ord(c) for c in code if ord(c)>127}|set(range(32,127))|set(range(0x2500,0x25ff))|set(range(0x2190,0x21a0))
f = TTFont(sys.argv[1])
print("Missing:", "".join(chr(c) for c in sorted(set(map(ord,code))-f.getBestCmap().keys()) if c>127))
s = subset.Subsetter(); s.populate(unicodes=chars); s.subset(f)
f.flavor="woff"
f.save("src/fonts/Night.woff")

