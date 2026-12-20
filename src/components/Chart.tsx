import { useId, useState } from 'react'
import { byDomain, domains, facetModel, profileSummary, traitSummary, type Domain, type Model, type Profile, type Scores, type Traits } from '../core/traits'
import type { I18n } from '../i18n'

const clamp = (score: number) => Math.min(100, Math.max(0, score))
function point(index: number, score: number) {
  const radians = index * Math.PI / 3
  const radius = score * 1.28
  return [166 + radius * Math.sin(radians), 151 - radius * Math.cos(radians)]
}
const polygon = (score: (domain: Domain) => number) =>
  domains.map((domain, index) => point(index, score(domain)).join(',')).join(' ')
const path = (score: (domain: Domain) => number) => `M ${polygon(score)} Z`

export function Chart({ i, traits, player, draft = false }: {
  i: I18n; traits?: Traits; player?: Scores; draft?: boolean
}) {
  const title = useId()
  const [selected, setSelected] = useState<Domain>()
  const [hovered, setHovered] = useState<Domain>()
  const active = hovered ?? selected
  const band = traits && [path(d => clamp(traits[d][0] + traits[d][1])), path(d => clamp(traits[d][0] - traits[d][1]))].join(' ')
  const axisInfo = (domain: Domain) => [
    i.trait(domain),
    ...(traits ? [`${i.t('centre')} ${i.number(traits[domain][0])}`, `${i.t('spread')} ±${i.number(traits[domain][1])}`] : []),
    ...(player ? [`${i.t(draft ? 'preview' : 'player')} ${i.number(player[domain])}`] : []),
  ].join(' · ')
  return <figure className="chart">
    <svg viewBox="0 0 332 306" role="img" aria-labelledby={title}>
      <title id={title}>{i.t('radar')}</title>
      {[20, 40, 60, 80, 100].map(ring =>
        <polygon key={ring} className="ring" points={polygon(() => ring)} />)}
      {domains.map((domain, index) => {
        const [x, y] = point(index, 100)
        return <line key={domain} className={active === domain ? 'axis active' : 'axis'} x1="166" y1="151" x2={x} y2={y} />
      })}
      {band && <path className="band" fillRule="evenodd" d={band} />}
      {traits && <polygon className="archetype-line" points={polygon(d => traits[d][0])} />}
      {player && <>
        <polygon className="player-line" points={polygon(d => player[d])} />
        {domains.map((d, index) => {
          const [cx, cy] = point(index, player[d])
          return <circle className="player-dot" key={d} cx={cx} cy={cy} r="3.5" />
        })}
      </>}
      <g className="ring-labels">
        <text x="170" y="162">0</text>
        {[20, 40, 60, 80, 100].map(ring => <text key={ring} x="172" y={point(0, ring)[1] + 9}>{ring}</text>)}
      </g>
      {domains.map((domain, index) => {
        const [x, y] = point(index, 116)
        return <text key={domain} className="spoke" x={x} y={y} onPointerEnter={() => setHovered(domain)}
          onPointerLeave={() => setHovered(undefined)} onClick={() => setSelected(domain)}>{domain}</text>
      })}
    </svg>
    <figcaption>
      <div className="legend">
        {traits && <><span><i className="sample centre" />{i.t('gold')}</span><span><i className="sample tolerance" />{i.t('band')}</span></>}
        {player && <span><i className="sample player" />{i.t(draft ? 'preview' : 'player')}</span>}
      </div>
      <div className="axis-key" aria-label={i.t('axisKey')}>
        {domains.map(domain => <button type="button" key={domain} aria-label={axisInfo(domain)} aria-pressed={selected === domain}
          onPointerEnter={() => setHovered(domain)} onPointerLeave={() => setHovered(undefined)}
          onFocus={() => setHovered(domain)} onBlur={() => setHovered(undefined)} onClick={() => setSelected(domain)}>
          <b>{domain}</b> {i.trait(domain)}
        </button>)}
      </div>
      <div className="axis-readout" aria-live="polite">{active ? axisInfo(active) : '\u00a0'}</div>
    </figcaption>
  </figure>
}

export function TraitTable({ i, model, traits, profile }: {
  i: I18n; model: Model; traits: Traits; profile?: Profile
}) {
  const detailed = model === facetModel
  const [view, setView] = useState<'details' | 'summary'>('details')
  const showFacets = detailed && view === 'details'
  const parameters = showFacets ? traits : traitSummary(model, traits)
  const values = profile && (showFacets ? profile.source !== 'manual6' ? profile.values : undefined : profileSummary(profile))
  return <section className="trait-section">
    <header className="section-header">
      <h2>{i.t('details')}</h2>
      {detailed && <div className="segments">
        <button aria-pressed={showFacets} onClick={() => setView('details')}>{i.t('manual24')}</button>
        <button aria-pressed={!showFacets} onClick={() => setView('summary')}>{i.t('summary')}</button>
      </div>}
    </header>
    <div className="table-scroll" tabIndex={0} aria-label={i.t('details')}>
      <table>
        <thead><tr><th scope="col">{i.t('trait')}</th><th scope="col">{i.t('centre')}</th><th scope="col">{i.t('spread')}</th>{values && <th scope="col">{i.t('player')}</th>}<th scope="col">{i.t('range')}</th></tr></thead>
        {domains.map(domain => <tbody key={domain}>
          {showFacets && <tr className="domain-heading"><th scope="rowgroup" colSpan={values ? 5 : 4}>{domain} · {i.trait(domain)}</th></tr>}
          {(showFacets ? byDomain[domain] : [domain]).map(axis => {
            const [centre, spread] = parameters[axis]
            const lower = clamp(centre - spread), upper = clamp(centre + spread)
            return <tr key={axis}>
              <th scope="row" title={i.definition(axis)}>{i.trait(axis)}</th>
              <td>{i.number(centre)}</td><td>±{i.number(spread)}</td>{values && <td>{i.number(values[axis])}</td>}
              <td><div className="range-track" aria-hidden="true">
                <span className="range-fill" style={{ left: `${lower}%`, width: `${upper - lower}%` }} />
                <span className="range-centre" style={{ left: `${centre}%` }} />
                {values && <span className="range-player" style={{ left: `${values[axis]}%` }} />}
              </div><span className="range-numeric">{i.number(lower)}–{i.number(upper)}</span></td>
            </tr>
          })}
        </tbody>)}
      </table>
    </div>
  </section>
}
