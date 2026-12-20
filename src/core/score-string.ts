import { axes, facetModel, type Model, type Scores } from './traits'

const legacyPrefix = `${facetModel}:`
export const scoreStringPrefix = 'ipip-hexaco-24-v2:'

export function encodeBase64Url(value: string) {
  return btoa(value).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function decodeBase64Url(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return undefined
  try {
    const decoded = atob(value.replaceAll('-', '+').replaceAll('_', '/'))
    return encodeBase64Url(decoded) === value ? decoded : undefined
  } catch {
    return undefined
  }
}

export function scoresToList(model: Model, scores: Scores) {
  return axes(model).map(axis => scores[axis])
}

export function scoresFromList(model: Model, values: unknown): Scores | undefined {
  const keys = axes(model)
  if (!Array.isArray(values) || values.length !== keys.length) return undefined
  for (const [index] of keys.entries()) {
    const value = values[index]
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) return undefined
  }
  return Object.fromEntries(keys.map((axis, index) => [axis, values[index]]))
}

export function formatScoreString(scores: Scores) {
  const values = scoresToList(facetModel, scores)
  if (!scoresFromList(facetModel, values)) throw new Error('Invalid scores')
  return scoreStringPrefix + encodeBase64Url(JSON.stringify(values))
}

export function parseScoreString(raw: string): Scores | undefined {
  const value = raw.trim()
  try {
    if (value.startsWith(legacyPrefix)) return scoresFromList(facetModel, JSON.parse(value.slice(legacyPrefix.length)))
    if (!value.startsWith(scoreStringPrefix)) return undefined
    const payload = value.slice(scoreStringPrefix.length)
    if (payload.length > 4096) return undefined
    const decoded = decodeBase64Url(payload)
    if (decoded === undefined) return undefined
    return scoresFromList(facetModel, JSON.parse(decoded))
  } catch {
    return undefined
  }
}
