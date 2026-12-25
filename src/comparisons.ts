import { cookieNames, readCookie, saveCookie } from './cookies'
import { profileQuery, readSharedProfile } from './core/share-link'
import type { Scores } from './core/traits'

export type ComparisonEntry = { id: number; name: string; scores: Scores }

let nextId = 0
export function newComparisonId() {
  return nextId++
}

export function readComparisons(): ComparisonEntry[] {
  try {
    const entries: unknown = JSON.parse(readCookie(cookieNames.comparisons) ?? '[]')
    if (!Array.isArray(entries)) return []
    const used = new Set<number>()
    const storedIds = entries.flatMap(entry =>
      Array.isArray(entry) && Number.isSafeInteger(entry[0]) && entry[0] >= 0 ? [entry[0] as number] : [])
    nextId = Math.max(nextId, entries.length, ...storedIds.map(id => id + 1))
    return entries.flatMap((entry, index) => {
      const [storedId, name, query] = Array.isArray(entry) ? entry : [undefined, entry?.name, entry?.query]
      if (typeof name !== 'string' || !name.trim() || typeof query !== 'string') return []
      const scores = readSharedProfile(query)?.scores
      if (!scores) return []
      const preferred = storedId === undefined ? index : storedId
      const id = Number.isSafeInteger(preferred) && preferred >= 0 && !used.has(preferred) ? preferred : newComparisonId()
      used.add(id)
      return [{ id, name, scores }]
    })
  } catch { return [] }
}

export function saveComparisons(entries: ComparisonEntry[]) {
  const value = entries.length ? JSON.stringify(entries.map(({ id, name, scores }) => [id, name, profileQuery(scores)])) : null
  // Leave room for the cookie name and attributes within the browser's per-cookie limit.
  if (value && encodeURIComponent(value).length > 3900) return 'comparisonCookieFull'
  if (!saveCookie(cookieNames.comparisons, value)) return 'saveError'
}
