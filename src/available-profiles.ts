import type { ComparisonEntry } from './comparisons'
import type { ScoreSource, Scores } from './core/traits'
import type { I18n, Message } from './i18n'
import { scoreSources, type PersonalData } from './state'

export const profileSources = [...scoreSources, 'saved'] as const
type ProfileSource = typeof profileSources[number]
export const sourceLabels = {
  quiz: 'fullQuiz', quiz60: 'shortQuiz', manual24: 'manualSource', import: 'importSource', saved: 'savedSource',
} satisfies Record<ProfileSource, Message>

export type AvailableProfile = { id: string; source: ProfileSource; name?: string; scores: Scores }

export function availableProfiles(data: PersonalData, people: ComparisonEntry[]): AvailableProfile[] {
  const entries: AvailableProfile[] = []
  for (const source of scoreSources) {
    const named = source === 'quiz' || source === 'quiz60' ? data.situations[source].profiles : []
    const completed = named.flatMap(({ id, name, scores }) =>
      scores ? [{ id: `${source}:${id}`, source, name, scores }] : [])
    const ordinary = data.scores[source]
    if (completed.length) entries.push(...completed)
    else if (ordinary) entries.push({ id: source, source, scores: ordinary })
  }
  for (const person of people) {
    entries.push({ id: `saved:${person.id}`, source: 'saved', name: person.name, scores: person.scores })
  }
  return entries
}

export function currentProfile(entries: AvailableProfile[], source: ScoreSource, id?: string) {
  return entries.find(entry => entry.source === source && entry.id === id) ??
    entries.find(entry => entry.source === source)
}

export function profileLabel(i: I18n, entry: AvailableProfile, withSource = false) {
  const source = i.t(sourceLabels[entry.source])
  if (!entry.name) return source
  return withSource && entry.source !== 'saved' ? i.t('namedProfileSource', { name: entry.name, source }) : entry.name
}
