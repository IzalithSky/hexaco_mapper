import { useMemo } from 'react'
import type { Mapping } from '../core/mapping'
import { summaryMatches } from '../core/scoring'
import type { Profile } from '../core/traits'
import type { I18n } from '../i18n'
import { LocalizedName } from './Catalogue'

export function MatchHighlights({ i, profile, mappings, browseHref }: {
  i: I18n; profile: Profile; mappings: Mapping[]
  browseHref: (mappingId: string, archetypeId: string) => string
}) {
  const highlights = useMemo(() => summaryMatches(profile, mappings), [profile, mappings])
  return <section className="panel summary-highlights summary-match-grid" aria-label={i.t('summaryHighlights')}>
    {(['closest', 'least'] as const).map(kind => <section key={kind}>
      <h2>{i.t(kind === 'closest' ? 'closestMatches' : 'leastMatches')}</h2>
      <ol className="summary-match-list">{highlights[kind].map(entry => <li key={`${entry.mapping.id}/${entry.archetype.id}`}>
        <a href={browseHref(entry.mapping.id, entry.archetype.id)}>
          <span><LocalizedName i={i} text={entry.archetype.name} />
            <small className="summary-category"><LocalizedName i={i} text={entry.mapping.name} /></small>
          </span>
          <span className="match-score">{i.affinity(entry.affinity)}</span>
        </a>
      </li>)}</ol>
    </section>)}
  </section>
}
