import { useId } from 'react'
import { facets, type Scores, type Traits } from '../core/traits'
import type { I18n } from '../i18n'

const ticks = [0, 25, 50, 75, 100]
const rowHeight = 30
const plotHeight = facets.length * rowHeight
const clamp = (score: number) => Math.min(100, Math.max(0, score))

type ChartComparison = {
  scores: Scores; label: string; profileLabel: string; differenceLabel: string; title: string
}

export function ScoreChart({ i, scores, traits, comparison }: {
  i: I18n; scores: Scores; traits?: Traits; comparison?: ChartComparison
}) {
  const titleId = useId()
  const descriptionId = useId()
  const samples = facets.map((facet, index) => {
    const pair = traits?.[facet]
    const y = rowHeight * (index + .5)
    const [centre, spread] = pair ?? [0, 0]
    const target = pair ? { y, centre, lower: clamp(centre - spread), upper: clamp(centre + spread) } : undefined
    return { facet, y, value: scores[facet], comparisonValue: comparison?.scores[facet], target }
  })
  const targets = samples.flatMap(({ target }) => target ? [target] : [])
  const profileLine = samples.map(({ value, y }) => `${value},${y}`).join(' ')
  const comparisonLine = comparison && samples.map(({ comparisonValue, y }) => `${comparisonValue},${y}`).join(' ')
  const centreLine = targets.map(({ centre, y }) => `${centre},${y}`).join(' ')
  const toleranceArea = [
    ...targets.map(({ lower, y }) => `${lower},${y}`),
    ...targets.slice().reverse().map(({ upper, y }) => `${upper},${y}`),
  ].join(' ')
  const difference = comparison && new Intl.NumberFormat(i.language, { maximumFractionDigits: 2, signDisplay: 'exceptZero' })
  const profileLabel = comparison?.profileLabel ?? i.t('player')
  const labels = samples.map(({ facet, value, comparisonValue, target }) => {
    const score = `${i.trait(facet)}: ${profileLabel} ${i.number(value)}`
    if (comparison && comparisonValue !== undefined && difference) {
      return `${score} · ${comparison.label} ${i.number(comparisonValue)} · ${comparison.differenceLabel} ${difference.format(comparisonValue - value)}`
    }
    if (!target) return score
    const { centre, lower, upper } = target
    return `${score} · ${i.t('gold')} ${i.number(centre)} · ${i.t('band')} ${i.number(lower)}–${i.number(upper)}`
  })

  return <figure className="score-chart">
    {(traits || comparison) && <figcaption className="chart-legend">
      <span><i className="chart-sample profile" />{profileLabel}</span>
      {comparison && <span><i className="chart-sample centre" />{comparison.label}</span>}
      {traits && <>
        <span><i className="chart-sample centre" />{i.t('gold')}</span>
        <span><i className="chart-sample tolerance" />{i.t('band')}</span>
      </>}
    </figcaption>}
    <div className="chart-axes">
      <span className="chart-axis-title" aria-hidden="true">{i.t('facet')}</span>
      <div className="chart-scale" aria-hidden="true">
        <div className="chart-axis-title">{i.t('score')}</div>
        <div className="chart-ticks">
          {ticks.map(tick => <span key={tick} style={{ left: `${tick}%` }}>{i.number(tick)}</span>)}
        </div>
      </div>
      <div className="chart-facets" aria-hidden="true" style={{ gridAutoRows: `${rowHeight}px` }}>
        {facets.map(facet => <span key={facet}>{i.trait(facet)}</span>)}
      </div>
      <svg className="score-plot" width="100%" height={plotHeight} role="img"
        aria-labelledby={titleId} aria-describedby={descriptionId}>
        <title id={titleId}>{comparison?.title ?? i.t('scoreChart')}</title>
        <desc id={descriptionId}>{labels.join('. ')}</desc>
        {ticks.map(tick => <line key={tick} className={tick === 0 ? 'chart-axis' : 'chart-grid'}
          x1={`${tick}%`} x2={`${tick}%`} y1="0" y2={plotHeight} />)}
        <line className="chart-axis" x1="0" x2="100%" y1="0" y2="0" />
        <svg width="100%" height={plotHeight} viewBox={`0 0 100 ${plotHeight}`} preserveAspectRatio="none">
          {traits && <>
            <polygon className="chart-tolerance" points={toleranceArea} />
            <polyline className="chart-centre-line" points={centreLine} />
          </>}
          <polyline className="chart-profile-line" points={profileLine} />
          {comparisonLine && <polyline className="chart-comparison-line" points={comparisonLine} />}
        </svg>
        {samples.map(({ facet, y, value, comparisonValue }, index) => <g key={facet}>
          <line className="chart-tick" x1="-4" x2="0" y1={y} y2={y} />
          <circle className="chart-profile-point" cx={`${value}%`} cy={y} r="3.5" />
          {comparisonValue !== undefined && <circle className="chart-comparison-point" cx={`${comparisonValue}%`} cy={y} r="5.5" />}
          <rect className="chart-hit" x="0" y={y - rowHeight / 2} width="100%" height={rowHeight}>
            <title>{labels[index]}</title>
          </rect>
        </g>)}
      </svg>
    </div>
  </figure>
}
