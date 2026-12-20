import { axes, facetModel, type Model, type Scores } from './traits'

const prefix = `${facetModel}:`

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
  return prefix + JSON.stringify(scoresToList(facetModel, scores))
}

export function parseScoreString(raw: string): Scores | undefined {
  const value = raw.trim()
  if (!value.startsWith(prefix)) return undefined
  try {
    return scoresFromList(facetModel, JSON.parse(value.slice(prefix.length)))
  } catch {
    return undefined
  }
}
