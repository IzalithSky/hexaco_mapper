import { useState, type FormEvent } from 'react'
import { items, pageCount, pageSize, quizProfile, type Answer, type Answers } from '../core/quiz'
import { byDomain, domainModel, domains, parseScore, profileSummary, traitSummary, type Axis, type Model, type Profile, type Scores, type Traits } from '../core/traits'
import type { I18n, Message } from '../i18n'
import { Chart } from './Chart'
import { ScoreString } from './ScoreString'

const anchors = [1, 2, 3, 4, 5] as const

export function Quiz({ i, answers, setAnswer, page, setPage, finish, back }: {
  i: I18n; answers: Answers; setAnswer: (id: string, value: Answer) => void
  page: number; setPage: (page: number) => void; finish: (profile: Profile) => void; back: () => void
}) {
  const [review, setReview] = useState(false)
  const unanswered = items.flatMap((item, index) => answers[item.id] === undefined ? [{ item, index }] : [])
  const answered = items.length - unanswered.length
  function go(next: number, id?: string) {
    setPage(next)
    requestAnimationFrame(() => document.getElementById(id ?? 'quiz-heading')?.focus())
  }
  return <section className="panel quiz">
    <h1 id="quiz-heading" tabIndex={-1}>{i.t('quiz')}</h1>
    <p>{i.t('quizIntro')}</p>
    <p className="muted">{i.t('translation')} <a href="https://ipip.ori.org/newHEXACO_PI_key.htm">{i.t('sourceKey')}</a> · <a href="https://ipip.ori.org/newHEXACO_PI_table.htm">{i.t('sourceTable')}</a></p>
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
      <button onClick={() => page ? go(page - 1) : back()}>{i.t('back')}</button>
      {page < pageCount - 1 && <button className="primary" onClick={() => go(page + 1)}>{i.t('next')}</button>}
      <button aria-expanded={review} aria-controls="quiz-review" onClick={() => setReview(!review)}>{i.t('review')}</button>
      <button className="primary" disabled={Boolean(unanswered.length)} onClick={() => {
        const profile = quizProfile(answers)
        if (profile) finish(profile)
      }}>{i.t('finish')}</button>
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

function ScoreField({ i, axis, value, onValue, onInvalid }: {
  i: I18n; axis: Axis; value: number; onValue: (value: number) => void; onInvalid: (invalid: boolean) => void
}) {
  const [editing, setEditing] = useState<{ value: string; language: I18n['language'] }>()
  const invalid = editing && parseScore(editing.value, editing.language) === undefined
  return <div className="score-field">
    <label htmlFor={`slider-${axis}`}>{i.trait(axis)}</label>
    <small>{i.definition(axis)}</small>
    <input id={`slider-${axis}`} aria-label={i.t('sliderFor', { trait: i.trait(axis) })}
      type="range" min="0" max="100" step="any" value={value}
      onChange={event => { setEditing(undefined); onInvalid(false); onValue(Number(event.target.value)) }} />
    <input type="text" inputMode="decimal" aria-label={i.t('scoreFor', { trait: i.trait(axis) })}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? `error-${axis}` : undefined}
      value={editing?.language === i.language || invalid ? editing?.value : i.number(value)}
      onChange={event => {
        const raw = event.target.value
        const parsed = parseScore(raw, i.language)
        setEditing({ value: raw, language: i.language })
        onInvalid(parsed === undefined)
        if (parsed !== undefined) onValue(parsed)
      }}
      onBlur={() => { if (!invalid) setEditing(undefined) }} />
    {invalid && <small className="error" id={`error-${axis}`}>{i.t('invalidScore')}</small>}
  </div>
}

export function Manual({ i, mode, setMode, scores, update, finish, back, quiz, copy, copySummary, loadScores, target }: {
  i: I18n; mode: 'manual6' | 'manual24'; setMode: (mode: 'manual6' | 'manual24') => void
  scores: Scores; update: (axis: Axis, value: number) => void; finish: (profile: Profile) => void; back: () => void
  quiz?: Profile; copy: () => void; copySummary: () => void; loadScores: (scores: Scores) => void; target?: { model: Model; traits: Traits }
}) {
  const [invalid, setInvalid] = useState<Axis[]>([])
  const [revision, setRevision] = useState(0)
  const draft = { source: mode, values: scores }
  const summary = profileSummary(draft)
  const select = (mode: 'manual6' | 'manual24') => { setInvalid([]); setMode(mode) }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!invalid.length) finish(draft)
  }
  return <section className="panel">
    <div className="section-header">
      <h1>{i.t('enter')}</h1>
      <div className="segments">{(['manual6', 'manual24'] as const).map(value =>
        <button key={value} type="button" aria-pressed={mode === value} onClick={() => select(value)}>{i.t(value)}</button>)}</div>
    </div>
    <p className="muted">{i.t('defaults')}</p>
    <div className="manual-grid">
      <form onSubmit={submit} key={`${mode}-${revision}`}>
        {domains.map(domain => {
          const fields = mode === 'manual6' ? [domain] : byDomain[domain]
          return <fieldset key={domain} className="score-group">
            {mode === 'manual24' && <legend>{domain} · {i.trait(domain)}</legend>}
            {fields.map(axis => <ScoreField key={axis} i={i} axis={axis} value={scores[axis]}
              onValue={value => update(axis, value)}
              onInvalid={value => setInvalid(previous => value ? [...new Set([...previous, axis])] : previous.filter(key => key !== axis))} />)}
          </fieldset>
        })}
        <div className="actions">
          <button type="button" onClick={back}>{i.t('back')}</button>
          <button type="submit" className="primary" disabled={Boolean(invalid.length)}>{i.t('useScores')}</button>
        </div>
      </form>
      <aside className="preview">
        <h2>{i.t('preview')}</h2>
        <Chart i={i} traits={target && traitSummary(target.model, target.traits)} player={summary} draft />
        {mode === 'manual24' && <>
          <Summary i={i} values={summary} />
          <button onClick={() => { setInvalid([]); setRevision(revision + 1); copySummary() }}>{i.t('copySummary')}</button>
        </>}
        {quiz && <button onClick={() => { setInvalid([]); setRevision(revision + 1); copy() }}>{i.t('copyQuiz')}</button>}
        <ScoreString i={i} scores={mode === 'manual24' && !invalid.length ? scores : undefined}
          onPaste={values => { setInvalid([]); setRevision(revision + 1); loadScores(values) }} />
      </aside>
    </div>
  </section>
}

export function Summary({ i, values }: { i: I18n; values: Scores }) {
  return <section className="summary">
    <h2>{i.t('summary')}</h2>
    <dl>{domains.map(axis => <div key={axis}><dt>{i.trait(axis)}</dt><dd>{i.number(values[axis])}</dd></div>)}</dl>
  </section>
}
