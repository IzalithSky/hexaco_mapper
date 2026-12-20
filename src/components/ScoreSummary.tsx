import { facets, type ScoreSource, type Scores } from '../core/traits'
import type { I18n, Message } from '../i18n'
import { scoreSources } from '../state'
import { ScoreChart } from './Chart'
import { ScoreExport, ScoreImport } from './ScoreString'

const sourceLabels = { quiz: 'quizNav', manual24: 'manualSource', import: 'importSource' } satisfies Record<ScoreSource, Message>

export function ScoreSummary({ i, source, scores, neutral, quizScores, manualScores, select, load }: {
  i: I18n; source: ScoreSource; scores: Scores; neutral: boolean
  quizScores?: Scores; manualScores?: Scores
  select: (source: ScoreSource) => void; load: (scores: Scores) => void
}) {
  const inputPage = source === 'quiz' ? '#/quiz' : '#/manual'
  const comparisonNumber = new Intl.NumberFormat(i.language, { maximumFractionDigits: 2 })
  const differenceNumber = new Intl.NumberFormat(i.language, { maximumFractionDigits: 2, signDisplay: 'exceptZero' })
  return <section className="panel score-summary">
    <h1>{i.t('scoreSummary')}</h1>
    <fieldset className="score-sources">
      <legend>{i.t('source')}</legend>
      {scoreSources.map(key => <label key={key}>
        <input type="radio" name="score-source" checked={source === key} onChange={() => select(key)} />
        {i.t(sourceLabels[key])}
      </label>)}
    </fieldset>
    {source === 'import' ? <ScoreImport i={i} load={load} /> :
      <a href={inputPage}>{i.t(source === 'quiz' ? 'quiz' : 'enter')}</a>}
    {neutral && <p className="muted">{i.t('neutralScores')}</p>}
    <ScoreExport key={source + JSON.stringify(scores)} i={i} scores={scores} />
    {!neutral && <a className="button" href="#/matches">{i.t('viewMatches')}</a>}
    <details className="score-comparison">
      <summary id="score-comparison-label">{i.t('compareScores')}</summary>
      {quizScores && manualScores ? <table aria-labelledby="score-comparison-label">
        <thead>
          <tr>
            <th scope="col">{i.t('facet')}</th>
            <th scope="col">{i.t('quizNav')}</th>
            <th scope="col">{i.t('manualSource')}</th>
            <th scope="col">{i.t('manualMinusQuiz')}</th>
          </tr>
        </thead>
        <tbody>
          {facets.map(facet => <tr key={facet}>
            <th scope="row">{i.trait(facet)}</th>
            <td>{comparisonNumber.format(quizScores[facet])}</td>
            <td>{comparisonNumber.format(manualScores[facet])}</td>
            <td>{differenceNumber.format(manualScores[facet] - quizScores[facet])}</td>
          </tr>)}
        </tbody>
      </table> : <>
        <p className="muted">{i.t('comparisonNeedsScores')}</p>
        <div className="actions">
          {!quizScores && <a href="#/quiz">{i.t('quiz')}</a>}
          {!manualScores && <a href="#/manual">{i.t('enter')}</a>}
        </div>
      </>}
    </details>
    <ScoreChart i={i} scores={scores} />
  </section>
}
