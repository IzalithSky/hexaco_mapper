import instrument from '../data/ipip-hexaco.json'
import { facets, type Facet, type Profile, type Scores } from './traits'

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

export function quizProfile(answers: Answers): Profile | undefined {
  if (items.some(({ id }) => ![1, 2, 3, 4, 5].includes(answers[id]))) return undefined
  const totals: Scores = Object.fromEntries(facets.map(facet => [facet, 0]))
  for (const { id, facet, direction } of items) {
    totals[facet] += direction === 1 ? answers[id] : 6 - answers[id]
  }
  return { source: 'quiz', values: Object.fromEntries(facets.map(facet => [facet, 25 * (totals[facet] / 10 - 1)])) }
}
