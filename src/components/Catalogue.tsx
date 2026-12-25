import { useLayoutEffect, useMemo, useRef } from 'react'
import { localized, type Localized, type Mapping } from '../core/mapping'
import { rank } from '../core/scoring'
import { domainModel, expandDomains, type Profile } from '../core/traits'
import { personalityTypesMappingId } from '../data/bundled'
import type { I18n } from '../i18n'
import { ScoreChart } from './Chart'
import { AffinityIndicator, MatchIndicator, QualityIndicator } from './MatchIndicator'

export function LocalizedName({ i, text }: { i: I18n; text: Localized }) {
  const { value, locale } = localized(text, i.language)
  return <><span lang={locale}>{value}</span>{locale !== i.language && <small className="muted"> ({locale})</small>}</>
}

type MappingOption = { mapping: Mapping; quality: number }

export function MappingLabel({ i, mapping, quality }: MappingOption & { i: I18n }) {
  return <span className="mapping-label">
    <span><LocalizedName i={i} text={mapping.name} /></span>
    <span className="score-with-indicator">
      <small className="quality-score mapping-quality">{i.t('averageQualityScore', { score: i.affinity(quality) })}</small>
      <QualityIndicator i={i} quality={quality} />
    </span>
  </span>
}

export const matchesHref = (mapping?: string, archetype?: string) =>
  `#/matches${mapping ? `/${encodeURIComponent(mapping)}` : ''}${archetype ? `/${encodeURIComponent(archetype)}` : ''}`

export function selectedCandidate(candidates: ReturnType<typeof rank>, mappingId: string, archetypeId?: string) {
  return candidates.find(candidate => candidate.archetype.id === archetypeId) ??
    (mappingId === personalityTypesMappingId && archetypeId ? candidates.find(({ archetype }) =>
      archetype.id === `${archetypeId}-a` || archetype.id === `${archetypeId}-t`) : undefined) ??
    candidates[0]
}

export function Catalogue({ i, options, mapping, archetypeId, profile, neutral, browseHref = matchesHref }: {
  i: I18n; options: MappingOption[]; mapping: Mapping; archetypeId?: string
  profile: Profile; neutral: boolean
  browseHref?: (mappingId?: string, archetypeId?: string) => string
}) {
  const list = useRef<HTMLOListElement>(null)
  const candidates = useMemo(() => rank(profile, mapping), [profile, mapping])
  const isPersonalityTypesMap = mapping.id === personalityTypesMappingId
  const selected = selectedCandidate(candidates, mapping.id, archetypeId)
  const { archetype } = selected
  const coarse = mapping.model === domainModel
  const traits = coarse ? expandDomains(archetype.traits) : archetype.traits
  const englishMapping = mapping.name.en?.trim()
    .replace(/\s+(?:v\d+\s+)?\(\d+\s+(?:archetypes?|characters?|entries|guns?|leaders?|thinkers?)\)$/i, '')
  const englishArchetype = archetype.name.en?.trim().replace(/\s*→\s*/g, ' ')
  const googleSearch = englishMapping && englishArchetype && new URLSearchParams({
    q: `${englishMapping} ${englishArchetype}`,
    hl: 'en',
    lr: 'lang_en',
  })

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
    <details className="panel map-picker">
      <summary id="map-picker-label">{i.t('chooseMapping')} · <LocalizedName i={i} text={mapping.name} /></summary>
      <nav className="mapping-grid" aria-label={i.t('chooseMapping')}>
        {options.map(({ mapping: candidate, quality }) => <a key={candidate.id} id={`mapping-${candidate.id}`}
          aria-current={candidate.id === mapping.id ? 'true' : undefined} href={browseHref(candidate.id)}>
          <MappingLabel i={i} mapping={candidate} quality={quality} />
        </a>)}
      </nav>
    </details>
    {isPersonalityTypesMap && <p className="muted">{i.t('personalityTypesNote')} <a href="#/sources">{i.t('sources')}</a></p>}
    <section className="browse-grid" aria-labelledby="map-picker-label">
      <div className="panel index" key={mapping.id}>
        <div className="index-heading"><span>{i.t('archetypes')}</span><span>{i.t('totalScore')}</span></div>
        <ol className="archetype-list" ref={list}>
          {candidates.map(entry => <li key={entry.archetype.id}>
            <a href={browseHref(mapping.id, entry.archetype.id)} aria-current={entry === selected ? 'true' : undefined}>
              <span className="score-with-indicator">
                <span><LocalizedName i={i} text={entry.archetype.name} /></span>
                {neutral ? <QualityIndicator i={i} quality={entry.quality} /> :
                  <MatchIndicator i={i} affinity={entry.affinity} quality={entry.quality} />}
              </span>
              <span className="match-score">{i.affinity(entry.totalScore)}</span>
            </a>
          </li>)}
        </ol>
      </div>
      <article className="panel sheet">
        <header className="sheet-heading">
          <h2><LocalizedName i={i} text={archetype.name} /></h2>
          <p><LocalizedName i={i} text={archetype.description} /></p>
          <p className="archetype-scores">
            <span className="score-with-indicator">
              <span className="match-score">{i.t('affinityScore', { score: i.affinity(selected.affinity) })}</span>
              {!neutral && <AffinityIndicator i={i} affinity={selected.affinity} />}
            </span>
            <span className="score-with-indicator">
              <span className="quality-score">{i.t('qualityScore', { score: i.affinity(selected.quality) })}</span>
              <QualityIndicator i={i} quality={selected.quality} />
            </span>
          </p>
          {googleSearch && <a className="button" href={`https://www.google.com/search?${googleSearch}`}
            target="_blank" rel="noopener noreferrer" aria-label={i.t('searchGoogleNewTab')}>
            {i.t('searchGoogle')} <span aria-hidden="true">↗</span>
          </a>}
          {coarse && <p className="muted">{i.t('legacyMapping')}</p>}
        </header>
        <ScoreChart i={i} scores={profile.values} traits={traits} />
      </article>
    </section>
  </>
}
