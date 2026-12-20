import { useId, useState } from 'react'
import { axes, byDomain, domainModel, domains, facetModel, profileSummary, traitSummary, type Axis, type Model, type Profile, type Scores, type Traits } from '../core/traits'
import type { I18n } from '../i18n'

const clamp = (score: number) => Math.min(100, Math.max(0, score))
const centre = 180
const rings = [20, 40, 60, 80, 100]

function Chart({ i, model, traits, player, draft }: {
  i: I18n; model: Model; traits?: Traits; player?: Scores; draft: boolean
}) {
  const title = useId()
  const [selected, setSelected] = useState<Axis>()
  const [hovered, setHovered] = useState<Axis>()
  const active = hovered ?? selected
  const detailed = model === facetModel
  const chartAxes = axes(model)
  const facetLabel = (domain: string, offset: number) => `${domain}${offset + 1}`
  const labels = detailed ? domains.flatMap(domain => byDomain[domain].map((_, offset) => facetLabel(domain, offset))) : domains

  function point(index: number, score: number) {
    const radians = index * 2 * Math.PI / chartAxes.length
    const radius = score * 1.36
    return [centre + radius * Math.sin(radians), centre - radius * Math.cos(radians)]
  }
  const polygon = (score: (axis: Axis) => number) =>
    chartAxes.map((axis, index) => point(index, score(axis)).join(',')).join(' ')
  const path = (score: (axis: Axis) => number) => `M ${polygon(score)} Z`
  const band = traits && [path(axis => clamp(traits[axis][0] + traits[axis][1])),
    path(axis => clamp(traits[axis][0] - traits[axis][1]))].join(' ')
  const axisInfo = (axis: Axis) => [
    i.trait(axis),
    ...(traits ? [`${i.t('centre')} ${i.number(traits[axis][0])}`, `${i.t('spread')} ±${i.number(traits[axis][1])}`] : []),
    ...(player ? [`${i.t(draft ? 'preview' : 'player')} ${i.number(player[axis])}`] : []),
  ].join(' · ')
  const axisButton = (axis: Axis, label: string) =>
    <button type="button" key={axis} aria-label={axisInfo(axis)} aria-pressed={selected === axis}
      onPointerEnter={() => setHovered(axis)} onPointerLeave={() => setHovered(undefined)}
      onFocus={() => setHovered(axis)} onBlur={() => setHovered(undefined)} onClick={() => setSelected(axis)}>
      <b>{label}</b> {i.trait(axis)}
    </button>

  return <figure className={detailed ? 'chart chart--facets' : 'chart'}>
    <svg viewBox="0 0 360 360" role="img" aria-labelledby={title}>
      <title id={title}>{i.t('radar')} · {i.t(detailed ? 'manual24' : 'manual6')}</title>
      {rings.map(ring => <polygon key={ring} className="ring" points={polygon(() => ring)} />)}
      {chartAxes.map((axis, index) => {
        const [x, y] = point(index, 100)
        const boundary = detailed && index % 4 === 0
        return <line key={axis} className={`axis${boundary ? ' axis--group' : ''}${active === axis ? ' active' : ''}`}
          x1={centre} y1={centre} x2={x} y2={y} />
      })}
      {band && <path className="band" fillRule="evenodd" d={band} />}
      {traits && <polygon className="archetype-line" points={polygon(axis => traits[axis][0])} />}
      {player && <>
        <polygon className="player-line" points={polygon(axis => player[axis])} />
        {chartAxes.map((axis, index) => {
          const [cx, cy] = point(index, player[axis])
          return <circle className="player-dot" key={axis} cx={cx} cy={cy} r={detailed ? 2.7 : 3.5} />
        })}
      </>}
      <g className="ring-labels">
        <text x={centre + 5} y={centre + 10}>0</text>
        {rings.map(ring => <text key={ring} x={centre + 8} y={point(0, ring)[1] + 9}>{ring}</text>)}
      </g>
      {chartAxes.map((axis, index) => {
        const [x, y] = point(index, 114)
        return <g key={axis} className={active === axis ? 'spoke active' : 'spoke'}
          onPointerEnter={() => setHovered(axis)} onPointerLeave={() => setHovered(undefined)}
          onClick={() => setSelected(axis)}>
          <circle cx={x} cy={y} r="16" fill="transparent" />
          <text x={x} y={y}>{labels[index]}</text>
        </g>
      })}
    </svg>
    <figcaption>
      <div className="legend">
        {traits && <><span><i className="sample centre" />{i.t('gold')}</span><span><i className="sample tolerance" />{i.t('band')}</span></>}
        {player && <span><i className="sample player" />{i.t(draft ? 'preview' : 'player')}</span>}
      </div>
      <div className="axis-readout" aria-live="polite">{active ? axisInfo(active) : ' '}</div>
      {detailed ? <details className="facet-key">
        <summary>{i.t('axisKey')}</summary>
        <div className="facet-key-grid">
          {domains.map(domain => <div key={domain} className="facet-key-group">
            <strong>{domain} · {i.trait(domain)}</strong>
            <div className="axis-key" aria-label={i.trait(domain)}>
              {byDomain[domain].map((facet, offset) => axisButton(facet, facetLabel(domain, offset)))}
            </div>
          </div>)}
        </div>
      </details> : <div className="axis-key" aria-label={i.t('axisKey')}>
        {domains.map(domain => axisButton(domain, domain))}
      </div>}
    </figcaption>
  </figure>
}

export function ProfileChart({ i, archetype, profile, draft = false }: {
  i: I18n; archetype?: { model: Model; traits: Traits }; profile?: Profile; draft?: boolean
}) {
  const profileModel = profile && (profile.source === 'manual6' ? domainModel : facetModel)
  const initialModel = (draft ? profileModel ?? archetype?.model : archetype?.model ?? profileModel) ?? domainModel
  const mixed = profileModel && archetype && profileModel !== archetype.model
  const [choice, setChoice] = useState<Model>()
  const model = mixed ? choice ?? initialModel : initialModel
  const traits = archetype && (model === domainModel ? traitSummary(archetype.model, archetype.traits) :
    archetype.model === facetModel ? archetype.traits : undefined)
  const player = profile && (model === domainModel ? profileSummary(profile) :
    profileModel === facetModel ? profile.values : undefined)
  return <>
    {mixed && <div className="chart-resolution">
      <div className="segments" role="group" aria-label={i.t('chartResolution')}>
        <button type="button" aria-pressed={model === facetModel} onClick={() => setChoice(facetModel)}>{i.t('manual24')}</button>
        <button type="button" aria-pressed={model === domainModel} onClick={() => setChoice(domainModel)}>{i.t('manual6')}</button>
      </div>
      {model === facetModel && <p className="muted">{i.t(traits ? 'chartPlayerDomains' : 'chartArchetypeDomains')}</p>}
    </div>}
    <Chart key={model} i={i} model={model} traits={traits} player={player} draft={draft} />
  </>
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
