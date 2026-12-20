import catalogue from './data/dnd-5e-2014-hexaco.json'
import { validateMapping, type Issue, type Language, type Mapping } from './core/mapping'
import { defaults, domainModel, facetModel, type Profile, type Scores } from './core/traits'
import type { Answers } from './core/quiz'

const checked = validateMapping(catalogue, true)
if (!checked.mapping) throw new Error(JSON.stringify(checked.issue))
export const bundled = checked.mapping
export const dataKey = 'hexaco-mapper:data:v1'
export const languageKey = 'hexaco-mapper:language'
export type ManualMode = 'manual6' | 'manual24'
export type PersonalData = {
  imports: Mapping[]
  selected: string[]
  answers: Answers
  quizPage: number
  profile?: Profile
  quiz?: Profile
  drafts: Record<ManualMode, Scores>
  mode: ManualMode
}
export const fresh = (): PersonalData => ({
  imports: [], selected: [bundled.id], answers: {}, quizPage: 0,
  drafts: { manual6: defaults(domainModel), manual24: defaults(facetModel) }, mode: 'manual6',
})
export function start(): { data: PersonalData; saving: boolean } {
  try {
    const raw = localStorage.getItem(dataKey)
    if (raw) {
      const data = JSON.parse(raw) as PersonalData
      if (Array.isArray(data.imports) && Array.isArray(data.selected) && data.drafts &&
          data.imports.every(mapping => mapping.id !== bundled.id && validateMapping(mapping).mapping)) {
        return { data: { ...fresh(), ...data }, saving: true }
      }
    }
  } catch {
    // Storage may be denied or contain data from an incompatible version.
  }
  return { data: fresh(), saving: false }
}
export function startLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageKey)
    if (saved === 'en' || saved === 'uk') return saved
  } catch {
    // Use the browser preference when storage is unavailable.
  }
  return navigator.languages.map(locale => locale.split('-')[0]).find(locale => locale === 'en' || locale === 'uk') === 'uk' ? 'uk' : 'en'
}

export type ImportResult = { file: string } & (
  { kind: 'json' } | { kind: 'validation'; issue: Issue } |
  { kind: 'imported' | 'protected'; id: string } |
  { kind: 'duplicate'; id: string; candidate: Mapping }
)
export async function readMapping(file: File): Promise<{ file: string; mapping: Mapping } | ImportResult> {
  const name = file.name
  try {
    const result = validateMapping(JSON.parse((await file.text()).replace(/^\uFEFF/, '')))
    return result.mapping ? { file: name, mapping: result.mapping } :
      { file: name, kind: 'validation', issue: result.issue }
  } catch {
    return { file: name, kind: 'json' }
  }
}
