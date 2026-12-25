import { validateMapping, type Issue, type Language, type Mapping } from './core/mapping'
import { defaults, domainModel, expandDomains, facetModel, type QuizSource, type ScoreSource, type Scores } from './core/traits'
import { pageSize, quizItems, type Answer, type Answers } from './core/quiz'
import { profileNameIssue, type QuizSituations } from './core/situational-quiz'
import { scoresFromList, scoresToList } from './core/score-string'
import { cookieNames, readPreference } from './cookies'
import { bundledMappingAliases, bundledMappings } from './data/bundled'

export const dataKey = 'hexaco-mapper:data:v1'
export const progressKey = 'hexaco-mapper:progress:v1'
export const languageKey = 'hexaco-mapper:language'
export const scoreSources = ['quiz', 'quiz60', 'manual24', 'import'] as const satisfies readonly ScoreSource[]
export const neutralScores = defaults(facetModel)

export type PersonalData = {
  imports: Mapping[]
  hiddenMappings: string[]
  answers: Answers
  quizPage: number
  shortAnswers: Answers
  shortQuizPage: number
  situations: Record<QuizSource, QuizSituations>
  selectedProfileId?: string
  source: ScoreSource
  scores: Partial<Record<ScoreSource, Scores>>
  manualDraft: Scores
}
export const fresh = (): PersonalData => ({
  imports: [], hiddenMappings: [], answers: {}, quizPage: 0, shortAnswers: {}, shortQuizPage: 0,
  situations: { quiz: { profiles: [], splits: {} }, quiz60: { profiles: [], splits: {} } },
  source: 'manual24', scores: {}, manualDraft: { ...neutralScores },
})

function restoreImports(mappings: Mapping[]): Mapping[] {
  const usedIds = new Set([...bundledMappings.keys(), ...mappings.map(mapping => mapping.id)])
  return mappings.flatMap(mapping => {
    const bundled = bundledMappings.get(mapping.id)
    if (!bundled) return [mapping]
    if (JSON.stringify(mapping) === JSON.stringify(bundled)) return []

    // Keep customized imports under a free ID when their original ID becomes built-in.
    const base = `${mapping.id}-imported`
    let id = base
    for (let suffix = 2; usedIds.has(id); suffix++) id = `${base}-${suffix}`
    usedIds.add(id)
    return [{ ...mapping, id }]
  })
}

// Save answers by sorted instrument ID, independent of display order or language.
export const quizDraftKeys = {
  quiz: { page: 'quizPage', answers: 'answers' },
  quiz60: { page: 'shortQuizPage', answers: 'shortAnswers' },
} as const
const quizIds = {
  quiz: quizItems.quiz.map(item => item.id).sort(),
  quiz60: quizItems.quiz60.map(item => item.id).sort(),
}

function fields(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function legacyScores(data: PersonalData, mode: unknown, domains: unknown, facets: unknown,
  source: unknown, results: unknown, quizResults: unknown) {
  const domainDraft = scoresFromList(domainModel, domains)
  data.manualDraft = mode === 'manual6' && domainDraft ? expandDomains(domainDraft) :
    scoresFromList(facetModel, facets) ?? data.manualDraft
  const quiz = scoresFromList(facetModel, quizResults)
  if (quiz) data.scores.quiz = quiz

  if (source === 'manual6') {
    const values = scoresFromList(domainModel, results)
    if (values) {
      data.scores.manual24 = expandDomains(values)
      data.source = 'manual24'
    }
  } else if (source === 'manual24' || source === 'quiz') {
    const values = scoresFromList(facetModel, results)
    if (values) {
      data.scores[source] = values
      data.source = source
    }
  }
}

function readQuiz(data: PersonalData, page: unknown, answers: unknown, source: QuizSource = 'quiz') {
  const keys = quizDraftKeys[source]
  const ids = quizIds[source]
  if (typeof page === 'number' && Number.isInteger(page) && page >= 0 && page < Math.ceil(ids.length / pageSize)) {
    data[keys.page] = page
  }
  if (typeof answers === 'string' && answers.length === ids.length && /^[0-5]+$/.test(answers)) {
    data[keys.answers] = Object.fromEntries(ids.flatMap((id, index) => {
      const answer = Number(answers[index]) as Answer | 0
      return answer ? [[id, answer]] : []
    }))
  }
}

function readSituations(data: PersonalData, value: unknown, source: QuizSource) {
  const saved = fields(value)
  if (!Array.isArray(saved.profiles)) return
  const { profiles, splits } = data.situations[source]
  const ids = new Set<string>()
  for (const entry of saved.profiles) {
    const { id, name, scores } = fields(entry)
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || ids.has(id) ||
        typeof name !== 'string' || profileNameIssue(profiles, name)) continue
    ids.add(id)
    const result = scoresFromList(facetModel, scores)
    profiles.push({ id, name, ...(result && { scores: result }) })
  }
  if (profiles.length < 2) return
  const savedSplits = fields(saved.splits)
  for (const item of quizIds[source]) {
    if (!Object.hasOwn(savedSplits, item)) continue
    const ratings = fields(savedSplits[item])
    splits[item] = Object.fromEntries(profiles.flatMap(({ id }) => {
      const answer = ratings[id]
      return typeof answer === 'number' && Number.isInteger(answer) && answer >= 1 && answer <= 5
        ? [[id, answer as Answer]] : []
    }))
    delete data[quizDraftKeys[source].answers][item]
  }
}

function readProgress(data: PersonalData) {
  let saved: Record<string, unknown>
  try { saved = fields(JSON.parse(localStorage.getItem(progressKey) ?? 'null')) } catch { return }
  if (Array.isArray(saved.hiddenMappings)) {
    const available = new Set([...bundledMappings.keys(), ...data.imports.map(mapping => mapping.id)])
    const hidden = saved.hiddenMappings.flatMap((id: unknown) => {
      if (typeof id !== 'string') return []
      if (available.has(id)) return [id]
      // Carry over the preference for the retained collection.
      const replacement = id.endsWith('-unbalanced') || id === 'lineage-2-interlude'
        ? bundledMappingAliases.get(id) : undefined
      return replacement ? [replacement] : []
    })
    data.hiddenMappings = [...new Set(hidden)]
  }
  if (Array.isArray(saved.quiz)) readQuiz(data, saved.quiz[0], saved.quiz[1])
  if (Array.isArray(saved.quiz60)) readQuiz(data, saved.quiz60[0], saved.quiz60[1], 'quiz60')
  const situations = fields(saved.situations)
  readSituations(data, situations.quiz, 'quiz')
  readSituations(data, situations.quiz60, 'quiz60')
  if (typeof saved.selectedProfileId === 'string') data.selectedProfileId = saved.selectedProfileId
  if (Array.isArray(saved.scores)) {
    const [mode, domains, facets, source, results, quiz] = saved.scores
    legacyScores(data, mode, domains, facets, source, results, quiz)
  } else if (saved.scores) {
    const { source, draft, ...profiles } = fields(saved.scores)
    data.manualDraft = scoresFromList(facetModel, draft) ?? data.manualDraft
    data.scores = {}
    for (const key of scoreSources) {
      const values = scoresFromList(facetModel, profiles[key])
      if (values) data.scores[key] = values
      if (source === key) data.source = key
    }
  }
}

export function saveProgress(data: PersonalData, keepImports = false) {
  const draft = (source: QuizSource) => {
    const keys = quizDraftKeys[source]
    const page = data[keys.page]
    const answers = quizIds[source].map(id => data[keys.answers][id] ?? 0).join('')
    return page > 0 || /[1-5]/.test(answers) ? [page, answers] : undefined
  }
  const quiz = draft('quiz')
  const quiz60 = draft('quiz60')
  const hasScores = data.source !== 'manual24' || Object.keys(data.scores).length > 0 ||
    Object.values(data.manualDraft).some(value => value !== 50)
  const profiles = Object.fromEntries(scoreSources.flatMap(source => {
    const values = data.scores[source]
    return values ? [[source, scoresToList(facetModel, values)]] : []
  }))
  const situations = Object.fromEntries((['quiz', 'quiz60'] as const).flatMap(source => {
    const { profiles, splits } = data.situations[source]
    return profiles.length ? [[source, {
      profiles: profiles.map(({ id, name, scores }) => ({
        id, name, scores: scores && scoresToList(facetModel, scores),
      })),
      splits,
    }]] : []
  }))
  const hasSituations = Object.keys(situations).length > 0
  const hiddenMappings = data.hiddenMappings.filter(id => bundledMappings.has(id) ||
    (keepImports && data.imports.some(mapping => mapping.id === id)))
  try {
    if (quiz || quiz60 || hasScores || hasSituations || hiddenMappings.length) {
      localStorage.setItem(progressKey, JSON.stringify({
        quiz, quiz60, selectedProfileId: data.selectedProfileId,
        situations: hasSituations ? situations : undefined,
        scores: hasScores ? { source: data.source, draft: scoresToList(facetModel, data.manualDraft), ...profiles } : undefined,
        hiddenMappings: hiddenMappings.length ? hiddenMappings : undefined,
      }))
    } else localStorage.removeItem(progressKey)
    return true
  } catch {
    return false
  }
}

export function start(): { data: PersonalData; saving: boolean } {
  const data = fresh()
  let saving = false
  try {
    const saved = fields(JSON.parse(localStorage.getItem(dataKey) ?? 'null'))
    if (Array.isArray(saved.imports) && saved.imports.every(mapping => validateMapping(mapping).mapping)) {
      data.imports = restoreImports(saved.imports)
      saving = true
      const answers = fields(saved.answers)
      readQuiz(data, saved.quizPage, quizIds.quiz.map(id => {
        const value = answers[id]
        return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : 0
      }).join(''))
      const drafts = fields(saved.drafts)
      const profile = fields(saved.profile)
      const list = (model: typeof domainModel | typeof facetModel, values: unknown) =>
        scoresToList(model, fields(values) as Scores)
      legacyScores(data, saved.mode, list(domainModel, drafts.manual6), list(facetModel, drafts.manual24),
        profile.source, list(profile.source === 'manual6' ? domainModel : facetModel, profile.values),
        list(facetModel, fields(saved.quiz).values))
    }
  } catch {
    // Storage may be denied or contain data from an incompatible version.
  }
  readProgress(data)
  return { data, saving }
}

export function startLanguage(): Language {
  const saved = readPreference(cookieNames.language, languageKey)
  return saved === 'en' ? 'en' : 'uk'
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
