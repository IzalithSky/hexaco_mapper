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
  const extremes = mappings.map(mapping => {
    const ranked = rank(profile, mapping)
    const lowest = ranked[ranked.length - 1].affinity
    const least = ranked.find(entry => entry.affinity === lowest)!
    return { closest: { ...ranked[0], mapping }, least: { ...least, mapping } }
  })
  const byMapping = (a: typeof extremes[number]['closest'], b: typeof extremes[number]['closest']) =>
    a.mapping.id.localeCompare(b.mapping.id, 'en')
  return {
    closest: extremes.map(entry => entry.closest).sort((a, b) => b.affinity - a.affinity || byMapping(a, b)).slice(0, 5),
    least: extremes.map(entry => entry.least).sort((a, b) => a.affinity - b.affinity || byMapping(a, b)).slice(0, 5),
  }
}
