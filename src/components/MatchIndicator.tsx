import { affinityLevel, matchStatus, qualityLevel } from '../core/match-indicators'
import type { I18n, Message } from '../i18n'

function Indicator({ i, label, level }: { i: I18n; label: Message; level: 'low' | 'high' }) {
  return <small className="score-indicator" data-level={level}>{i.t(label)}</small>
}

export function QualityIndicator({ i, quality }: { i: I18n; quality: number }) {
  const level = qualityLevel(quality)
  return level && <Indicator i={i} label={level === 'high' ? 'highSpecificity' : 'lowQuality'} level={level} />
}

export function AffinityIndicator({ i, affinity }: { i: I18n; affinity: number }) {
  const level = affinityLevel(affinity)
  return level && <Indicator i={i} label={level === 'high' ? 'highAffinity' : 'weakFit'} level={level} />
}

export function MatchIndicator({ i, affinity, quality, direction = 'closest' }: {
  i: I18n; affinity: number; quality: number; direction?: 'closest' | 'least'
}) {
  const label = matchStatus(affinity, quality, direction)
  return label && <Indicator i={i} label={label}
    level={label === 'strongMatch' || label === 'strongMismatch' ? 'high' : 'low'} />
}
