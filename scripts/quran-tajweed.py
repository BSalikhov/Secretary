"""Makes public/quran/tajweed.txt: which letters of Tanzil's text have a colour, and which.

Usage: python3 -I scripts/quran-tajweed.py DRAWS EDITION
  DRAWS    draws/hafs-kfgqpc-1441/dar-al-maarifa-tahfeez.qtd from the npm package @quran.ws/tajweed-schemes 0.6.0
  EDITION  data/hafs.json from the npm package @quran.ws/text 1.0.0, the King Fahd Complex's text that the draws count in
The draws count letters in the King Fahd Complex's encoding. Ours is Tanzil's, so each word is matched letter by letter.
It stops if a word doesn't match, except for the few listed in docs/quran-texts.md, which are matched by their letters alone.
"""
import difflib, json, os, re, struct, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LETTER = re.compile('[\u0621-\u063A\u0641-\u064A\u0671]')
PAUSE = set('\u06D6\u06D7\u06D8\u06D9\u06DA\u06DB\u06DC\u06DE\u06E9')
# The eight entries of the printed legend.
GROUP = {'madd-lazim': 'a', 'madd-wajib': 'b', 'madd-jaiz': 'c', 'madd-2': 'd', 'madd-2-ya': 'd', 'madd-2-waw': 'd', 'qalqalah': 'h'}
group = lambda name: GROUP.get(name) or ('g' if 'tafkheem' in name else 'e' if name.startswith('ghunnah') else 'f' if re.match('silent|idgham|iqlab', name) else sys.exit(f'Unknown class {name}'))

def draws(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'QTD1' and b[4] == 1
    classes, surahs, records, size = b[5], *struct.unpack_from('<HII', b, 6)
    header = json.loads(b[16:16 + size])
    at = 16 + size + classes * 4
    counts = struct.unpack_from(f'<{surahs}H', b, at)
    at += (surahs * 2 + 3) // 4 * 4
    total = sum(counts)
    starts = struct.unpack_from(f'<{total + 1}I', b, at)
    at += (total + 1) * 4
    names = [group(c['id']) for c in header['classes']]
    rows = [[(b[o], b[o + 1], b[o + 2], names[b[o + 3] & 127], b[o + 3] > 127) for o in range(at + 4 * s, at + 4 * e, 4)] for s, e in zip(starts, starts[1:])]
    return counts, rows

def same_signs(word):
    """The word in Tanzil's encoding, each character with the place it came from."""
    out = [(c, i) for i, c in enumerate(word) if c not in PAUSE and c != '\u0640']
    def swap(frm, to, after=None):
        nonlocal out
        i = 0
        while i < len(out):
            if ''.join(c for c, _ in out[i:i + len(frm)]) == frm and (after is None or i + len(frm) < len(out) and out[i + len(frm)][0] in after):
                origin = [o for _, o in out[i:i + len(frm)]]
                out[i:i + len(frm)] = [(c, origin[min(k, len(origin) - 1)]) for k, c in enumerate(to)]
                i += len(to)
            else: i += 1
    swap('\u0652', '\u06DF'); swap('\u06E1', '\u0652')
    for a, b in ('\u08F0\u064B', '\u08F1\u064C', '\u08F2\u064D'): swap(a, b)
    small = '\u06E2\u06ED'
    swap('\u064E', '\u064B', small); swap('\u064F', '\u064C', small); swap('\u0650', '\u064D', small); swap('\u0650', '\u064D', '\u0655')if any(c in small for c, _ in out) else None
    swap('\u0623\u0653', '\u0654\u064E\u0627'); swap('\u064A\u0655', '\u0626'); swap('\u064A\u064D\u0655', '\u0626\u064D'); swap('\u065C', '\u06EA')
    return out

def letters(chars):
    """Groups of a letter and its marks: [letter, [(mark, place)], place]."""
    out = []
    for c, i in chars:
        if LETTER.match(c): out.append(['\u064A' if c == '\u0649' else c, [], i])
        elif out: out[-1][1].append((c, i))
    return out

def match(theirs, ours, where, loose):
    """For each place in their word, the places in ours."""
    a, b = letters(same_signs(theirs)), letters([(c, i) for i, c in enumerate(ours) if c not in PAUSE and c != '\u0640'])
    plain = lambda w: [(l, sorted(m for m, _ in marks)) for l, marks, _ in w]
    if plain(a) != plain(b):
        if not loose: sys.exit(f'{where}: {theirs} and {ours} differ')
        pairs = [(a[m.a + k], b[m.b + k]) for m in difflib.SequenceMatcher(None, [x[0] for x in a], [x[0] for x in b], False).get_matching_blocks() for k in range(m.size)]
    else: pairs = list(zip(a, b))
    to = {}
    for x, y in pairs:
        to.setdefault(x[2], set()).add(y[2])
        left = list(y[1])
        for mark, i in x[1]:
            hit = next((m for m in left if m[0] == mark), None)
            if hit: left.remove(hit); to.setdefault(i, set()).add(hit[1])
    return to

LOOSE = {(2, 72), (12, 11), (17, 7), (35, 43), (56, 23)}
counts, rows = draws(sys.argv[1])
edition = json.load(open(sys.argv[2], encoding='utf8'))
ends = edition['ayah_starts'] + [len(edition['words'])]
text = {(int(m[1]), int(m[2])): m[3] for m in re.finditer(r'^(\d+)\|(\d+)\|(.*)$', open(f'{ROOT}/public/quran/arabic.txt', encoding='utf8').read(), re.M)}
lines, n, lost = [], 0, 0
for surah, count in enumerate(counts, 1):
    for ayah in range(1, count + 1):
        verse, row = text[surah, ayah], rows[n]
        n += 1
        if ayah == 1 and surah not in (1, 9): verse = ' '.join(verse.split(' ')[4:])
        ours, at = [], 0
        for w in verse.split(' '):
            if LETTER.search(w): ours.append((w, at))
            at += len(w) + 1
        theirs = edition['words'][ends[n - 1]:ends[n]]
        if (surah, ayah) == (15, 7): ours[0:2] = [(verse[:ours[1][1] + len(ours[1][0])], 0)]  # One word there, two here.
        assert len(ours) == len(theirs), (surah, ayah, len(ours), len(theirs))
        colour = {}
        for word, first, last, kind, marks_only in row:
            # The source colours all of this word, in 10:51 and 10:91. The long vowel is its second letter, with the maddah.
            if (surah, ayah) in ((10, 51), (10, 91)) and kind == 'a': first, last = 2, 3
            w, start = ours[word - 1]
            to = match(theirs[word - 1], w, f'{surah}:{ayah}', (surah, ayah) in LOOSE)
            hit = set().union(*(to.get(i, set()) for i in range(first, last + 1)))
            if not hit: lost += 1; print('No letter for', surah, ayah, word, theirs[word - 1], first, last, kind)
            for i in hit: colour[start + i] = kind
        # A coloured letter takes the vowel, shadda or sukun written on it, as in print. The small alef, waw and ya are sounds of their own.
        for m in re.finditer('[\u0621-\u063A\u0641-\u064A\u0671][\u064B-\u0655\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]*', verse):
            if m.start() in colour:
                for i in range(m.start() + 1, m.end()): colour.setdefault(i, colour[m.start()])
        runs, prev = [], None
        for i in sorted(colour):
            if prev is not None and i == prev + 1 and runs[-1][2] == colour[i]: runs[-1][1] += 1
            else: runs.append([i, 1, colour[i]])
            prev = i
        lines.append(f'{surah}|{ayah}|' + ' '.join(f'{k}{i}' + (f'+{l}' if l > 1 else '') for i, l, k in runs))
head = """# Colours of the tajweed rules, for the letters of arabic.txt in this folder. Made by scripts/quran-tajweed.py.
# From @quran.ws/tajweed-schemes 0.6.0, scheme dar-al-maarifa-tahfeez, (c) 2026 Quranpedia, CC BY 4.0 (creativecommons.org/licenses/by/4.0).
# Changed: converted to the places in Tanzil's encoding, and classes with one printed legend joined.
# surah|verse|colour, first character counted from 0 (the basmala before a first verse is not counted), +length
"""
open(f'{ROOT}/public/quran/tajweed.txt', 'w', encoding='utf8').write(head + '\n'.join(lines) + '\n')
print(len(lines), 'verses,', sum(l.count(' ') + 1 for l in lines), 'coloured places,', lost, 'lost')
