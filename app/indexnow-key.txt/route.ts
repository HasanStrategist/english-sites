import { indexNowKey } from '@/lib/indexnow'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-static'
export const revalidate = false

const TEXT = { 'Content-Type': 'text/plain; charset=utf-8' }

/**
 * The IndexNow key file. Bing reads it to check that a ping really came from this site.
 * It shows the key saved in Site Settings → Analytics, so there is nothing to upload.
 * No key saved → 404, and the site never pings.
 */
export async function GET() {
  const key = indexNowKey((await getSettings()).analytics.indexNowKey)
  if (!key) return new Response('Not found', { status: 404, headers: TEXT })
  return new Response(key, { headers: { ...TEXT, 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })
}
