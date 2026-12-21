import { cookieNames, readCookie, saveCookie } from './cookies'
import { profileQuery, readSharedProfile } from './core/share-link'
import type { Scores } from './core/traits'

export type ComparisonEntry = { name: string; scores: Scores }

export function readComparisonLink(link: string, base: string) {
  try {
    const url = new URL(link, base)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return
    const [path, query] = url.hash.replace(/^#\/?/, '').split('?')
    const [page, section] = path.split('/')
    const sharedPage = page === 'collections' && section === 'scores' ? 'scores' : page
    if (!['matches', 'browse', 'results', 'scores'].includes(sharedPage)) return
    if (query) return readSharedProfile(query)?.scores
  } catch { return undefined }
}

export function readComparisons(): ComparisonEntry[] {
  try {
    const entries: unknown = JSON.parse(readCookie(cookieNames.comparisons) ?? '[]')
    if (!Array.isArray(entries)) return []
    return entries.flatMap(entry => {
      if (typeof entry?.name !== 'string' || !entry.name.trim() || typeof entry.query !== 'string') return []
      const scores = readSharedProfile(entry.query)?.scores
      return scores ? [{ name: entry.name, scores }] : []
    })
  } catch { return [] }
}

export function saveComparisons(entries: ComparisonEntry[]) {
  const value = entries.length ? JSON.stringify(entries.map(({ name, scores }) => ({ name, query: profileQuery(scores) }))) : null
  // Leave room for the cookie name and attributes within the browser's per-cookie limit.
  if (value && encodeURIComponent(value).length > 3900) return 'comparisonCookieFull'
  if (!saveCookie(cookieNames.comparisons, value)) return 'saveError'
}
