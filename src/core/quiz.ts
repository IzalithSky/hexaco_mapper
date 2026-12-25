import instrument from '../data/ipip-hexaco.json'
import { facets, type Facet, type Profile, type QuizSource } from './traits'

export type Answer = 1 | 2 | 3 | 4 | 5
export type Answers = Record<string, Answer>
type Item = { id: string; facet: Facet; direction: 1 | -1; text: { en: string; uk: string } }
const sourceItems = instrument.items as Item[]
const groups = facets.map(facet => sourceItems.filter(item => item.facet === facet))
// Rotate facets within each round to vary their position across pages.
export const items = Array.from({ length: 10 }, (_, round) =>
  facets.map((_, index) => groups[(index * 5 + round) % facets.length][round]),
).flat()
export const pageSize = 12
export const pageCount = items.length / pageSize

// Stable item IDs retain the published IPIP scoring key and both app translations.
const shortIds = [
  ['sincerity-01', 'sincerity-02', 'sincerity-07'],
  ['fairness-03', 'fairness-04', 'fairness-07'],
  ['greed-avoidance-01', 'greed-avoidance-03'],
  ['modesty-02', 'modesty-10'],
  ['fearfulness-01', 'fearfulness-07', 'fearfulness-08'],
  ['anxiety-01', 'anxiety-03', 'anxiety-09'],
  ['dependence-01', 'dependence-05'],
  ['sentimentality-01', 'sentimentality-07'],
  ['expressiveness-01', 'expressiveness-09', 'expressiveness-10'],
  ['social-boldness-02', 'social-boldness-05', 'social-boldness-08'],
  ['sociability-01', 'sociability-07'],
  ['liveliness-03', 'liveliness-10'],
  ['forgiveness-02', 'forgiveness-06', 'forgiveness-08'],
  ['gentleness-03', 'gentleness-09'],
  ['flexibility-01', 'flexibility-02', 'flexibility-08'],
  ['patience-03', 'patience-09'],
  ['organization-01', 'organization-07'],
  ['diligence-02', 'diligence-04', 'diligence-07'],
  ['perfectionism-07', 'perfectionism-08', 'perfectionism-09'],
  ['prudence-02', 'prudence-05'],
  ['aesthetic-appreciation-02', 'aesthetic-appreciation-03', 'aesthetic-appreciation-06'],
  ['inquisitiveness-01', 'inquisitiveness-02', 'inquisitiveness-10'],
  ['creativity-05', 'creativity-07'],
  ['unconventionality-05', 'unconventionality-08'],
]
const itemById = new Map(sourceItems.map(item => [item.id, item]))
const shortItems = Array.from({ length: 3 }, (_, round) =>
  facets.flatMap((_, index) => {
    const id = shortIds[(index * 5 + round) % facets.length][round]
    return id === undefined ? [] : [itemById.get(id)!]
  }),
).flat()
export const quizItems: Record<QuizSource, readonly Item[]> = { quiz: items, quiz60: shortItems }
const quizGroups = {
  quiz: groups,
  quiz60: facets.map(facet => shortItems.filter(item => item.facet === facet)),
}

export function quizProfile(answers: Answers, source: QuizSource = 'quiz'): Profile | undefined {
  if (quizItems[source].some(({ id }) => ![1, 2, 3, 4, 5].includes(answers[id]))) return undefined
  const values = Object.fromEntries(quizGroups[source].map(group => {
    const total = group.reduce((sum, { id, direction }) => sum + (direction === 1 ? answers[id] : 6 - answers[id]), 0)
    return [group[0].facet, 25 * (total / group.length - 1)]
  }))
  return { source, values }
}
