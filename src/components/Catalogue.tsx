import { useLayoutEffect, useMemo, useRef, type KeyboardEvent } from 'react'
import { localized, type Localized, type Mapping } from '../core/mapping'
import { rank } from '../core/scoring'
import { domainModel, expandDomains, type Profile } from '../core/traits'
import { bundledCatalogues } from '../data/bundled'
import type { I18n } from '../i18n'
import { ScoreChart } from './Chart'

function Name({ i, text }: { i: I18n; text: Localized }) {
  const { value, locale } = localized(text, i.language)
  return <><span lang={locale}>{value}</span>{locale !== i.language && <small className="muted"> ({locale})</small>}</>
}

export const matchesHref = (mapping?: string, archetype?: string) =>
  `#/matches${mapping ? `/${encodeURIComponent(mapping)}` : ''}${archetype ? `/${encodeURIComponent(archetype)}` : ''}`

export function MappingTabName({ i, mapping }: { i: I18n; mapping: Mapping }) {
  const bundled = bundledCatalogues.find(entry => entry.mapping.id === mapping.id)
  if (!bundled) return <Name i={i} text={mapping.name} />
  return <>{bundled.label}{bundled.unbalanced && ` · ${i.t('unbalanced')}`}</>
}

export function Catalogue({ i, mappings, mapping, archetypeId, profile, neutral }: {
  i: I18n; mappings: Mapping[]; mapping: Mapping; archetypeId?: string
  profile: Profile; neutral: boolean
}) {
  const list = useRef<HTMLOListElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const candidates = useMemo(() => rank(profile, mapping), [profile, mapping])
  const selected = candidates.find(candidate => candidate.archetype.id === archetypeId) ?? candidates[0]
  const { archetype } = selected
  const coarse = mapping.model === domainModel
  const traits = coarse ? expandDomains(archetype.traits) : archetype.traits

  useLayoutEffect(() => {
    const strip = tabs.current
    const tab = strip?.querySelector('[aria-selected="true"]')
    if (strip && tab) {
      const viewport = strip.getBoundingClientRect()
      const bounds = tab.getBoundingClientRect()
      if (bounds.left < viewport.left) strip.scrollLeft += bounds.left - viewport.left
      if (bounds.right > viewport.right) strip.scrollLeft += bounds.right - viewport.right
    }
  }, [mapping.id, i.language])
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

  function selectTab(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    let next: number
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % mappings.length; break
      case 'ArrowLeft': next = (index + mappings.length - 1) % mappings.length; break
      case 'Home': next = 0; break
      case 'End': next = mappings.length - 1; break
      default: return
    }
    event.preventDefault()
    const tab = tabs.current?.querySelectorAll('a')[next]
    tab?.focus()
    tab?.click()
  }

  return <>
    {neutral && <p className="muted">{i.t('neutralScores')}</p>}
    <div className="model-tabs" role="tablist" aria-label={i.t('collection')} ref={tabs}>
      {mappings.map((candidate, index) => <a key={candidate.id} id={`tab-${candidate.id}`} role="tab"
        aria-selected={candidate.id === mapping.id} aria-controls={candidate.id === mapping.id ? 'model-panel' : undefined}
        tabIndex={candidate.id === mapping.id ? 0 : -1} href={matchesHref(candidate.id)}
        onKeyDown={event => {
          if (event.key === ' ') {
            event.preventDefault()
            event.currentTarget.click()
          } else selectTab(event, index)
        }}>
        <MappingTabName i={i} mapping={candidate} />
      </a>)}
    </div>
    <div className="browse-grid" id="model-panel" role="tabpanel" aria-labelledby={`tab-${mapping.id}`}>
      <div className="panel index" key={mapping.id}>
        <div className="index-heading"><span>{i.t('archetypes')}</span><span>{i.t('affinity')}</span></div>
        <ol className="archetype-list" ref={list}>
          {candidates.map(entry => <li key={entry.archetype.id}>
            <a href={matchesHref(mapping.id, entry.archetype.id)} aria-current={entry === selected ? 'true' : undefined}>
              <Name i={i} text={entry.archetype.name} />
              <span className="match-score">{i.affinity(entry.affinity)}</span>
            </a>
          </li>)}
        </ol>
      </div>
      <article className="panel sheet">
        <header className="sheet-heading">
          <h2><Name i={i} text={archetype.name} /></h2>
          <p><Name i={i} text={archetype.description} /></p>
          {coarse && <p className="muted">{i.t('legacyMapping')}</p>}
        </header>
        <ScoreChart i={i} scores={profile.values} traits={traits} />
      </article>
    </div>
  </>
}
