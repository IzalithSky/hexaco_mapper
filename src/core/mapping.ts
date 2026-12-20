import { axes, domainModel, facetModel, type Model, type Traits } from './traits'

export type Language = 'en' | 'uk'
export type Localized = Record<string, string>
export type Archetype = { id: string; name: Localized; description: Localized; traits: Traits }
export type Mapping = { schemaVersion: 1; id: string; name: Localized; model: Model; archetypes: Archetype[] }
export const idPattern = '^[a-z0-9]+(-[a-z0-9]+)*$'
const idMatcher = new RegExp(idPattern)
const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export type IssueCode = 'object' | 'version' | 'id' | 'locales' | 'model' | 'array' | 'duplicateClass' | 'unknownAxis' | 'pair' | 'centre' | 'spread'
export type Issue = { path: string; code: IssueCode; archetype?: string }
export type Validation = { mapping: Mapping; issue?: never } | { mapping?: never; issue: Issue }

function validText(value: unknown, bundled: boolean): value is Localized {
  return object(value) && Object.keys(value).length > 0 &&
    Object.entries(value).every(([key, text]) => key.trim() && typeof text === 'string' && text.trim()) &&
    (!bundled || (Object.hasOwn(value, 'en') && Object.hasOwn(value, 'uk')))
}

export function validateMapping(value: unknown, bundled = false): Validation {
  const issue = (path: string, code: IssueCode, archetype?: string): Validation =>
    ({ issue: { path, code, archetype } })
  if (!object(value)) return issue('$', 'object')
  if (value.schemaVersion !== 1) return issue('schemaVersion', 'version')
  if (typeof value.id !== 'string' || !idMatcher.test(value.id)) return issue('id', 'id')
  if (!validText(value.name, bundled)) return issue('name', 'locales')
  if (value.model !== domainModel && value.model !== facetModel) return issue('model', 'model')
  if (!Array.isArray(value.archetypes) || !value.archetypes.length) return issue('archetypes', 'array')
  const required = axes(value.model)
  const known = new Set<string>(required)
  const ids = new Set<string>()
  for (const [index, entry] of value.archetypes.entries()) {
    const path = `archetypes[${index}]`
    if (!object(entry)) return issue(path, 'object')
    const id = typeof entry.id === 'string' ? entry.id : undefined
    if (!id || !idMatcher.test(id)) return issue(`${path}.id`, 'id', id)
    if (ids.has(id)) return issue(`${path}.id`, 'duplicateClass', id)
    ids.add(id)
    for (const key of ['name', 'description']) {
      if (!validText(entry[key], bundled)) return issue(`${path}.${key}`, 'locales', id)
    }
    const traits = entry.traits
    if (!object(traits)) return issue(`${path}.traits`, 'object', id)
    for (const key of Object.keys(traits)) {
      if (!known.has(key)) return issue(`${path}.traits[${JSON.stringify(key)}]`, 'unknownAxis', id)
    }
    for (const key of required) {
      const pair = traits[key]
      const traitPath = `${path}.traits.${key}`
      if (!Object.hasOwn(traits, key) || !Array.isArray(pair) || pair.length !== 2) return issue(traitPath, 'pair', id)
      const [centre, spread] = pair
      if (typeof centre !== 'number' || !Number.isFinite(centre) || centre < 0 || centre > 100) return issue(`${traitPath}[0]`, 'centre', id)
      if (typeof spread !== 'number' || !Number.isFinite(spread) || spread <= 0 || spread > 100) return issue(`${traitPath}[1]`, 'spread', id)
    }
  }
  return { mapping: value as Mapping }
}

export function localized(text: Localized, language: Language) {
  const entries = Object.entries(text).filter(([, value]) => value.trim())
  const [locale, value] = entries.find(([key]) => key === language) ??
    entries.find(([key]) => key === 'en') ?? entries[0]
  return { locale, value }
}
