import { useLayoutEffect, useRef } from 'react'
import { localized, type Archetype, type Localized, type Mapping } from '../core/mapping'
import { match, rank, type Match } from '../core/scoring'
import { facetModel, profileSummary, traitSummary, type Profile } from '../core/traits'
import { defaultMappingId } from '../data/bundled'
import type { I18n } from '../i18n'
import { Chart, TraitTable } from './Chart'
import { Summary } from './Personality'
import { ScoreString } from './ScoreString'

export function Name({ i, text }: { i: I18n; text: Localized }) {
  const { value, locale } = localized(text, i.language)
  return <><span lang={locale}>{value}</span>{locale !== i.language && <small className="fallback"> ({i.t('fallback', { locale })})</small>}</>
}

export const browseHref = (mapping: string, archetype?: string) =>
  `#/browse/${encodeURIComponent(mapping)}${archetype ? `/${encodeURIComponent(archetype)}` : ''}`

export function Explanation({ i, entry }: { i: I18n; entry: Match }) {
  const reason = (label: 'aligned' | 'closest' | 'mismatch', detail: Match['aligned']) =>
    <div><dt>{i.t(label)}</dt><dd><strong>{i.trait(detail.axis)}</strong> · {i.t('player')} {i.number(detail.value)} · {i.t('gold')} {i.number(detail.centre)} ± {i.number(detail.spread)}</dd></div>
  return <dl className="reasons">
    {reason(entry.withinBand ? 'aligned' : 'closest', entry.aligned)}
    {entry.mismatch && reason('mismatch', entry.mismatch)}
  </dl>
}

export function Results({ i, profile, mappings, compare, copySummary, copyQuiz }: {
  i: I18n; profile?: Profile; mappings: Mapping[];
  compare: (mapping: string, archetype: string) => void; copySummary: () => void; copyQuiz?: () => void
}) {
  const rankLabel = (entry: ReturnType<typeof rank>[number]) => entry.joint ?
    i.t('joint', { rank: i.number(entry.rank) }) : i.number(entry.rank)
  return <section className="results">
    <header className="section-header"><h1>{i.t('matches')}</h1><a className="button" href="#/collections/results">{i.t('change')}</a></header>
    {!profile ? <p>{i.t('profilesEmpty')}</p> : <>
      <p className="muted">{i.t('source')} · {i.t(profile.source === 'quiz' ? 'quizSource' : profile.source)}</p>
      <p>{i.t('interpretation')}</p>
      {profile.source !== 'manual6' && <details className="panel">
        <summary>{i.t('summary')}</summary>
        <Summary i={i} values={profileSummary(profile)} />
        <div className="actions"><button onClick={copySummary}>{i.t('copySummary')}</button>
          {copyQuiz && <button onClick={copyQuiz}>{i.t('copyQuiz')}</button>}</div>
      </details>}
      {profile.source !== 'manual6' && <ScoreString i={i} scores={profile.values} panel />}
      {!mappings.length && <p>{i.t('selectOne')}</p>}
      {mappings.map(mapping => {
        const candidates = rank(profile, mapping)
        const best = candidates[0]
        const resolution = i.t(best.resolution === facetModel ? 'manual24' : 'manual6')
        return <article key={mapping.id} className="panel result">
          <h2><Name i={i} text={mapping.name} /></h2>
          <div className="best">
            <div><p className="eyebrow">{i.t('best')}{best.joint && ` · ${rankLabel(best)}`}</p>
              <h3><Name i={i} text={best.archetype.name} /></h3></div>
            <div className="affinity"><strong>{i.affinity(best.affinity)}</strong><span>{i.t('affinity')} · {resolution}</span></div>
          </div>
          <Explanation i={i} entry={best} />
          <button onClick={() => compare(mapping.id, best.archetype.id)}>{i.t('compare')}</button>
          <details>
            <summary>{i.t('allCandidates', { count: i.number(candidates.length) })}</summary>
            <ol className="candidate-list">{candidates.map(entry => <li key={entry.archetype.id}>
              <span aria-label={`${i.t('rank')} ${rankLabel(entry)}`}>{rankLabel(entry)}</span>
              <a href={browseHref(mapping.id, entry.archetype.id)} onClick={event => {
                if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                  event.preventDefault()
                  compare(mapping.id, entry.archetype.id)
                }
              }}><Name i={i} text={entry.archetype.name} /></a>
              <span>{i.affinity(entry.affinity)}</span>
            </li>)}</ol>
          </details>
        </article>
      })}
    </>}
  </section>
}

export type BrowseDraft = { search: string; group: string; scroll: number }
const blank: BrowseDraft = { search: '', group: '', scroll: 0 }
const baseClass = (entry: Archetype, lang: 'en' | 'uk') => entry.name[lang].split(' → ', 1)[0]

export function Browse({ i, mappings, mappingId, archetypeId, draft, update, profile, comparing,
  compare, alone, request, importButton }: {
  i: I18n; mappings: Mapping[]; mappingId: string; archetypeId?: string
  draft?: BrowseDraft; update: (draft: BrowseDraft) => void; profile?: Profile; comparing: boolean
  compare: (mapping: string, archetype: string) => void; alone: () => void
  request: (method: 'quiz' | 'manual') => void; importButton: () => void
}) {
  const list = useRef<HTMLUListElement>(null)
  const current = draft ?? blank
  const mapping = mappings.find(candidate => candidate.id === mappingId)
  const entry = archetypeId ? mapping?.archetypes.find(candidate => candidate.id === archetypeId) :
    mapping?.archetypes.find(candidate => candidate.id === 'ranger-horizon-walker') ?? mapping?.archetypes[0]
  const groups = mapping?.id === defaultMappingId ? [...new Set(mapping.archetypes.map(candidate => baseClass(candidate, 'en')))] : []
  const search = current.search.trim().normalize('NFC').toLocaleLowerCase()
  const filtered = mapping?.archetypes.filter(candidate => {
    const inGroup = !current.group || baseClass(candidate, 'en') === current.group
    return inGroup && Object.values(candidate.name).some(name => name.normalize('NFC').toLocaleLowerCase().includes(search))
  })
  const player = comparing ? profile : undefined
  const result = player && mapping && entry ? match(player, mapping.model, entry) : undefined
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = current.scroll
  }, [mappingId, current.search, current.group, current.scroll])

  return <>
    <div className="section-header"><h1>{i.t('catalogue')}</h1><button onClick={importButton}>{i.t('import')}</button></div>
    <div className="browse-grid">
      <aside className="panel index">
        <label htmlFor="catalogue-select">{i.t('collection')}</label>
        <select id="catalogue-select" value={mappingId} onChange={event => { alone(); location.hash = browseHref(event.target.value) }}>
          {!mapping && <option value={mappingId}>{mappingId}</option>}
          {mappings.map(candidate => {
            const name = localized(candidate.name, i.language)
            return <option key={candidate.id} value={candidate.id}>{name.value}{name.locale !== i.language ? ` (${i.t('fallback', { locale: name.locale })})` : ''}</option>
          })}
        </select>
        <label htmlFor="catalogue-search">{i.t('search')}</label>
        <input id="catalogue-search" type="search" autoComplete="off" value={current.search}
          onChange={event => update({ ...current, search: event.target.value, scroll: 0 })} />
        {!!groups.length && <><label htmlFor="base-class">{i.t('baseClass')}</label>
          <select id="base-class" value={current.group} onChange={event => update({ ...current, group: event.target.value, scroll: 0 })}>
            <option value="">{i.t('allClasses')}</option>
            {groups.map(group => <option key={group} value={group}>
              {baseClass(mapping!.archetypes.find(candidate => baseClass(candidate, 'en') === group)!, i.language)}
            </option>)}
          </select></>}
        {filtered && <>
          <p className="muted">{i.count(filtered.length)}</p>
          {!filtered.length && <p>{i.t('noSearch')}</p>}
          <ul className="archetype-list" ref={list} onScroll={event => {
            if (event.currentTarget.scrollTop !== current.scroll) update({ ...current, scroll: event.currentTarget.scrollTop })
          }}>
            {filtered.map(candidate => <li key={candidate.id}>
              <a href={browseHref(mappingId, candidate.id)} aria-current={entry?.id === candidate.id ? 'page' : undefined}
                onClick={event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) alone() }}>
                <Name i={i} text={candidate.name} />
              </a>
            </li>)}
          </ul>
        </>}
      </aside>
      <article className="panel sheet">
        {!mapping ? <><p>{i.t('missingMapping', { id: mappingId })}</p><button className="primary" onClick={importButton}>{i.t('import')}</button></> :
          entry ? <>
            <header className="sheet-heading">
              <p className="eyebrow"><Name i={i} text={mapping.name} /></p>
              <h2><Name i={i} text={entry.name} /></h2>
              <p><Name i={i} text={entry.description} /></p>
              <div className="actions">
                {player ? <button onClick={alone}>{i.t('alone')}</button> :
                  <button className="primary" aria-expanded={!profile && comparing}
                    onClick={() => compare(mapping.id, entry.id)}>{i.t('compare')}</button>}
              </div>
              {!profile && comparing && <div>
                <p>{i.t('chooseMethod')}</p>
                <div className="actions"><button onClick={() => request('quiz')}>{i.t('quiz')}</button>
                  <button onClick={() => request('manual')}>{i.t('enter')}</button></div>
              </div>}
            </header>
            <Chart key={entry.id} i={i} traits={traitSummary(mapping.model, entry.traits)} player={player && profileSummary(player)} />
            {result && <section className="comparison">
              <div className="affinity"><strong>{i.affinity(result.affinity)}</strong>
                <span>{i.t('affinity')} · {i.t(result.resolution === facetModel ? 'manual24' : 'manual6')}</span></div>
              <Explanation i={i} entry={result} />
              {result.resolution === facetModel && <p className="muted">{i.t('summaryChart')}</p>}
              <p className="muted">{i.t('interpretation')}</p>
            </section>}
            <TraitTable i={i} model={mapping.model} traits={entry.traits} profile={player} />
          </> : <p>{i.t('missingClass', { id: archetypeId ?? '' })}</p>}
      </article>
    </div>
  </>
}
