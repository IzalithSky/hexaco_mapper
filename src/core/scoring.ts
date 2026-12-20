import type { Archetype, Mapping } from './mapping'
import { axes, domainModel, facetModel, mean, profileSummary, traitSummary, type Model, type Profile } from './traits'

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
  const all = mappings.flatMap(mapping => mapping.archetypes.map(archetype => ({
    ...match(profile, mapping.model, archetype), mapping,
  })))
  const tie = (a: typeof all[number], b: typeof all[number]) =>
    a.mapping.id.localeCompare(b.mapping.id, 'en') || a.archetype.id.localeCompare(b.archetype.id, 'en')
  return {
    closest: [...all].sort((a, b) => b.affinity - a.affinity || tie(a, b)).slice(0, 5),
    least: [...all].sort((a, b) => a.affinity - b.affinity || tie(a, b)).slice(0, 5),
  }
}
