import { useMemo } from 'react'
import type { Mapping } from '../core/mapping'
import { defaultHighlightLimit, summaryMatches } from '../core/scoring'
import type { Profile } from '../core/traits'
import type { I18n } from '../i18n'
import { LocalizedName } from './Catalogue'
import { MatchIndicator } from './MatchIndicator'

export function MatchHighlights({ i, profile, mappings, limit, setLimit, browseHref }: {
  i: I18n; profile: Profile; mappings: Mapping[]
  limit: number; setLimit: (limit: number) => void
  browseHref: (mappingId: string, archetypeId: string) => string
}) {
  const highlights = useMemo(() => summaryMatches(profile, mappings, limit), [profile, mappings, limit])
  const maxLimit = Math.max(defaultHighlightLimit, mappings.length, limit)
  return <section className="panel summary-highlights summary-match-grid" aria-label={i.t('summaryHighlights')}>
    <div className="section-header summary-method">
      <p className="muted">{i.t('highlightMethod')} <a href="#/sources/archetypes">{i.t('sources')}</a></p>
      <label className="highlight-count">{i.t('highlightCount')}
        <select value={limit} onChange={event => setLimit(Number(event.target.value))}>
          {Array.from({ length: maxLimit }, (_, index) => index + 1).map(count =>
            <option key={count} value={count}>{i.number(count)}</option>)}
        </select>
      </label>
    </div>
    {highlights.closest.length === 0 && <p className="summary-method">{i.t('noQualityHighlights')}</p>}
    {(['closest', 'least'] as const).map(kind => <section key={kind}>
      <h2>{i.t(kind === 'closest' ? 'closestMatches' : 'leastMatches', { count: i.number(limit) })}</h2>
      <ol className="summary-match-list">{highlights[kind].map(entry => <li key={`${entry.mapping.id}/${entry.archetype.id}`}>
        <a href={browseHref(entry.mapping.id, entry.archetype.id)}>
          <span><LocalizedName i={i} text={entry.archetype.name} />
            <small className="summary-category score-with-indicator">
              <span><LocalizedName i={i} text={entry.mapping.name} /></span>
              <MatchIndicator i={i} affinity={entry.affinity} quality={entry.quality} direction={kind} />
            </small>
          </span>
          <span className="match-score">{i.affinity(entry.score)}</span>
        </a>
      </li>)}</ol>
    </section>)}
  </section>
}
