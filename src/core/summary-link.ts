import { idPattern } from './mapping'
import { formatScoreString, parseScoreString } from './score-string'
import type { Scores } from './traits'

export type SharedSummary = { scores?: Scores; mappingIds?: string[] }

export function readSharedSummary(query: string): SharedSummary | undefined {
  const params = new URLSearchParams(query)
  if (!params.has('profile')) return undefined
  const scores = parseScoreString(params.get('profile') ?? '')
  if (!scores) return {}
  if (!params.has('maps')) return { scores }
  const value = params.get('maps')!
  const mappingIds = value ? value.split(',') : []
  if (mappingIds.some(id => !new RegExp(idPattern).test(id))) return {}
  return { scores, mappingIds: [...new Set(mappingIds)] }
}

export function summaryLink(scores: Scores, mappingIds: string[], href: string, path = '#/scores') {
  const url = new URL(href)
  const params = new URLSearchParams({ profile: formatScoreString(scores), maps: mappingIds.join(',') })
  url.hash = `${path}?${params}`
  return url.href
}
