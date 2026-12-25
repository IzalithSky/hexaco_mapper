import { useState } from 'react'
import { currentProfile, profileLabel, sourceLabels, type AvailableProfile } from '../available-profiles'
import { profileShareLink } from '../core/share-link'
import type { ScoreSource, Scores } from '../core/traits'
import type { I18n } from '../i18n'
import { neutralScores, scoreSources } from '../state'
import { ScoreChart } from './Chart'
import { CopyableText } from './CopyableText'
import { ScoreImport } from './ScoreImport'

export function ScoreSummary({ i, source, entries, selected, select, load }: {
  i: I18n; source: ScoreSource; entries: AvailableProfile[]; selected?: AvailableProfile
  select: (source: ScoreSource, id?: string) => void; load: (scores: Scores) => void
}) {
  const [compare, setCompare] = useState(false)
  const sourceEntries = entries.filter(entry => entry.source === source)
  const full = currentProfile(entries, 'quiz')
  const short = currentProfile(entries, 'quiz60')
  const quiz = selected?.source === 'quiz' || selected?.source === 'quiz60' ? selected :
    source === 'quiz60' ? short : source === 'quiz' ? full : full ?? short
  const manual = currentProfile(entries, 'manual24')
  const comparison = compare && quiz && manual ? { quiz, manual } : undefined
  const inputPage = source === 'quiz60' ? '#/quiz/short' : source === 'quiz' ? '#/quiz' : '#/manual'
  const link = selected && profileShareLink(selected.scores, location.href)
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
    {selected?.name && <label className="profile-picker">
      <span>{i.t('quizResultProfile')}</span>
      <select value={selected.id} onChange={event => select(source, event.target.value)}>
        {sourceEntries.map(entry => <option key={entry.id} value={entry.id}>{profileLabel(i, entry)}</option>)}
      </select>
    </label>}
    {source === 'import' ? <ScoreImport i={i} load={load} /> :
      <a href={inputPage}>{i.t(source === 'manual24' ? 'enter' : 'quiz')}</a>}
    {source === 'quiz60' && <p className="muted">{i.t('shortQuizNote')}</p>}
    {!selected && <p className="muted">{i.t('neutralScores')}</p>}
    {link && <>
      <CopyableText key={selected?.id} i={i} label="matchLink" action="copyMatchLink" text={link} />
      <a className="button" href="#/matches">{i.t('viewMatches')}</a>
    </>}
    <div className="score-comparison">
      <label>
        <input type="checkbox" checked={Boolean(comparison)} disabled={!quiz || !manual}
          onChange={event => setCompare(event.target.checked)} />
        {i.t('compareScores')}
      </label>
      {(!quiz || !manual) && <p className="muted">{i.t('comparisonNeedsScores')}</p>}
    </div>
    <ScoreChart i={i} scores={comparison?.quiz.scores ?? selected?.scores ?? neutralScores} comparison={comparison && {
      scores: comparison.manual.scores, label: profileLabel(i, comparison.manual), profileLabel: profileLabel(i, comparison.quiz, true),
      differenceLabel: i.t('manualMinusQuiz'), title: i.t('compareScores'),
    }} />
  </section>
}
