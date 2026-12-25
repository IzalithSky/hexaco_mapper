import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { availableProfiles, currentProfile } from '../src/available-profiles'
import { newComparisonId, readComparisons, saveComparisons } from '../src/comparisons'
import { Quiz } from '../src/components/Personality'
import { cookieNames } from '../src/cookies'
import { pageSize, quizItems, quizProfile, type Answer, type Answers } from '../src/core/quiz'
import { profileQuery, profileShareLink, readProfileLink } from '../src/core/share-link'
import {
  mergeQuestion, missingRatings, profileNameIssue, rateQuestion, removeQuizProfile, scoreQuizDraft, splitQuestion,
  type QuizDraft,
} from '../src/core/situational-quiz'
import { type QuizSource } from '../src/core/traits'
import { translator } from '../src/i18n'
import { fresh, neutralScores, progressKey, saveProgress, start } from '../src/state'

const work = { id: 'w', name: 'Work' }
const friends = { id: 'f', name: 'Friends' }
const alone = { id: 'a', name: 'Alone' }
const base = 'https://example.test/mapper/#/scores'
const local = new Map<string, string>()
const jar = new Map<string, string>()

beforeEach(() => {
  local.clear()
  jar.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
    removeItem: (key: string) => local.delete(key),
  })
  vi.stubGlobal('document', {
    get cookie() { return [...jar].map(([name, value]) => `${name}=${value}`).join('; ') },
    set cookie(cookie: string) {
      const [pair, ...options] = cookie.split(';')
      const separator = pair.indexOf('=')
      if (options.includes(' Max-Age=0')) jar.delete(pair.slice(0, separator))
      else jar.set(pair.slice(0, separator), pair.slice(separator + 1))
    },
  })
  vi.stubGlobal('location', new URL(base))
})
afterEach(() => vi.unstubAllGlobals())

test.each(['quiz', 'quiz60'] as const)('%s keeps pagination available after every answer is filled in', source => {
  const items = quizItems[source]
  const draft: QuizDraft = {
    profiles: [], splits: {}, answers: Object.fromEntries(items.map(({ id }) => [id, 3])),
  }
  const renderPage = (page: number) => renderToStaticMarkup(createElement(Quiz, {
    i: translator('en'), source, draft, page, change: vi.fn(), setPage: vi.fn(), finish: vi.fn(),
  }))
  const first = renderPage(0)
  expect(first).toContain('>Next</button>')
  expect(first).toContain('>Finish quiz</button>')
  expect(first).not.toContain('>Back</button>')

  const middle = renderPage(1)
  expect(middle).toContain('>Back</button>')
  expect(middle).toContain('>Next</button>')

  const last = renderPage(Math.ceil(items.length / pageSize) - 1)
  expect(last).toContain('>Back</button>')
  expect(last).toContain('>Finish quiz</button>')
  expect(last).not.toContain('>Next</button>')
})

test('split ratings are independent, with explicit merging and survivor collapse', () => {
  const initial: QuizDraft = { profiles: [work, friends, alone], splits: {}, answers: { one: 3, two: 4 } }
  const split = splitQuestion(initial, 'one')
  expect(split.answers).toEqual({ two: 4 })
  expect(split.splits).toEqual({ one: { w: 3 } })
  expect(missingRatings(split, 'one')).toEqual([friends, alone])
  expect(rateQuestion(split, 'one', 4)).toBe(split)
  expect(rateQuestion(split, 'two', 4, friends.id)).toBe(split)

  const rated = rateQuestion(split, 'one', 5, friends.id)
  const renamed = { ...rated, profiles: [work, { ...friends, name: 'Close friends' }, alone] }
  expect(missingRatings(renamed, 'one')).toEqual([alone])
  expect(renamed.splits.one).toEqual({ w: 3, f: 5 })
  expect(mergeQuestion(renamed, 'one', 2)).toEqual({ ...renamed, answers: { one: 2, two: 4 }, splits: {} })
  expect(rated.splits.one).toEqual({ w: 3, f: 5 })
  expect(removeQuizProfile(removeQuizProfile(rated, friends.id), work.id).answers).toEqual({ two: 4 })
  expect(removeQuizProfile(removeQuizProfile(rated, alone.id), work.id)).toEqual({
    profiles: [friends], splits: {}, answers: { one: 5, two: 4 },
  })

  const finished = rateQuestion(rated, 'one', 4, alone.id)
  expect(missingRatings(finished, 'one')).toBeUndefined()
  const newProfile = { id: 'n', name: 'Family' }
  const expanded = { ...finished, profiles: [...finished.profiles, newProfile] }
  expect(missingRatings(expanded, 'one')).toEqual([newProfile])
  expect(missingRatings(expanded, 'two')).toBeUndefined()
  expect(profileNameIssue(expanded.profiles, '  ＷＯＲＫ  ')).toBe('profileNameDuplicate')
  expect(profileNameIssue(expanded.profiles, ' work ', work.id)).toBeUndefined()
  expect(profileNameIssue(expanded.profiles, ' \t ')).toBe('profileNameRequired')
})

test.each(['quiz', 'quiz60'] as const)('%s keeps ordinary scoring and independently resolves reverse-keyed ratings', source => {
  const items = quizItems[source]
  const item = items.find(item => item.direction === -1)!
  const answers: Answers = Object.fromEntries(items.map(({ id }) => [id, 3]))
  const ordinary = quizProfile(answers, source)!.values
  expect(scoreQuizDraft({ profiles: [], splits: {}, answers }, source)).toEqual({ profiles: [], ordinary })
  const split = splitQuestion({ profiles: [work, friends, alone], splits: {}, answers }, item.id)
  expect(scoreQuizDraft(split, source)).toBeUndefined()
  const rated = rateQuestion(rateQuestion(split, item.id, 5, friends.id), item.id, 4, alone.id)
  const result = scoreQuizDraft(rated, source)!
  const values: Answer[] = [3, 5, 4]
  expect(result.profiles.map(({ scores }) => scores)).toEqual(values.map(answer =>
    quizProfile({ ...answers, [item.id]: answer }, source)!.values))
  expect(result.profiles[1].scores![item.facet]).toBeLessThan(ordinary[item.facet])
  for (const profile of result.profiles) {
    const link = profileShareLink(profile.scores!, base)
    expect(readProfileLink(link, 'https://independent.test')).toEqual(profile.scores)
    expect(new URL(link).hash).toBe(`#/matches?${profileQuery(profile.scores!)}`)
  }
})

test('named results and incomplete split drafts survive independent quiz pagination and reset', () => {
  const data = fresh()
  const source: QuizSource = 'quiz60'
  const shared = quizItems[source][0].id
  const split = quizItems[source][15].id
  const full = quizItems.quiz[3].id
  data.answers[full] = 4
  data.quizPage = 7
  data.shortQuizPage = 1
  data.shortAnswers[shared] = 3
  data.situations.quiz60 = {
    profiles: [{ ...work, scores: neutralScores }, friends, alone],
    splits: { [split]: { w: 5, a: 2 } },
  }
  data.selectedProfileId = 'quiz60:w'
  data.source = source
  expect(saveProgress(data)).toBe(true)
  const loaded = start().data
  expect(loaded).toEqual(data)
  expect(missingRatings({ ...loaded.situations.quiz60, answers: loaded.shortAnswers }, split)).toEqual([friends])
  expect(availableProfiles(loaded, []).map(entry => entry.id)).toEqual(['quiz60:w'])
  expect(jar.size).toBe(0)
  expect(saveProgress(fresh())).toBe(true)
  expect(start().data).toEqual(fresh())
})

test('legacy results and saved people remain independent through migration, edits and reloads', () => {
  const query = profileQuery(neutralScores)
  const legacyCookie = encodeURIComponent(JSON.stringify([{ name: 'Work', query }, { name: 'Work', query }]))
  jar.set(cookieNames.comparisons, legacyCookie)
  const sorted = quizItems.quiz.map(({ id }) => id).sort()
  local.set(progressKey, JSON.stringify({
    quiz: [2, '3' + '0'.repeat(sorted.length - 1)],
    scores: { source: 'quiz', quiz: Array(24).fill(50), manual24: Array(24).fill(50), import: Array(24).fill(50) },
  }))
  const data = start().data
  expect(data.quizPage).toBe(2)
  expect(data.answers).toEqual({ [sorted[0]]: 3 })
  expect(data.situations).toEqual(fresh().situations)
  const legacyPeople = readComparisons()
  expect(legacyPeople).toHaveLength(2)
  const original = availableProfiles(data, legacyPeople)
  expect(original.map(entry => entry.source)).toEqual(['quiz', 'manual24', 'import', 'saved', 'saved'])
  expect(new Set(original.map(entry => entry.id)).size).toBe(5)
  expect(availableProfiles(fresh(), []).length).toBe(0)
  expect(saveProgress(data)).toBe(true)
  expect(availableProfiles(start().data, readComparisons())).toEqual(original)
  expect(jar.get(cookieNames.comparisons)).toBe(legacyCookie)

  data.situations.quiz.profiles = [{ ...work, scores: neutralScores }, { ...friends, scores: neutralScores }, alone]
  const available = availableProfiles(data, legacyPeople)
  expect(available.map(entry => entry.id)).toEqual(['quiz:w', 'quiz:f', 'manual24', 'import', 'saved:0', 'saved:1'])
  const link = (index: number) => profileShareLink(available[index].scores, base)
  expect(link(0)).toBe(link(1))
  expect(currentProfile(available, 'quiz', 'quiz:f')?.name).toBe('Friends')
  data.situations.quiz.profiles = [{ ...friends, name: 'Close friends', scores: neutralScores }, alone]
  delete data.scores.quiz
  const updated = availableProfiles(data, legacyPeople)
  expect(currentProfile(updated, 'quiz', 'quiz:w')?.name).toBe('Close friends')
  expect(updated.some(entry => entry.id === 'quiz:w')).toBe(false)
  expect(jar.get(cookieNames.comparisons)).toBe(legacyCookie)

  const changed = { ...legacyPeople[1], name: 'Edited person' }
  const added = { id: newComparisonId(), name: 'New person', scores: neutralScores }
  expect(saveComparisons([changed, added])).toBeUndefined()
  expect(readComparisons()).toEqual([changed, added])
  expect(saveComparisons([{ ...added, name: 'x'.repeat(3900) }])).toBe('comparisonCookieFull')
  expect(readComparisons()).toEqual([changed, added])
})
