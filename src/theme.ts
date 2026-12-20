import type { Message } from './i18n'

export const themeKey = 'hexaco-mapper:theme'
export const themeLabels = {
  dark: 'themeDark',
  light: 'themeLight',
  xp: 'themeXp',
  rpgui: 'themeRpgui',
} as const satisfies Record<string, Message>
export type Theme = keyof typeof themeLabels

export function parseTheme(value: string | null): Theme {
  return value && Object.hasOwn(themeLabels, value) ? value as Theme : 'dark'
}

export function startTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(themeKey))
  } catch {
    return 'dark'
  }
}
