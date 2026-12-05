import { BASE_URL } from './config'

/**
 * IndexNow: tells Bing (and the other search engines that share the protocol) that a
 * page was added, changed or removed, so it is crawled within minutes instead of days.
 *
 * Off until a key is saved in Site Settings → Analytics. Nothing here ever throws:
 * a failed ping must never break the Sanity webhook that called it.
 */

/** Where the key file is served (see app/indexnow-key.txt/route.ts). */
export const INDEXNOW_KEY_PATH = '/indexnow-key.txt'

const ENDPOINT = 'https://api.indexnow.org/indexnow'

/** The saved key if it is usable (8 to 128 letters, digits or hyphens), otherwise null. */
export function indexNowKey(value: string | undefined | null): string | null {
  const key = (value ?? '').trim()
  return /^[a-zA-Z0-9-]{8,128}$/.test(key) ? key : null
}

/** "sent", "skipped" (no key, or not a live https site) or "failed" / "failed:<status>". */
export async function pingIndexNow(rawKey: string | undefined | null, paths: string[]): Promise<string> {
  const key = indexNowKey(rawKey)
  const unique = Array.from(new Set(paths.filter((p) => p.startsWith('/'))))
  // Only a live site pings: never a local or preview build.
  if (!key || !unique.length || !BASE_URL.startsWith('https://')) return 'skipped'

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(BASE_URL).host,
        key,
        keyLocation: BASE_URL + INDEXNOW_KEY_PATH,
        urlList: unique.map((p) => BASE_URL + p),
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    return res.ok ? 'sent' : 'failed:' + res.status
  } catch {
    return 'failed'
  }
}
