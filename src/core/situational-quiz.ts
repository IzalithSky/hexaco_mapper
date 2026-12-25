import { quizItems, quizProfile, type Answer, type Answers } from './quiz'
import type { QuizSource, Scores } from './traits'

export type QuizProfile = { id: string; name: string; scores?: Scores }
export type QuizSituations = { profiles: QuizProfile[]; splits: Record<string, Answers> }
export type QuizDraft = QuizSituations & { answers: Answers }

export function profileNameKey(name: string) {
  return name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
}

export function profileNameIssue(profiles: QuizProfile[], name: string, id?: string) {
  const key = profileNameKey(name)
  if (!key) return 'profileNameRequired'
  if (profiles.some(profile => profile.id !== id && profileNameKey(profile.name) === key)) return 'profileNameDuplicate'
}

export function missingRatings(draft: QuizDraft, item: string) {
  const split = draft.splits[item]
  if (!split) return draft.answers[item] === undefined ? [] : undefined
  const missing = draft.profiles.filter(profile => split[profile.id] === undefined)
  return missing.length ? missing : undefined
}

export function rateQuestion(draft: QuizDraft, item: string, answer: Answer, profileId?: string): QuizDraft {
  const split = draft.splits[item]
  if (split) {
    if (profileId === undefined || !draft.profiles.some(profile => profile.id === profileId)) return draft
    return { ...draft, splits: { ...draft.splits, [item]: { ...split, [profileId]: answer } } }
  }
  return profileId === undefined ? { ...draft, answers: { ...draft.answers, [item]: answer } } : draft
}

export function splitQuestion(draft: QuizDraft, item: string): QuizDraft {
  if (draft.profiles.length < 2 || draft.splits[item]) return draft
  const answers = { ...draft.answers }
  const answer = answers[item]
  delete answers[item]
  const ratings = answer === undefined ? {} : { [draft.profiles[0].id]: answer }
  return { ...draft, answers, splits: { ...draft.splits, [item]: ratings } }
}

export function mergeQuestion(draft: QuizDraft, item: string, answer?: Answer): QuizDraft {
  if (!draft.splits[item]) return draft
  const splits = { ...draft.splits }
  const answers = { ...draft.answers }
  delete splits[item]
  if (answer === undefined) delete answers[item]
  else answers[item] = answer
  return { ...draft, answers, splits }
}

export function removeQuizProfile(draft: QuizDraft, id: string): QuizDraft {
  const profiles = draft.profiles.filter(profile => profile.id !== id)
  const answers = { ...draft.answers }
  const splits: QuizSituations['splits'] = {}
  for (const [item, ratings] of Object.entries(draft.splits)) {
    if (profiles.length > 1) {
      splits[item] = { ...ratings }
      delete splits[item][id]
    } else {
      const answer = profiles.length ? ratings[profiles[0].id] : undefined
      if (answer === undefined) delete answers[item]
      else answers[item] = answer
    }
  }
  return { profiles, splits, answers }
}

export function scoreQuizDraft(draft: QuizDraft, source: QuizSource):
  { profiles: QuizProfile[]; ordinary?: Scores } | undefined {
  if (!draft.profiles.length) {
    const result = quizProfile(draft.answers, source)
    return result && { profiles: [], ordinary: result.values }
  }
  const profiles: QuizProfile[] = []
  for (const profile of draft.profiles) {
    const answers = { ...draft.answers }
    for (const { id } of quizItems[source]) {
      if (draft.splits[id]) answers[id] = draft.splits[id][profile.id]
    }
    const result = quizProfile(answers, source)
    if (!result) return
    profiles.push({ ...profile, scores: result.values })
  }
  return { profiles }
}
