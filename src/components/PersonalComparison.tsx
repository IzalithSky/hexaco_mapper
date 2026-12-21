import { useMemo, useState, type FormEvent } from 'react'
import { readComparisonLink, type ComparisonEntry, type saveComparisons } from '../comparisons'
import { compareProfiles } from '../core/scoring'
import { profileShareLink } from '../core/share-link'
import type { Profile } from '../core/traits'
import type { I18n, Message } from '../i18n'
import { ScoreChart } from './Chart'
import { CopyableText } from './CopyableText'

const blankEntry = { name: '', link: '' }

export function PersonalComparison({ i, profile, entries, save }: {
  i: I18n; profile?: Profile; entries: ComparisonEntry[]
  save: (entries: ComparisonEntry[]) => ReturnType<typeof saveComparisons>
}) {
  const [draft, setDraft] = useState(blankEntry)
  const [editing, setEditing] = useState<number>()
  const [selectedIndex, setSelectedIndex] = useState<number>()
  const [error, setError] = useState<Message>()
  const ranked = useMemo(() => entries.map((entry, index) => ({
    entry, index, result: profile ? compareProfiles(profile.values, entry.scores) : undefined,
  })).sort((a, b) => (b.result?.similarity ?? 0) - (a.result?.similarity ?? 0)), [entries, profile])
  const selected = ranked.find(row => row.index === selectedIndex) ?? ranked[0]
  const selectedMatchLink = selected ? profileShareLink(selected.entry.scores, location.href) : ''

  function resetForm() {
    setDraft(blankEntry)
    setEditing(undefined)
    setError(undefined)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const name = draft.name.trim()
    const scores = readComparisonLink(draft.link.trim(), location.href)
    if (!name || !scores) {
      setError(name ? 'invalidMatchLink' : 'comparisonNameRequired')
      return
    }
    const index = editing ?? entries.length
    const next = [...entries]
    next[index] = { name, scores }
    const issue = save(next)
    if (issue) {
      setError(issue)
      return
    }
    setSelectedIndex(index)
    resetForm()
  }

  function edit(index: number) {
    const entry = entries[index]
    setDraft({ name: entry.name, link: profileShareLink(entry.scores, location.href) })
    setEditing(index)
    setError(undefined)
    document.getElementById('comparison-name')?.focus()
  }

  function remove(index: number) {
    const issue = save(entries.filter((_, position) => position !== index))
    if (issue) {
      setError(issue)
      return
    }
    setSelectedIndex(undefined)
    resetForm()
  }

  return <section aria-labelledby="comparison-heading">
    <h1 id="comparison-heading">{i.t('personalComparison')}</h1>
    <p className="muted">{i.t('comparisonIntro')} <a href="#/sources/personal">{i.t('personalMethodLink')}</a></p>
    {!profile && <p className="muted">{i.t('comparisonNeedsProfile')} <a href="#/scores">{i.t('scoreSummary')}</a></p>}
    {selected && profile && <p className="muted">{i.t('personalComparisonMethod')}</p>}
    <div className="browse-grid">
      <div className="panel comparison-sidebar">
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
          {ranked.map(({ entry, index, result }) => <li key={index}>
            <button type="button" aria-pressed={selected?.index === index} onClick={() => setSelectedIndex(index)}>
              <span>{entry.name}</span>
              {result && <span className="match-score">{i.affinity(result.similarity)}</span>}
            </button>
          </li>)}
        </ul>}
      </div>
      {selected && <article className="panel sheet">
        <div className="section-header">
          <h2>{selected.entry.name}</h2>
          {selected.result && <span className="match-score">
            {i.t('profileSimilarity', { score: i.affinity(selected.result.similarity) })}
          </span>}
        </div>
        {selected.result && <p className="muted">
          {i.t('averageFacetGap', { difference: i.number(Math.round(selected.result.averageGap * 10) / 10) })}
        </p>}
        <div className="actions">
          <a className="button primary" href={selectedMatchLink}>{i.t('viewMatches')}</a>
          <button type="button" onClick={() => edit(selected.index)}>{i.t('comparisonEdit')}</button>
          <button type="button" onClick={() => remove(selected.index)}>{i.t('remove', { name: selected.entry.name })}</button>
        </div>
        <CopyableText key={selectedMatchLink} i={i} label="matchLink" action="copyMatchLink" text={selectedMatchLink} />
        {profile && <ScoreChart i={i} scores={profile.values} comparison={{
          scores: selected.entry.scores, label: selected.entry.name, profileLabel: i.t('player'),
          differenceLabel: i.t('personMinusYou'), title: i.t('personalComparison'),
        }} />}
      </article>}
    </div>
  </section>
}
