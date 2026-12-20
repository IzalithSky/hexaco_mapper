import { idPattern, validateMapping, type Issue, type Language, type Mapping } from './core/mapping'
import { defaults, domainModel, facetModel, type Profile, type Scores } from './core/traits'
import { items, pageCount, type Answer, type Answers } from './core/quiz'
import { scoresFromList, scoresToList } from './core/score-string'
import { cookieNames, readCookie, readPreference, saveCookie } from './cookies'
import { bundledMappings, defaultMappingId } from './data/bundled'

export const dataKey = 'hexaco-mapper:data:v1'
export const progressKey = 'hexaco-mapper:progress:v1'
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
  drafts: { manual6: defaults(domainModel), manual24: defaults(facetModel) }, mode: 'manual24',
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

// Save answers by sorted instrument ID, independent of display order or language.
const quizIds = items.map(item => item.id).sort()
const mappingIdPattern = new RegExp(idPattern)

function readJsonCookie(name: string): unknown {
  try {
    const raw = readCookie(name)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

function readProgress(data: PersonalData): PersonalData {
  const selected = readJsonCookie(cookieNames.collections)
  let saved: { quiz?: unknown; scores?: unknown } | undefined
  try { saved = JSON.parse(localStorage.getItem(progressKey) ?? 'null') } catch { /* Keep the legacy or default progress. */ }
  const quiz = saved?.quiz
  const scores = saved?.scores
  const next = { ...data }
  if (Array.isArray(selected) && selected.every(id => typeof id === 'string' && mappingIdPattern.test(id))) {
    next.selected = [...new Set(selected)]
  }
  if (Array.isArray(quiz)) {
    const [page, answers] = quiz
    if (Number.isInteger(page) && page >= 0 && page < pageCount &&
        typeof answers === 'string' && answers.length === quizIds.length && /^[0-5]+$/.test(answers)) {
      next.quizPage = page
      next.answers = Object.fromEntries(quizIds.flatMap((id, index) => {
        const answer = Number(answers[index]) as Answer | 0
        return answer ? [[id, answer]] : []
      }))
    }
  }
  if (Array.isArray(scores)) {
    const [mode, domains, facets, source, results, quizResults] = scores
    const manual6 = scoresFromList(domainModel, domains)
    const manual24 = scoresFromList(facetModel, facets)
    if (manual6 && manual24 && (mode === 'manual6' || mode === 'manual24')) {
      next.mode = mode
      next.drafts = { manual6, manual24 }
      if (source === 'manual6' || source === 'manual24' || source === 'quiz') {
        const values = scoresFromList(source === 'manual6' ? domainModel : facetModel, results)
        next.profile = values ? { source, values } : undefined
      } else next.profile = undefined
      const quizValues = scoresFromList(facetModel, quizResults)
      next.quiz = quizValues ? { source: 'quiz', values: quizValues } : undefined
    }
  }
  return next
}

export function saveProgress(data: PersonalData) {
  const answers = quizIds.map(id => data.answers[id] ?? 0).join('')
  const domains = scoresToList(domainModel, data.drafts.manual6)
  const facets = scoresToList(facetModel, data.drafts.manual24)
  const profile = data.profile && scoresToList(data.profile.source === 'manual6' ? domainModel : facetModel, data.profile.values)
  const quizResults = data.quiz && scoresToList(facetModel, data.quiz.values)
  const hasScores = data.mode !== 'manual24' || Boolean(data.profile || data.quiz) || [...domains, ...facets].some(value => value !== 50)
  const hasQuiz = data.quizPage > 0 || /[1-5]/.test(answers)
  const selectionsSaved = saveCookie(cookieNames.collections, JSON.stringify(data.selected))
  try {
    if (hasQuiz || hasScores) {
      localStorage.setItem(progressKey, JSON.stringify({
        quiz: hasQuiz ? [data.quizPage, answers] : undefined,
        scores: hasScores ? [data.mode, domains, facets, data.profile?.source, profile, quizResults] : undefined,
      }))
    } else localStorage.removeItem(progressKey)
    return selectionsSaved
  } catch {
    return false
  }
}

export function start(): { data: PersonalData; saving: boolean } {
  let data = fresh()
  let saving = false
  try {
    const raw = localStorage.getItem(dataKey)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<PersonalData>
      if (Array.isArray(saved.imports) && saved.imports.every(mapping => validateMapping(mapping).mapping)) {
        data = restore({ ...data, ...saved })
        saving = true
      }
    }
  } catch {
    // Storage may be denied or contain data from an incompatible version.
  }
  return { data: readProgress(data), saving }
}

export function startLanguage(): Language {
  const saved = readPreference(cookieNames.language, languageKey)
  if (saved === 'en' || saved === 'uk') return saved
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
