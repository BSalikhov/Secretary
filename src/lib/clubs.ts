/** Two colours for each club, by FPL's short name, to tell them apart in a stripe. No crests and no kits. No text stands on them. */
const COLOURS: Record<string, [string, string]> = {
  ARS: ['#d8232f', '#fff'], AVL: ['#6d1f3f', '#95bfe5'], BOU: ['#b3161f', '#111'], BRE: ['#fff', '#d2121f'], BHA: ['#1b58b8', '#fff'], BUR: ['#6c1d45', '#99d6ea'], CHE: ['#1c3fa0', '#dba111'], COV: ['#7cc3ee', '#12284c'],
  CRY: ['#1b458f', '#c4122e'], EVE: ['#16387f', '#fff'], FUL: ['#f5f5f5', '#111'], HUL: ['#f39a1e', '#111'], IPS: ['#2a4fb0', '#de2c37'], LEE: ['#fff', '#ffcd00'], LEI: ['#1b4fa5', '#fdbe11'], LIV: ['#b8101f', '#f6eb61'], MCI: ['#7ab6e2', '#1c2c5b'],
  MUN: ['#c9151f', '#fbe122'], NEW: ['#222', '#fff'], NFO: ['#cf1020', '#fff'], SOU: ['#d71920', '#fff'], SUN: ['#fff', '#e1201c'], TOT: ['#fff', '#132257'], WHU: ['#7a263a', '#1bb1e7'], WOL: ['#fdb913', '#231f20'],
}
/** A club that is new to us has no stripe. */
export const clubColours = (code: string) => { const c = COLOURS[code]; return c && { '--a': c[0], '--b': c[1] } }
