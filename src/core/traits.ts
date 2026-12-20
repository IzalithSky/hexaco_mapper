export const domains = ['H', 'E', 'X', 'A', 'C', 'O'] as const
export type Domain = typeof domains[number]

export const byDomain = {
  H: ['sincerity', 'fairness', 'greedAvoidance', 'modesty'],
  E: ['fearfulness', 'anxiety', 'dependence', 'sentimentality'],
  X: ['expressiveness', 'socialBoldness', 'sociability', 'liveliness'],
  A: ['forgiveness', 'gentleness', 'flexibility', 'patience'],
  C: ['organisation', 'diligence', 'perfectionism', 'prudence'],
  O: ['aestheticAppreciation', 'inquisitiveness', 'creativity', 'unconventionality'],
} as const

export type Facet = typeof byDomain[Domain][number]
export type Axis = Domain | Facet
export const facets: readonly Facet[] = domains.flatMap(domain => [...byDomain[domain]])
export const domainModel = 'hexaco-6-v1'
export const facetModel = 'ipip-hexaco-24-v1'
export type Model = typeof domainModel | typeof facetModel
export type Scores = Record<string, number>
export type Pair = [centre: number, spread: number]
export type Traits = Record<string, Pair>
export type Profile = {
  source: 'quiz' | 'manual6' | 'manual24'
  values: Scores
}
export function axes(model: Model): readonly Axis[] {
  return model === facetModel ? facets : domains
}
export function mean(values: number[]) {
  return values.reduce((total, value) => total + value / values.length, 0)
}
export function profileSummary(profile: Profile): Scores {
  if (profile.source === 'manual6') return profile.values
  return Object.fromEntries(domains.map(d => [d, mean(byDomain[d].map(f => profile.values[f]))]))
}
export function traitSummary(model: Model, traits: Traits): Traits {
  if (model === domainModel) return traits
  return Object.fromEntries(domains.map(d => [
    d, [mean(byDomain[d].map(f => traits[f][0])), mean(byDomain[d].map(f => traits[f][1]))],
  ]))
}
export function defaults(model: Model): Scores {
  return Object.fromEntries(axes(model).map(axis => [axis, 50]))
}
export function parseScore(raw: string, language: 'en' | 'uk') {
  const value = (language === 'uk' ? raw.replace(',', '.') : raw).trim()
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return undefined
  const score = Number(value)
  return score >= 0 && score <= 100 ? score : undefined
}
