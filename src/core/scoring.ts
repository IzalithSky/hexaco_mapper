import type { Archetype, Mapping } from './mapping'
import { axes, domainModel, facetModel, facets, mean, profileSummary, traitSummary, type Model, type Profile, type Scores } from './traits'

export function match(profile: Profile, model: Model, archetype: Archetype) {
  const resolution = model === facetModel && profile.source !== 'manual6' ? facetModel : domainModel
  const values = resolution === facetModel ? profile.values : profileSummary(profile)
  const traits = resolution === facetModel ? archetype.traits : traitSummary(model, archetype.traits)
  const deviations = axes(resolution).map(axis => {
    const [centre, spread] = traits[axis]
    const value = values[axis]
    const distance = Math.abs((value - centre) / spread)
    return { axis, centre, spread, value, distance }
  })
  const affinity = 100 * Math.exp(-0.5 * mean(deviations.map(entry => entry.distance ** 2)))
  const closest = [...deviations].sort((a, b) => a.distance - b.distance)[0]
  const aligned = deviations.filter(entry => entry.distance <= 1)
    .sort((a, b) => a.spread - b.spread || a.distance - b.distance)[0]
  const largest = [...deviations].sort((a, b) => b.distance - a.distance)[0]
  return { archetype, resolution, affinity, aligned: aligned ?? closest, withinBand: Boolean(aligned),
    mismatch: largest.distance > 0 ? largest : undefined }
}
export type Match = ReturnType<typeof match>

export function archetypeQuality(archetype: Archetype, model: Model) {
  const dimensions = axes(model)
  const total = dimensions.reduce((sum, axis) => sum + (100 - archetype.traits[axis][1]), 0)
  return total / dimensions.length
}

export function mappingQuality(mapping: Mapping) {
  const total = mapping.archetypes.reduce((sum, archetype) => sum + archetypeQuality(archetype, mapping.model), 0)
  return total / mapping.archetypes.length
}

export function compareProfiles(first: Scores, second: Scores) {
  const totalGap = facets.reduce((sum, facet) => sum + Math.abs(first[facet] - second[facet]), 0)
  const averageGap = totalGap / facets.length
  const similarity = 100 - averageGap
  return { averageGap, similarity }
}

export function rank(profile: Profile, mapping: Mapping) {
  const sorted = mapping.archetypes.map(archetype => match(profile, mapping.model, archetype))
    .sort((a, b) => b.affinity - a.affinity || (a.archetype.id < b.archetype.id ? -1 : 1))
  let rankNumber = 1
  return sorted.map((entry, index) => {
    if (index && entry.affinity !== sorted[index - 1].affinity) rankNumber = index + 1
    const joint = entry.affinity === sorted[index - 1]?.affinity || entry.affinity === sorted[index + 1]?.affinity
    return { ...entry, rank: rankNumber, joint }
  })
}

export function summaryMatches(profile: Profile, mappings: Mapping[]) {
  type Highlight = ReturnType<typeof rank>[number] & { mapping: Mapping; score: number }
  const byScore = (a: Highlight, b: Highlight) =>
    b.score - a.score || a.mapping.id.localeCompare(b.mapping.id, 'en') ||
    a.archetype.id.localeCompare(b.archetype.id, 'en')
  const closest: Highlight[] = []
  const least: Highlight[] = []
  for (const mapping of mappings) {
    let bestMatch: Highlight | undefined
    let bestMismatch: Highlight | undefined
    for (const entry of rank(profile, mapping)) {
      const quality = archetypeQuality(entry.archetype, mapping.model) / 100
      if (quality === 0) continue
      const matching = { ...entry, mapping, score: quality * entry.affinity }
      const mismatching = { ...entry, mapping, score: quality * (100 - entry.affinity) }
      if (!bestMatch || byScore(matching, bestMatch) < 0) bestMatch = matching
      if (!bestMismatch || byScore(mismatching, bestMismatch) < 0) bestMismatch = mismatching
    }
    if (bestMatch) closest.push(bestMatch)
    if (bestMismatch) least.push(bestMismatch)
  }
  return { closest: closest.sort(byScore).slice(0, 5), least: least.sort(byScore).slice(0, 5) }
}
