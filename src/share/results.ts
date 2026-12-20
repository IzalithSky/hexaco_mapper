import type { Mapping } from '../core/mapping'
import { rank } from '../core/scoring'
import type { Profile } from '../core/traits'

export function shareResults(profile: Profile, mappings: Mapping[]) {
  return mappings.map(mapping => ({ mapping, matches: rank(profile, mapping).slice(0, 5) }))
}

export type ShareResults = ReturnType<typeof shareResults>
