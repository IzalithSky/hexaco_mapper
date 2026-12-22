import { decodeBase64Url, encodeBase64Url, parseScoreString, scoresFromList, scoresToList } from './score-string'
import { facetModel, facets, type Scores } from './traits'

export type SharedProfile = { scores?: Scores }

const maxTenths = 1000
const firstQuizCode = maxTenths + 1
// Preserve the quiz's historical floating-point results in the short format.
const quizValues = Array.from({ length: 41 }, (_, index) => 25 * ((index + 10) / 10 - 1))

export function profileQuery(scores: Scores) {
  const values = scoresToList(facetModel, scores)
  const codes = values.map(value => {
    const tenths = Math.round(value * 10)
    if (value === tenths / 10) return tenths
    const quizIndex = quizValues.indexOf(value)
    return quizIndex < 0 ? undefined : firstQuizCode + quizIndex
  })
  const compact = codes.every(code => code !== undefined)
  const stride = compact ? 2 : 8
  const bytes = new Uint8Array(values.length * stride)
  const view = new DataView(bytes.buffer)
  values.forEach((value, index) => {
    if (compact) view.setUint16(index * stride, codes[index]!)
    else view.setFloat64(index * stride, value)
  })
  // The marker distinguishes fixed tenths from full precision for imported scores.
  return `p=${compact ? 'a' : 'b'}${encodeBase64Url(String.fromCharCode(...bytes))}`
}

export function readSharedProfile(query: string): SharedProfile | undefined {
  const params = new URLSearchParams(query)
  const token = params.get('p')
  // Older summary links carry a score string and may carry a viewer-independent map list.
  if (token === null) return params.has('profile') ? { scores: parseScoreString(params.get('profile')!) } : undefined

  const marker = token[0]
  if (marker !== 'a' && marker !== 'b') return {}
  const stride = marker === 'a' ? 2 : 8
  const size = facets.length * stride
  if (token.length !== 1 + Math.ceil(size * 4 / 3)) return {}
  const decoded = decodeBase64Url(token.slice(1))
  if (decoded?.length !== size) return {}
  const bytes = Uint8Array.from(decoded, char => char.charCodeAt(0))
  const view = new DataView(bytes.buffer)
  const values = facets.map((_, index) => {
    const offset = index * stride
    if (marker === 'b') return view.getFloat64(offset)
    const code = view.getUint16(offset)
    return code <= maxTenths ? code / 10 : quizValues[code - firstQuizCode]
  })
  return { scores: scoresFromList(facetModel, values) }
}

export function profileShareLink(scores: Scores, href: string) {
  const url = new URL(href)
  url.search = ''
  url.hash = `/matches?${profileQuery(scores)}`
  return url.href
}

export function readProfileLink(link: string, base: string) {
  try {
    const url = new URL(link.trim(), base)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return
    const [path, query] = url.hash.replace(/^#\/?/, '').split('?')
    const [page, section] = path.split('/')
    const sharedPage = page === 'collections' && section === 'scores' ? 'scores' : page
    if (query && ['matches', 'browse', 'results', 'scores'].includes(sharedPage)) {
      return readSharedProfile(query)?.scores
    }
  } catch { return undefined }
}
