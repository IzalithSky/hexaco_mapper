import { validateMapping, type Issue, type Language, type Mapping } from './core/mapping'
import { defaults, domainModel, facetModel, type Profile, type Scores } from './core/traits'
import type { Answers } from './core/quiz'
import { bundledMappings, defaultMappingId } from './data/bundled'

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
  imports: [], selected: [defaultMappingId], answers: {}, quizPage: 0,
  drafts: { manual6: defaults(domainModel), manual24: defaults(facetModel) }, mode: 'manual6',
})
function restore(data: PersonalData): PersonalData {
  const usedIds = new Set([...bundledMappings.keys(), ...data.imports.map(mapping => mapping.id)])
  const renamed = new Map<string, string>()
  const imports = data.imports.flatMap(mapping => {
    const bundled = bundledMappings.get(mapping.id)
    if (!bundled) return [mapping]
    if (JSON.stringify(mapping) === JSON.stringify(bundled)) return []

    // Keep customized imports under a free ID when their original ID becomes built-in.
    const base = `${mapping.id}-imported`
    let id = base
    for (let suffix = 2; usedIds.has(id); suffix++) id = `${base}-${suffix}`
    usedIds.add(id)
    renamed.set(mapping.id, id)
    return [{ ...mapping, id }]
  })
  const selected = data.selected.map(id => renamed.get(id) ?? id)
  return { ...fresh(), ...data, imports, selected }
}

export function start(): { data: PersonalData; saving: boolean } {
  try {
    const raw = localStorage.getItem(dataKey)
    if (raw) {
      const data = JSON.parse(raw) as PersonalData
      if (Array.isArray(data.imports) && Array.isArray(data.selected) && data.drafts &&
          data.imports.every(mapping => validateMapping(mapping).mapping)) {
        return { data: restore(data), saving: true }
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
