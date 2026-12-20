import { useLayoutEffect, useMemo, useRef } from 'react'
import { localized, type Localized, type Mapping } from '../core/mapping'
import { rank } from '../core/scoring'
import { domainModel, expandDomains, type Profile } from '../core/traits'
import type { I18n } from '../i18n'
import { ScoreChart } from './Chart'

export function LocalizedName({ i, text }: { i: I18n; text: Localized }) {
  const { value, locale } = localized(text, i.language)
  return <><span lang={locale}>{value}</span>{locale !== i.language && <small className="muted"> ({locale})</small>}</>
}

export const matchesHref = (mapping?: string, archetype?: string) =>
  `#/matches${mapping ? `/${encodeURIComponent(mapping)}` : ''}${archetype ? `/${encodeURIComponent(archetype)}` : ''}`

export function Catalogue({ i, mappings, mapping, archetypeId, profile, neutral }: {
  i: I18n; mappings: Mapping[]; mapping: Mapping; archetypeId?: string
  profile: Profile; neutral: boolean
}) {
  const list = useRef<HTMLOListElement>(null)
  const candidates = useMemo(() => rank(profile, mapping), [profile, mapping])
  const selected = candidates.find(candidate => candidate.archetype.id === archetypeId) ?? candidates[0]
  const { archetype } = selected
  const coarse = mapping.model === domainModel
  const traits = coarse ? expandDomains(archetype.traits) : archetype.traits

  useLayoutEffect(() => {
    const index = list.current
    const row = index?.querySelector('[aria-current]')
    if (index && row) {
      const viewport = index.getBoundingClientRect()
      const bounds = row.getBoundingClientRect()
      if (bounds.top < viewport.top) index.scrollTop += bounds.top - viewport.top
      if (bounds.bottom > viewport.bottom) index.scrollTop += bounds.bottom - viewport.bottom
    }
  }, [mapping.id, archetype.id, candidates])

  return <>
    {neutral && <p className="muted">{i.t('neutralScores')}</p>}
    <nav className="mapping-grid" aria-label={i.t('collection')}>
      {mappings.map(candidate => <a key={candidate.id} id={`mapping-${candidate.id}`}
        aria-current={candidate.id === mapping.id ? 'true' : undefined} href={matchesHref(candidate.id)}>
        <span><LocalizedName i={i} text={candidate.name} /></span>
      </a>)}
    </nav>
    <section className="browse-grid" aria-labelledby={`mapping-${mapping.id}`}>
      <div className="panel index" key={mapping.id}>
        <div className="index-heading"><span>{i.t('archetypes')}</span><span>{i.t('affinity')}</span></div>
        <ol className="archetype-list" ref={list}>
          {candidates.map(entry => <li key={entry.archetype.id}>
            <a href={matchesHref(mapping.id, entry.archetype.id)} aria-current={entry === selected ? 'true' : undefined}>
              <LocalizedName i={i} text={entry.archetype.name} />
              <span className="match-score">{i.affinity(entry.affinity)}</span>
            </a>
          </li>)}
        </ol>
      </div>
      <article className="panel sheet">
        <header className="sheet-heading">
          <h2><LocalizedName i={i} text={archetype.name} /></h2>
          <p><LocalizedName i={i} text={archetype.description} /></p>
          {coarse && <p className="muted">{i.t('legacyMapping')}</p>}
        </header>
        <ScoreChart i={i} scores={profile.values} traits={traits} />
      </article>
    </section>
  </>
}
