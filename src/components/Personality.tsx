import { useState, type FormEvent } from 'react'
import { pageSize, quizItems, quizProfile, type Answer, type Answers } from '../core/quiz'
import { byDomain, domains, type Facet, type QuizSource, type Scores } from '../core/traits'
import type { I18n, Message } from '../i18n'

const anchors = [1, 2, 3, 4, 5] as const

export function Quiz({ i, source, answers, setAnswer, page, setPage, finish }: {
  i: I18n; source: QuizSource; answers: Answers; setAnswer: (id: string, value: Answer) => void
  page: number; setPage: (page: number) => void; finish: (scores: Scores) => void
}) {
  const [review, setReview] = useState(false)
  const items = quizItems[source]
  const pageCount = Math.ceil(items.length / pageSize)
  const unanswered = items.flatMap((item, index) => answers[item.id] === undefined ? [{ item, index }] : [])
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
    <div className="section-header">
      <span id="quiz-progress">{i.t('progress', { answered, total: items.length })}</span>
      <span>{i.t('page', { index: page + 1, total: pageCount })}</span>
    </div>
    <progress aria-labelledby="quiz-progress" max={items.length} value={answered} />
    {items.slice(page * pageSize, (page + 1) * pageSize).map((item, index) =>
      <fieldset key={item.id} className="question" id={item.id} tabIndex={-1}>
        <legend>{page * pageSize + index + 1}. {item.text[i.language]}</legend>
        <div className="choices" aria-label={i.t('anchors')}>
          {anchors.map(value => <label key={value}>
            <input type="radio" name={item.id} checked={answers[item.id] === value} onChange={() => setAnswer(item.id, value)} />
            <span>{i.t(`anchor${value}` as Message)}</span>
          </label>)}
        </div>
      </fieldset>)}
    <div className="actions">
      {page > 0 && <button onClick={() => go(page - 1)}>{i.t('back')}</button>}
      <button aria-expanded={review} aria-controls="quiz-review" onClick={() => setReview(!review)}>{i.t('review')}</button>
      {unanswered.length ? page < pageCount - 1 && <button className="primary" onClick={() => go(page + 1)}>{i.t('next')}</button> :
        <button className="primary" onClick={() => {
          const profile = quizProfile(answers, source)
          if (profile) finish(profile.values)
        }}>{i.t('finish')}</button>}
    </div>
    <section id="quiz-review" hidden={!review}>
      <h2>{i.t('unanswered')}</h2>
      {unanswered.length ? <ul className="unanswered">{unanswered.map(({ item, index }) =>
        <li key={item.id}><button onClick={() => go(Math.floor(index / pageSize), item.id)}>
          {index + 1}. {item.text[i.language]}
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
