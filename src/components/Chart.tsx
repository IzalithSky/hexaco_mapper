import { useId } from 'react'
import { facets, type Scores, type Traits } from '../core/traits'
import type { I18n } from '../i18n'

const ticks = [0, 25, 50, 75, 100]
const rowHeight = 30
const plotHeight = facets.length * rowHeight
const clamp = (score: number) => Math.min(100, Math.max(0, score))

export function ScoreChart({ i, scores, traits, manualScores, targetLabel = i.t('gold') }: {
  i: I18n; scores: Scores; traits?: Traits; manualScores?: Scores; targetLabel?: string
}) {
  const titleId = useId()
  const descriptionId = useId()
  const samples = facets.map((facet, index) => {
    const pair = traits?.[facet]
    const y = rowHeight * (index + .5)
    const [centre, spread] = pair ?? [0, 0]
    const target = pair ? { y, centre, lower: clamp(centre - spread), upper: clamp(centre + spread) } : undefined
    return { facet, y, value: scores[facet], manualValue: manualScores?.[facet], target }
  })
  const targets = samples.flatMap(({ target }) => target ? [target] : [])
  const profileLine = samples.map(({ value, y }) => `${value},${y}`).join(' ')
  const manualLine = manualScores && samples.map(({ manualValue, y }) => `${manualValue},${y}`).join(' ')
  const centreLine = targets.map(({ centre, y }) => `${centre},${y}`).join(' ')
  const toleranceArea = [
    ...targets.map(({ lower, y }) => `${lower},${y}`),
    ...targets.slice().reverse().map(({ upper, y }) => `${upper},${y}`),
  ].join(' ')
  const difference = manualScores && new Intl.NumberFormat(i.language, { maximumFractionDigits: 2, signDisplay: 'exceptZero' })
  const labels = samples.map(({ facet, value, manualValue, target }) => {
    if (manualValue !== undefined && difference) {
      return `${i.trait(facet)}: ${i.t('quizNav')} ${i.number(value)} · ${i.t('manualSource')} ${i.number(manualValue)} · ${i.t('manualMinusQuiz')} ${difference.format(manualValue - value)}`
    }
    const score = `${i.trait(facet)}: ${i.t('player')} ${i.number(value)}`
    if (!target) return score
    const { centre, lower, upper } = target
    return `${score} · ${targetLabel} ${i.number(centre)} · ${i.t('band')} ${i.number(lower)}–${i.number(upper)}`
  })

  return <figure className="score-chart">
    {(traits || manualScores) && <figcaption className="chart-legend">
      <span><i className="chart-sample profile" />{i.t(manualScores ? 'quizNav' : 'player')}</span>
      {manualScores && <span><i className="chart-sample centre" />{i.t('manualSource')}</span>}
      {traits && <>
        <span><i className="chart-sample centre" />{targetLabel}</span>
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
        <title id={titleId}>{i.t(manualScores ? 'compareScores' : 'scoreChart')}</title>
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
          {manualLine && <polyline className="chart-manual-line" points={manualLine} />}
        </svg>
        {samples.map(({ facet, y, value, manualValue }, index) => <g key={facet}>
          <line className="chart-tick" x1="-4" x2="0" y1={y} y2={y} />
          <circle className="chart-profile-point" cx={`${value}%`} cy={y} r="3.5" />
          {manualValue !== undefined && <circle className="chart-manual-point" cx={`${manualValue}%`} cy={y} r="5.5" />}
          <rect className="chart-hit" x="0" y={y - rowHeight / 2} width="100%" height={rowHeight}>
            <title>{labels[index]}</title>
          </rect>
        </g>)}
      </svg>
    </div>
  </figure>
}
