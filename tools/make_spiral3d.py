# Builds spiral-3d.html from spiral.html: same game, drawn by spiral-gl.js (Three.js / WebGL). Re-run after any spiral.html change.
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'spiral.html').read_text()
mark = "  return { cam, size, proj, unprojZ, look,"
i = s.index(mark); j = s.index('</script>', i)
s = s[:j] + "window.R3 = R3; window.Field = Field;\n" + s[j:]
tail = '''<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
<script type="module" src="/spiral-gl.js?v=1"></script>
'''
k = s.rindex('</body>'); s = s[:k] + tail + s[k:]
s = s.replace('<title>', '<meta name="robots" content="noindex"><title>', 1)
(root / 'spiral-3d.html').write_text(s)
print('ok', len(s))
