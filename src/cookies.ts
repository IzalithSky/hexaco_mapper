export const cookieNames = {
  language: 'hexaco-language',
  theme: 'hexaco-theme',
  browse: 'hexaco-browse',
  collections: 'hexaco-collections',
} as const

export function readCookie(name: string): string | null {
  try {
    const prefix = `${name}=`
    const cookie = document.cookie.split(';').map(value => value.trimStart()).find(value => value.startsWith(prefix))
    return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null
  } catch {
    return null
  }
}

export function saveCookie(name: string, value: string | null) {
  try {
    if (readCookie(name) === value) return true
    const path = new URL('.', location.href).pathname.replaceAll(';', '%3B')
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    const age = value === null ? 0 : 60 * 60 * 24 * 365
    document.cookie = `${name}=${encodeURIComponent(value ?? '')}; Path=${path}; Max-Age=${age}; SameSite=Strict${secure}`
    return readCookie(name) === value
  } catch {
    return false
  }
}

export function readPreference(name: string, legacyKey: string): string | null {
  try {
    return readCookie(name) ?? localStorage.getItem(legacyKey)
  } catch {
    return null
  }
}

export function savePreference(name: string, value: string, legacyKey: string) {
  if (!saveCookie(name, value)) return false
  try { localStorage.removeItem(legacyKey) } catch { /* Migration is optional if storage is blocked. */ }
  return true
}
