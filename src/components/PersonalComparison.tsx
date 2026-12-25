import { useMemo, useState, type FormEvent } from 'react'
import { profileLabel, type AvailableProfile } from '../available-profiles'
import { newComparisonId, type ComparisonEntry, type saveComparisons } from '../comparisons'
import { compareProfiles } from '../core/scoring'
import { profileShareLink, readProfileLink } from '../core/share-link'
import type { I18n, Message } from '../i18n'
import { ScoreChart } from './Chart'
import { CopyableText } from './CopyableText'
import { ProfilePicker } from './ProfilePicker'

const blankEntry = { name: '', link: '' }

export function PersonalComparison({ i, available, current, entries, save }: {
  i: I18n; available: AvailableProfile[]; current?: AvailableProfile; entries: ComparisonEntry[]
  save: (entries: ComparisonEntry[]) => ReturnType<typeof saveComparisons>
}) {
  const [draft, setDraft] = useState(blankEntry)
  const [editing, setEditing] = useState<number>()
  const [baselineId, setBaselineId] = useState<string>()
  const [selectedId, setSelectedId] = useState<string>()
  const [error, setError] = useState<Message>()
  const baseline = available.find(entry => entry.id === baselineId) ?? current ?? available[0]
  const ranked = useMemo(() => baseline ? available.filter(entry => entry.id !== baseline.id).map(entry => ({
    entry, result: compareProfiles(baseline.scores, entry.scores),
  })).sort((a, b) => b.result.similarity - a.result.similarity) : [], [available, baseline])
  const selected = ranked.find(row => row.entry.id === selectedId) ?? ranked[0]
  const selectedMatchLink = selected ? profileShareLink(selected.entry.scores, location.href) : ''

  function resetForm() {
    setDraft(blankEntry)
    setEditing(undefined)
    setError(undefined)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const name = draft.name.trim()
    const scores = readProfileLink(draft.link, location.href)
    if (!name || !scores) {
      setError(name ? 'invalidMatchLink' : 'comparisonNameRequired')
      return
    }
    const id = editing ?? newComparisonId()
    const entry = { id, name, scores }
    const next = editing === undefined ? [...entries, entry] : entries.map(person => person.id === id ? entry : person)
    const issue = save(next)
    if (issue) {
      setError(issue)
      return
    }
    setSelectedId(`saved:${id}`)
    resetForm()
  }

  function edit(person: ComparisonEntry) {
    setDraft({ name: person.name, link: profileShareLink(person.scores, location.href) })
    setEditing(person.id)
    setError(undefined)
    document.getElementById('comparison-name')?.focus()
  }

  function remove(person: ComparisonEntry) {
    const issue = save(entries.filter(entry => entry.id !== person.id))
    if (issue) {
      setError(issue)
      return
    }
    resetForm()
  }

  function controls(entry: AvailableProfile) {
    const person = entries.find(person => `saved:${person.id}` === entry.id)
    return person && <>
      <button type="button" onClick={() => edit(person)}>{i.t('comparisonEdit')}</button>
      <button type="button" onClick={() => remove(person)}>{i.t('remove', { name: person.name })}</button>
    </>
  }

  return <section aria-labelledby="comparison-heading">
    <h1 id="comparison-heading">{i.t('personalComparison')}</h1>
    <p className="muted">{i.t('comparisonIntro')} <a href="#/sources/personal">{i.t('personalMethodLink')}</a></p>
    {!baseline && <p className="muted">{i.t('comparisonNeedsProfile')} <a href="#/scores">{i.t('scoreSummary')}</a></p>}
    {selected && <p className="muted">{i.t('personalComparisonMethod')}</p>}
    <div className="browse-grid">
      <div className="panel comparison-sidebar">
        {baseline && <div className="comparison-baseline">
          <ProfilePicker i={i} label="comparisonBaseline" entries={available} value={baseline.id} select={setBaselineId} />
          {baseline.source === 'saved' && <div className="actions">{controls(baseline)}</div>}
        </div>}
        <form className="comparison-form" onSubmit={submit}>
          <label htmlFor="comparison-name">{i.t('comparisonName')}</label>
          <input id="comparison-name" type="text" required value={draft.name}
            onChange={event => setDraft({ ...draft, name: event.target.value })} />
          <label htmlFor="comparison-link">{i.t('matchLink')}</label>
          <input id="comparison-link" type="text" required value={draft.link} autoCapitalize="none" spellCheck={false}
            onChange={event => setDraft({ ...draft, link: event.target.value })} />
          <div className="actions">
            <button className="primary" type="submit">{i.t(editing === undefined ? 'comparisonAdd' : 'comparisonSave')}</button>
            {editing !== undefined && <button type="button" onClick={resetForm}>{i.t('comparisonCancel')}</button>}
          </div>
          {error && <p className="error" role="alert">{i.t(error)}</p>}
        </form>
        {ranked.length > 0 && <ul className="comparison-people">
          {ranked.map(({ entry, result }) => <li key={entry.id}>
            <button type="button" aria-pressed={selected?.entry.id === entry.id} onClick={() => setSelectedId(entry.id)}>
              <span>{profileLabel(i, entry, true)}</span>
              <span className="match-score">{i.affinity(result.similarity)}</span>
            </button>
          </li>)}
        </ul>}
      </div>
      {selected && baseline && <article className="panel sheet">
        <div className="section-header">
          <h2>{profileLabel(i, selected.entry, true)}</h2>
          <span className="match-score">
            {i.t('profileSimilarity', { score: i.affinity(selected.result.similarity) })}
          </span>
        </div>
        <p className="muted">
          {i.t('averageFacetGap', { difference: i.number(Math.round(selected.result.averageGap * 10) / 10) })}
        </p>
        <div className="actions">
          <a className="button primary" href={selectedMatchLink}>{i.t('viewMatches')}</a>
          {selected.entry.source === 'saved' && controls(selected.entry)}
        </div>
        <CopyableText key={selected.entry.id} i={i} label="matchLink" action="copyMatchLink" text={selectedMatchLink} />
        <ScoreChart i={i} scores={baseline.scores} comparison={{
          scores: selected.entry.scores, label: profileLabel(i, selected.entry, true), profileLabel: profileLabel(i, baseline, true),
          differenceLabel: i.t('comparisonMinusBaseline'), title: i.t('personalComparison'),
        }} />
      </article>}
    </div>
  </section>
}
