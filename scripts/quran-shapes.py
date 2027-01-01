"""Makes public/quran/shapes.json: the outline of every word of arabic.txt, as the font Amiri Quran draws it.

Usage: python3 scripts/quran-shapes.py FONT      (needs fonttools and uharfbuzz 0.50 or later)
  FONT  AmiriQuran_400Regular.ttf, version 1.003, from the npm package @expo-google-fonts/amiri-quran
Browsers can't colour a mark apart from its letter, and some place stacked marks wrongly. An outline looks the same everywhere.
It stops if a word has a sign that the font lacks, or if a letter would be lost.
"""
import json, os, re, sys
import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
text = open(f'{ROOT}/public/quran/arabic.txt', encoding='utf8').read()
word = re.compile('[\u0621-\u064a]')

def pieces(verse):
    """Words with the signs that stand alone beside them, as lineUp in src/lib/quranTexts.ts."""
    out = []
    for w in verse.split(' '):
        if out and (not word.search(w) and w != '\u06de' or out[-1] == '\u06de'): out[-1] += ' ' + w
        else: out.append(w)
    return out

words = {}
for surah, ayah, verse in re.findall(r'^(\d+)\|(\d+)\|(.*)$', text, re.M):
    if ayah == '1' and surah not in ('1', '9'):
        first = verse.split(' ')
        for w in first[:4]: words[w] = None
        verse = ' '.join(first[4:])
    for w in pieces(verse): words[w] = None

tt, face = TTFont(sys.argv[1]), hb.Face(hb.Blob.from_file_path(sys.argv[1]))
font, glyphs, names, paths = hb.Font(face), tt.getGlyphSet(), tt.getGlyphOrder(), {}
assert face.upem == 1000

def outline(gid):
    """A path of relative steps, so that it can start anywhere. y goes down, as in SVG."""
    pen, out, at, start = DecomposingRecordingPen(glyphs), '', (0, 0), (0, 0)
    glyphs[names[gid]].draw(pen)
    def step(letter, points):
        nonlocal at, out
        out += letter + ' '.join(f'{round(x - at[0])} {round(at[1] - y)}' for x, y in points)
        at = points[-1]
    for name, points in pen.value:
        if name == 'moveTo': step('m', points); start = at
        elif name == 'lineTo': step('l', points)
        elif name == 'curveTo': step('c', points)
        elif name == 'qCurveTo':
            # Points between two control points are implied in this format.
            *off, last = points
            for i, p in enumerate(off): step('q', [p, last if i == len(off) - 1 else tuple(round((a + b) / 2) for a, b in zip(p, off[i + 1]))])
        elif name == 'closePath': out += 'z'; at = start
    return out.replace(' -', '-')

shapes = {}
for w in words:
    buf = hb.Buffer(); buf.add_str(w); buf.guess_segment_properties(); buf.cluster_level = hb.BufferClusterLevel.CHARACTERS
    hb.shape(font, buf)
    x, out = 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        assert info.codepoint, f'No glyph for {w}'
        if info.codepoint not in paths: paths[info.codepoint] = outline(info.codepoint)
        if paths[info.codepoint]: out += [info.codepoint, x + pos.x_offset, -pos.y_offset, info.cluster]
        x += pos.x_advance
    lost = [c for i, c in enumerate(w) if word.match(c) and i not in out[3::4]]
    assert not lost, (w, lost)
    shapes[w] = [x, *out]
short = {gid: n for n, gid in enumerate(g for g in paths if paths[g])}
for s in shapes.values():
    for i in range(1, len(s), 4): s[i] = short[s[i]]
made = {'from': 'Outlines of Amiri Quran 1.003, (c) 2010-2022 The Amiri Project Authors, SIL Open Font License 1.1. Made by scripts/quran-shapes.py',
        'glyphs': [paths[g] for g in short], 'words': shapes}
json.dump(made, open(f'{ROOT}/public/quran/shapes.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(shapes), 'words,', len(short), 'glyphs')
