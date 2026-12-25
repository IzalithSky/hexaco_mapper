import { useRef, useState, type FormEvent } from 'react'
import { pageSize, quizItems, type Answer } from '../core/quiz'
import { mergeQuestion, missingRatings, rateQuestion, scoreQuizDraft, splitQuestion, type QuizDraft } from '../core/situational-quiz'
import { QuizProfiles } from './QuizProfiles'
import { byDomain, domains, type Facet, type QuizSource, type Scores } from '../core/traits'
import type { I18n } from '../i18n'

const anchors = [
  { value: 1, number: '-2', label: 'anchor1' },
  { value: 2, number: '-1', label: 'anchor2' },
  { value: 3, number: '0', label: 'anchor3' },
  { value: 4, number: '+1', label: 'anchor4' },
  { value: 5, number: '+2', label: 'anchor5' },
] as const

type ChangeDraft = (edit: (draft: QuizDraft) => QuizDraft) => void

function Choices({ i, name, answer, rate }: {
  i: I18n; name: string; answer?: Answer; rate: (value: Answer) => void
}) {
  return <div className="choices">
    {anchors.map(({ value, number, label }) => <label key={value} title={i.t(label)}>
      <input type="radio" name={name} value={value} checked={answer === value}
        aria-label={`${number} ${i.t(label)}`} onChange={() => rate(value)} />
      <span aria-hidden="true">{number}</span>
    </label>)}
  </div>
}

function Question({ i, draft, item, number, change }: {
  i: I18n; draft: QuizDraft; item: (typeof quizItems.quiz)[number]; number: number; change: ChangeDraft
}) {
  const [merging, setMerging] = useState(false)
  const [choice, setChoice] = useState<Answer>()
  const toggle = useRef<HTMLButtonElement>(null)
  const { id } = item
  const split = draft.splits[id]
  const modeLabel = i.t(split ? 'answerShared' : 'answerByProfile')

  function merge(answer?: Answer) {
    change(current => mergeQuestion(current, id, answer))
    setMerging(false)
    toggle.current?.focus()
  }

  function changeMode() {
    if (!split) {
      setMerging(false)
      change(current => splitQuestion(current, id))
    } else {
      const ratings = [...new Set(Object.values(split))]
      if (ratings.length < 2) merge(ratings[0])
      else {
        setChoice(undefined)
        setMerging(true)
        requestAnimationFrame(() => document.getElementById(`merge-${id}`)?.focus())
      }
    }
  }

  return <fieldset className="question" id={id} tabIndex={-1}>
    <legend>{number}. {item.text[i.language]}</legend>
    <div className="question-responses">
      <div className="question-ratings" id={`ratings-${id}`}>
        {split ? draft.profiles.map(profile => <fieldset key={profile.id} className="profile-rating">
          <legend>{profile.name}</legend>
          <Choices i={i} name={`${id}-${profile.id}`} answer={split[profile.id]}
            rate={value => change(current => rateQuestion(current, id, value, profile.id))} />
        </fieldset>) : <Choices i={i} name={id} answer={draft.answers[id]}
          rate={value => change(current => rateQuestion(current, id, value))} />}
      </div>
      {draft.profiles.length > 1 && <button type="button" className="question-mode" ref={toggle}
        aria-label={modeLabel} title={modeLabel} aria-expanded={Boolean(split)} aria-controls={`ratings-${id}`}
        onClick={changeMode}>
        {split ? '−' : '+'}
      </button>}
    </div>
    {split && merging && <div className="merge-rating">
      <label htmlFor={`merge-${id}`}>{i.t('chooseSharedRating')}</label>
      <select id={`merge-${id}`} value={choice ?? ''} onChange={event =>
        setChoice(event.target.value ? Number(event.target.value) as Answer : undefined)}>
        <option value="">{i.t('chooseRating')}</option>
        {anchors.map(({ value, number, label }) =>
          <option key={value} value={value} aria-label={`${number} ${i.t(label)}`}>{number}</option>)}
      </select>
      <div className="actions">
        <button type="button" disabled={choice === undefined} onClick={() => merge(choice)}>{i.t('useSharedRating')}</button>
        <button type="button" onClick={() => { setMerging(false); toggle.current?.focus() }}>{i.t('comparisonCancel')}</button>
      </div>
    </div>}
  </fieldset>
}

export function Quiz({ i, source, draft, change, page, setPage, finish }: {
  i: I18n; source: QuizSource; draft: QuizDraft; change: ChangeDraft
  page: number; setPage: (page: number) => void; finish: (result: NonNullable<ReturnType<typeof scoreQuizDraft>>) => void
}) {
  const [review, setReview] = useState(false)
  const items = quizItems[source]
  const pageCount = Math.ceil(items.length / pageSize)
  const unanswered = items.flatMap((item, index) => {
    const missing = missingRatings(draft, item.id)
    return missing ? [{ item, index, missing }] : []
  })
  const answered = items.length - unanswered.length
  function go(next: number, id?: string) {
    setPage(next)
    requestAnimationFrame(() => document.getElementById(id ?? 'quiz-heading')?.focus())
  }
  return <section className="panel quiz">
    <h1 id="quiz-heading" tabIndex={-1}>{i.t('quiz')}</h1>
    <nav className="actions" aria-label={i.t('quizLength')}>
      <a className={source === 'quiz' ? 'button primary' : 'button'} aria-current={source === 'quiz' ? 'page' : undefined}
        href="#/quiz">{i.t('fullQuiz')}</a>
      <a className={source === 'quiz60' ? 'button primary' : 'button'} aria-current={source === 'quiz60' ? 'page' : undefined}
        href="#/quiz/short">{i.t('shortQuiz')}</a>
    </nav>
    <p>{i.t('quizIntro', { count: items.length })}</p>
    <p className="muted">{i.t(source === 'quiz60' ? 'shortQuizNote' : 'translation')} <a href="#/sources/questionnaire">{i.t('sources')}</a></p>
    <QuizProfiles i={i} profiles={draft.profiles} change={change} />
    <ul className="rating-scale" aria-label={i.t('anchors')}>
      {anchors.map(({ value, number, label }) => <li key={value}><strong>{number}</strong> {i.t(label)}</li>)}
    </ul>
    <div className="section-header">
      <span id="quiz-progress">{i.t('progress', { answered, total: items.length })}</span>
      <span>{i.t('page', { index: page + 1, total: pageCount })}</span>
    </div>
    <progress aria-labelledby="quiz-progress" max={items.length} value={answered} />
    {items.slice(page * pageSize, (page + 1) * pageSize).map((item, index) =>
      <Question key={item.id} i={i} item={item} number={page * pageSize + index + 1} draft={draft} change={change} />)}
    <div className="actions">
      {page > 0 && <button onClick={() => go(page - 1)}>{i.t('back')}</button>}
      <button aria-expanded={review} aria-controls="quiz-review" onClick={() => setReview(!review)}>{i.t('review')}</button>
      {page < pageCount - 1 &&
        <button className={unanswered.length ? 'primary' : undefined} onClick={() => go(page + 1)}>{i.t('next')}</button>}
      {!unanswered.length &&
        <button className="primary" onClick={() => {
          const result = scoreQuizDraft(draft, source)
          if (result) finish(result)
        }}>{i.t('finish')}</button>}
    </div>
    <section id="quiz-review" hidden={!review}>
      <h2>{i.t('unanswered')}</h2>
      {unanswered.length ? <ul className="unanswered">{unanswered.map(({ item, index, missing }) =>
        <li key={item.id}><button onClick={() => go(Math.floor(index / pageSize), item.id)}>
          {index + 1}. {item.text[i.language]}
          {!!missing.length && <small>{i.t('missingProfileRatings', {
            names: new Intl.ListFormat(i.language).format(missing.map(profile => profile.name)),
          })}</small>}
        </button></li>)}</ul> : <p>{i.t('allAnswered')}</p>}
    </section>
  </section>
}

function ScoreSlider({ i, axis, value, update }: {
  i: I18n; axis: Facet; value: number; update: (value: number) => void
}) {
  const id = `score-${axis}`
  const formattedValue = i.number(value)
  return <div className="score-field">
    <label htmlFor={id}>{i.trait(axis)}</label>
    <output htmlFor={id} aria-hidden="true">{formattedValue}</output>
    <input id={id} type="range" min={0} max={100} step="any" value={value}
      aria-describedby={`definition-${axis}`} aria-valuetext={formattedValue}
      onChange={event => update(Math.round(event.currentTarget.valueAsNumber * 10) / 10)} />
    <small id={`definition-${axis}`}>{i.definition(axis)}</small>
  </div>
}

export function Manual({ i, scores, update, finish }: {
  i: I18n; scores: Scores; update: (axis: Facet, value: number) => void; finish: (scores: Scores) => void
}) {
  function submit(event: FormEvent) {
    event.preventDefault()
    finish(scores)
  }
  return <section className="panel">
    <h1 id="manual-heading">{i.t('enter')}</h1>
    <p className="muted">{i.t('manualIntro')}</p>
    <form onSubmit={submit} aria-labelledby="manual-heading">
      <div className="manual-grid">
        {domains.map(domain => <fieldset key={domain} className="score-group">
          <legend>{i.trait(domain)}</legend>
          {byDomain[domain].map(axis => <ScoreSlider key={axis} i={i} axis={axis} value={scores[axis]}
            update={value => update(axis, value)} />)}
        </fieldset>)}
      </div>
      <div className="actions"><button type="submit" className="primary">{i.t('useScores')}</button></div>
    </form>
  </section>
}
