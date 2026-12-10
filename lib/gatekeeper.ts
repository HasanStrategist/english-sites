/**
 * The gatekeeper runs in the Cloudflare Worker before Next.js starts (see worker.ts).
 * It looks only at the address, never at Sanity or the cache, and answers three kinds
 * of request on the spot so they cost about a millisecond instead of a full page render:
 *
 *   1. Bot probes for files a hacked site might leak (/.env, /wp-login.php, /backup.sql…)
 *      → a tiny plain 404.
 *   2. The www. address or plain http:// → a 301 to https:// without www, so every site has
 *      one address (no duplicate pages in Google).
 *   3. /favicon.ico (browsers ask for it on their own; the real icon is set in each page's
 *      <head>) → a tiny 404 that browsers may keep for a day.
 *
 * Everything else, including every article, category, Studio and API address, passes through.
 *
 * Adding a new route whose address contains a dot (like /feed.xml)? Add it to FILE_ROUTES,
 * otherwise the gatekeeper answers it with 404.
 */

/** Addresses with a dot that the site really serves. Everything else with a dot is a probe. */
const FILE_ROUTES = new Set(['/robots.txt', '/ads.txt', '/sitemap.xml', '/indexnow-key.txt', '/search-index.json'])
const FILE_ROUTE_PATTERNS = [/^\/sitemap\/[a-z0-9-]+\.xml$/]

/** Never touched: Next.js files, Studio, API (Sanity webhook, contact form), Cloudflare internals. */
const PASS_PREFIXES = ['/_next/', '/studio', '/api/', '/cdn-cgi/']

/** First address segments that are never an article, category or page on these sites. */
const PROBE_SEGMENTS = new Set([
  'admin',
  'administrator',
  'backup',
  'backups',
  'bugbounty',
  'security-bugbounty',
  'cgi-bin',
  'phpmyadmin',
  'pma',
  'wp',
  'wordpress',
  'xmlrpc',
  'vendor',
  'actuator',
  'server-status',
  'owa',
  'autodiscover',
])

const LOCAL_HOSTS = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/

function notFound(maxAge: number): Response {
  return new Response('Not found', {
    status: 404,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': `public, max-age=${maxAge}`,
      'x-robots-tag': 'noindex',
    },
  })
}

/** True for addresses no page on these sites can have. */
export function isProbe(pathname: string): boolean {
  const path = pathname.toLowerCase()
  if (path === '/') return false
  const segments = path.split('/').filter(Boolean)
  // Hidden files and folders: /.env, /.git/config, /.well-known/… (none are served here)
  if (segments.some((s) => s.startsWith('.'))) return true
  // /_netrc, /_redis … (Next's own /_next is passed through before this runs)
  if (segments[0]?.startsWith('_')) return true
  if (segments[0] && (PROBE_SEGMENTS.has(segments[0]) || segments[0].startsWith('wp-'))) return true
  // A dot in the last segment means a file name; only the site's real files are allowed.
  const last = segments[segments.length - 1] ?? ''
  if (last.includes('.')) return !(FILE_ROUTES.has(path) || FILE_ROUTE_PATTERNS.some((re) => re.test(path)))
  return false
}

/** A Response to send straight away, or null to let Next.js handle the request. */
export function gatekeep(request: Request): Response | null {
  const url = new URL(request.url)
  const path = url.pathname
  if (PASS_PREFIXES.some((p) => path.startsWith(p))) return null

  if (path === '/favicon.ico') return notFound(86400)
  if (isProbe(path)) return notFound(3600)

  const host = url.hostname.toLowerCase()
  if (LOCAL_HOSTS.test(host) || host.endsWith('.workers.dev')) return null
  const wantHost = host.startsWith('www.') ? host.slice(4) : host
  if (url.protocol === 'http:' || wantHost !== host) {
    const target = `https://${wantHost}${url.pathname}${url.search}`
    // 301 for normal page requests; 308 keeps the method and body for anything else.
    const status = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308
    return new Response(null, { status, headers: { location: target, 'cache-control': 'public, max-age=86400' } })
  }
  return null
}
