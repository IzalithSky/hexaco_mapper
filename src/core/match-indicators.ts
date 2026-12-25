export const lowQualityThreshold = 40
export const highQualityThreshold = 70
export const lowAffinityThreshold = 100 * Math.exp(-0.5)
export const highAffinityThreshold = 100 * Math.exp(-0.125)

export function qualityLevel(quality: number) {
  if (quality < lowQualityThreshold) return 'low'
  if (quality >= highQualityThreshold) return 'high'
}

export function affinityLevel(affinity: number) {
  if (affinity < lowAffinityThreshold) return 'low'
  if (affinity >= highAffinityThreshold) return 'high'
}

export function matchStatus(affinity: number, quality: number, direction: 'closest' | 'least') {
  const specificity = qualityLevel(quality)
  if (specificity === 'low') return 'lowQuality'
  const strength = affinityLevel(direction === 'least' ? 100 - affinity : affinity)
  if (strength === 'low') return direction === 'least' ? 'weakMismatch' : 'weakFit'
  if (strength === 'high' && specificity === 'high') {
    return direction === 'least' ? 'strongMismatch' : 'strongMatch'
  }
}
