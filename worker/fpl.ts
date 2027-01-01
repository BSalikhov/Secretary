// Passes on public answers of Fantasy Premier League, which browsers can't read from another site.
// Large answers are neither opened nor cut down here: the free plan has too little processor time for that.
const HOUR = 3600
const json = (body: unknown, status: number) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** Only these addresses, and only with numbers in them. With it, how long one copy serves everyone, in seconds. */
const ROUTES: [RegExp, string, number][] = [
  [/^players$/, 'bootstrap-static/', HOUR / 4],
  [/^fixtures$/, 'fixtures/', HOUR],
  // Asked for only when a gameweek is finished and checked.
  [/^gameweek\/([1-9]|[12]\d|3[0-8])$/, 'event/$1/live/', 7 * 24 * HOUR],
  [/^team\/([1-9]\d{0,9})$/, 'entry/$1/', 60],
  [/^(history|transfers)\/([1-9]\d{0,9})$/, 'entry/$2/$1/', 60],
  [/^picks\/([1-9]\d{0,9})\/([1-9]|[12]\d|3[0-8])$/, 'entry/$1/event/$2/picks/', 60],
]

export async function handleFpl(req: Request, path: string, base = 'https://fantasy.premierleague.com'): Promise<Response> {
  const ours = path.replace(/^\/api\/fpl\/?/, ''), route = ROUTES.find(([r]) => r.test(ours))
  if (!route || req.method !== 'GET') return json({ error: 'Not found' }, 404)
  const [pattern, theirs, seconds] = route
  let res: Response
  try {
    res = await fetch(`${base}/api/${ours.replace(pattern, theirs)}`, {
      headers: { accept: 'application/json' }, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': seconds, '400-599': 0 } },
    } as RequestInit)
  } catch { return json({ error: 'FPL can\'t be reached' }, 502) }
  if (res.status === 404) return json({ error: 'No such team' }, 404)
  if (!res.ok) return json({ error: `FPL answered ${res.status}` }, 502)
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' })
  // Packed as it came, so that it is passed on without unpacking. The other tells whether the shared copy was used.
  for (const h of ['content-encoding', 'cf-cache-status']) { const v = res.headers.get(h); if (v) headers.set(h, v) }
  return new Response(res.body, { headers })
}
