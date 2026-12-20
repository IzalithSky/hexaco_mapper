import type { ScoreSource, Scores } from '../core/traits'
import type { I18n, Message } from '../i18n'
import { scoreSources } from '../state'
import { ScoreChart } from './Chart'
import { ScoreExport, ScoreImport } from './ScoreString'

const sourceLabels = { quiz: 'quizNav', manual24: 'manualSource', import: 'importSource' } satisfies Record<ScoreSource, Message>

export function ScoreSummary({ i, source, scores, neutral, select, load }: {
  i: I18n; source: ScoreSource; scores: Scores; neutral: boolean
  select: (source: ScoreSource) => void; load: (scores: Scores) => void
}) {
  const inputPage = source === 'quiz' ? '#/quiz' : '#/manual'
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
    <ScoreChart i={i} scores={scores} />
  </section>
}
