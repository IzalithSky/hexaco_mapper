import type { ScoreSource, Scores } from '../core/traits'
import type { Mapping } from '../core/mapping'
import { summaryMatches } from '../core/scoring'
import { summaryLink } from '../core/summary-link'
import type { I18n, Message } from '../i18n'
import { scoreSources } from '../state'
import { ScoreChart } from './Chart'
import { ScoreExport, ScoreImport } from './ScoreString'
import { CopyableText } from './CopyableText'
import { LocalizedName, matchesHref } from './Catalogue'

const sourceLabels = { quiz: 'quizNav', manual24: 'manualSource', import: 'importSource' } satisfies Record<ScoreSource, Message>

export function ScoreSummary({ i, source, scores, neutral, mappings, shared, unavailableMappings, select, load }: {
  i: I18n; source: ScoreSource; scores: Scores; neutral: boolean
  mappings: Mapping[]; shared: boolean; unavailableMappings: string[]
  select: (source: ScoreSource) => void; load: (scores: Scores) => void
}) {
  const inputPage = source === 'quiz' ? '#/quiz' : '#/manual'
  const profile = { source, values: scores }
  const highlights = neutral ? undefined : summaryMatches(profile, mappings)
  const mappingIds = [...mappings.map(mapping => mapping.id), ...unavailableMappings]
  const fixedLink = neutral ? undefined : summaryLink(scores, mappingIds, location.href)
  return <section className="panel score-summary">
    <h1>{i.t(shared ? 'sharedSummary' : 'scoreSummary')}</h1>
    {shared ? <p className="muted">{i.t('sharedProfileInfo')} <a href="#/scores">{i.t('backToMyScores')}</a></p> : <>
    <fieldset className="score-sources">
      <legend>{i.t('source')}</legend>
      {scoreSources.map(key => <label key={key}>
        <input type="radio" name="score-source" checked={source === key} onChange={() => select(key)} />
        {i.t(sourceLabels[key])}
      </label>)}
    </fieldset>
    {source === 'import' ? <ScoreImport i={i} load={load} /> :
      <a href={inputPage}>{i.t(source === 'quiz' ? 'quiz' : 'enter')}</a>}
    </>}
    {!!unavailableMappings.length && <p role="status" className="muted">
      {i.t('unavailableSharedMappings', { names: unavailableMappings.join(', ') })}
    </p>}
    {neutral && <p className="muted">{i.t('neutralScores')}</p>}
    <ScoreExport key={source + JSON.stringify(scores)} i={i} scores={scores} />
    {fixedLink && <>
      <CopyableText key={fixedLink} i={i} label="summaryLink" action="copySummaryLink" text={fixedLink} />
      <p className="muted">{i.t('summaryLinkHelp')}</p>
    </>}
    {highlights && <section className="summary-highlights" aria-label={i.t('summaryHighlights')}>
      <p className="muted">{i.t('summaryHighlightsInfo')} {!shared && <a href="#/matches">{i.t('chooseCategories')}</a>}</p>
      {mappings.length ? <div className="summary-match-grid">{(['closest', 'least'] as const).map(kind => <section key={kind}>
        <h2>{i.t(kind === 'closest' ? 'closestMatches' : 'leastMatches')}</h2>
        <ol className="summary-match-list">{highlights[kind].map(entry => <li key={`${entry.mapping.id}/${entry.archetype.id}`}>
          <a href={shared ? summaryLink(scores, mappingIds, location.href, matchesHref(entry.mapping.id, entry.archetype.id)) :
            matchesHref(entry.mapping.id, entry.archetype.id)}>
            <span><LocalizedName i={i} text={entry.archetype.name} />
              <small className="summary-category"><LocalizedName i={i} text={entry.mapping.name} /></small>
            </span>
            <span className="match-score">{i.affinity(entry.affinity)}</span>
          </a>
        </li>)}</ol>
      </section>)}</div> : <p className="muted">{i.t('noSelectedMappings')}</p>}
    </section>}
    <ScoreChart i={i} scores={scores} />
  </section>
}
