import type { Message } from './i18n'
import { cookieNames, readPreference } from './cookies'

export const themeKey = 'hexaco-mapper:theme'
export const themeLabels = {
  dark: 'themeDark',
  light: 'themeLight',
  xp: 'themeXp',
  rpgui: 'themeRpgui',
} as const satisfies Record<string, Message>
export type Theme = keyof typeof themeLabels

export function parseTheme(value: string | null): Theme {
  return value && Object.hasOwn(themeLabels, value) ? value as Theme : 'rpgui'
}

export function startTheme(): Theme {
  return parseTheme(readPreference(cookieNames.theme, themeKey))
}
