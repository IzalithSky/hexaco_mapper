import { useState } from 'react'
import { profileShareLink } from '../core/share-link'
import type { ScoreSource, Scores } from '../core/traits'
import type { I18n, Message } from '../i18n'
import { scoreSources } from '../state'
import { ScoreChart } from './Chart'
import { CopyableText } from './CopyableText'
import { ScoreImport } from './ScoreImport'

const sourceLabels = { quiz: 'fullQuiz', quiz60: 'shortQuiz', manual24: 'manualSource', import: 'importSource' } satisfies Record<ScoreSource, Message>

export function ScoreSummary({ i, source, scores, neutral, quizScores, shortQuizScores, manualScores, select, load }: {
  i: I18n; source: ScoreSource; scores: Scores; neutral: boolean
  quizScores?: Scores; shortQuizScores?: Scores; manualScores?: Scores
  select: (source: ScoreSource) => void; load: (scores: Scores) => void
}) {
  const [compare, setCompare] = useState(false)
  const quizSource = source === 'quiz60' || (source !== 'quiz' && !quizScores && shortQuizScores) ? 'quiz60' : 'quiz'
  const quizResult = quizSource === 'quiz60' ? shortQuizScores : quizScores
  const comparison = compare && quizResult && manualScores ? { quizResult, manualScores } : undefined
  const inputPage = source === 'quiz60' ? '#/quiz/short' : source === 'quiz' ? '#/quiz' : '#/manual'
  const link = neutral ? undefined : profileShareLink(scores, location.href)
  return <section className="panel score-summary">
    <h1>{i.t('scoreSummary')}</h1>
    <a href="#/sources">{i.t('sources')}</a>
    <fieldset className="score-sources">
      <legend>{i.t('source')}</legend>
      {scoreSources.map(key => <label key={key}>
        <input type="radio" name="score-source" checked={source === key} onChange={() => select(key)} />
        {i.t(sourceLabels[key])}
      </label>)}
    </fieldset>
    {source === 'import' ? <ScoreImport i={i} load={load} /> :
      <a href={inputPage}>{i.t(source === 'manual24' ? 'enter' : 'quiz')}</a>}
    {source === 'quiz60' && <p className="muted">{i.t('shortQuizNote')}</p>}
    {neutral && <p className="muted">{i.t('neutralScores')}</p>}
    {link && <>
      <CopyableText key={link} i={i} label="matchLink" action="copyMatchLink" text={link} />
      <a className="button" href="#/matches">{i.t('viewMatches')}</a>
    </>}
    <div className="score-comparison">
      <label>
        <input type="checkbox" checked={Boolean(comparison)} disabled={!quizResult || !manualScores}
          onChange={event => setCompare(event.target.checked)} />
        {i.t('compareScores')}
      </label>
      {(!quizResult || !manualScores) && <p className="muted">{i.t('comparisonNeedsScores')}</p>}
    </div>
    <ScoreChart i={i} scores={comparison?.quizResult ?? scores} comparison={comparison && {
      scores: comparison.manualScores, label: i.t('manualSource'), profileLabel: i.t(sourceLabels[quizSource]),
      differenceLabel: i.t('manualMinusQuiz'), title: i.t('compareScores'),
    }} />
  </section>
}
