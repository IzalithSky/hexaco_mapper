import { localized } from '../core/mapping'
import type { I18n } from '../i18n'
import type { Theme } from '../theme'
import type { ShareResults } from './results'
import textureUrl from '../assets/rpgui/background-image.png'

// Paint directly to canvas so previews, downloads and native shares use the same PNG.
export async function createShareImage(results: ShareResults, i: I18n, theme: Theme, siteUrl: string) {
  await document.fonts.ready
  const style = getComputedStyle(document.documentElement)
  const color = (name: string) => style.getPropertyValue(`--${name}`).trim()
  const palette = {
    bg: color('bg'), panel: color('panel'), text: color('text'), muted: color('muted'),
    line: color('line'), gold: color('gold'), teal: color('teal'), selected: color('selected-bg'),
    raised: color('raised'),
  }
  const body = style.getPropertyValue('--body-font').trim()
  const heading = style.getPropertyValue('--heading-font').trim()
  const width = 1600
  const padding = 64
  const gap = 28
  const columns = results.length === 1 ? 1 : 2
  const cardWidth = (width - padding * 2 - gap * (columns - 1)) / columns
  const cardHeight = 652
  const top = 320
  const rows = Math.ceil(results.length / columns)
  const footer = top + rows * (cardHeight + gap)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = footer + 142
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')

  const box = (x: number, y: number, w: number, h: number, fill: string, stroke?: string, radius = 18) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, theme === 'rpgui' ? 2 : theme === 'xp' ? 8 : radius)
    ctx.fillStyle = fill
    ctx.fill()
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }
  const font = (size: number, weight = 400, family = body) => { ctx.font = `${weight} ${size}px ${family}` }
  const text = (value: string, x: number, y: number, fill: string, align: CanvasTextAlign = 'left') => {
    ctx.textAlign = align
    ctx.fillStyle = fill
    ctx.fillText(value, x, y)
  }
  const lines = (value: string, maxWidth: number, limit: number) => {
    const characters = Array.from(value.replace(/\s+/g, ' ').trim())
    const output: string[] = []
    let remaining = characters.join('')
    while (remaining && output.length < limit) {
      if (ctx.measureText(remaining).width <= maxWidth) { output.push(remaining); break }
      let count = 0
      while (count < remaining.length && ctx.measureText(remaining.slice(0, count + 1)).width <= maxWidth) count++
      if (output.length === limit - 1) {
        let truncated = remaining.slice(0, count).trimEnd()
        while (truncated && ctx.measureText(truncated + '…').width > maxWidth) truncated = truncated.slice(0, -1)
        output.push(truncated + '…')
        break
      }
      const space = remaining.lastIndexOf(' ', count)
      const end = space > count / 2 ? space : Math.max(1, count)
      output.push(remaining.slice(0, end).trim())
      remaining = remaining.slice(end).trimStart()
    }
    return output
  }

  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, width, canvas.height)
  if (theme === 'rpgui') {
    // Reuse the app's locally bundled RPGUI texture without a network service.
    const texture = new Image()
    texture.src = textureUrl
    try {
      await texture.decode()
      const pattern = ctx.createPattern(texture, 'repeat')
      if (pattern) {
        ctx.globalAlpha = 0.17
        ctx.fillStyle = pattern
        ctx.fillRect(0, 0, width, canvas.height)
        ctx.globalAlpha = 1
      }
    } catch { /* The palette still provides a complete card if the texture is unavailable. */ }
  }
  box(24, 24, width - 48, canvas.height - 48, 'transparent', palette.line, 28)
  if (theme === 'rpgui') box(34, 34, width - 68, canvas.height - 68, 'transparent', palette.gold)

  box(padding, 64, 60, 60, palette.panel, palette.gold, 12)
  font(36, 600, heading)
  text('H', padding + 30, 107, palette.gold, 'center')
  font(24, 600)
  text(i.t('title'), padding + 80, 103, palette.gold)
  font(76, 500, heading)
  text(i.t('shareCardTitle'), padding, 218, palette.text)
  font(27)
  text(i.t('shareCardSubtitle', { count: results.length }), padding, 273, palette.muted)
  font(21, 600)
  text('HEXACO / 24', width - padding, 103, palette.muted, 'right')

  results.forEach(({ mapping, matches }, index) => {
    const row = Math.floor(index / columns)
    const lastAlone = columns === 2 && index === results.length - 1 && results.length % 2 === 1
    const x = lastAlone ? (width - cardWidth) / 2 : padding + (index % columns) * (cardWidth + gap)
    const y = top + row * (cardHeight + gap)
    box(x, y, cardWidth, cardHeight, palette.panel, palette.line)
    if (theme === 'xp') {
      const gradient = ctx.createLinearGradient(x, y, x, y + 106)
      gradient.addColorStop(0, '#315aaa')
      gradient.addColorStop(1, '#214282')
      ctx.fillStyle = gradient
      ctx.fillRect(x + 2, y + 2, cardWidth - 4, 104)
    }
    font(26, 600, heading)
    lines(localized(mapping.name, i.language).value, cardWidth - 70, 2).forEach((line, n) =>
      text(line, x + 28, y + 43 + n * 33, theme === 'xp' ? '#ffffff' : palette.gold))
    ctx.fillStyle = palette.line
    ctx.fillRect(x + 28, y + 106, cardWidth - 56, 1)

    matches.forEach((entry, position) => {
      const rowY = y + 121 + position * 102
      const first = position === 0
      if (first) box(x + 14, rowY - 1, cardWidth - 28, 96, palette.selected, undefined, 10)
      font(23, first ? 700 : 400)
      text(String(entry.rank).padStart(2, '0'), x + 30, rowY + 38, first ? palette.gold : palette.muted)
      font(25, first ? 600 : 400)
      const nameLines = lines(localized(entry.archetype.name, i.language).value, cardWidth - 238, 2)
      nameLines.forEach((line, n) => text(line, x + 84, rowY + (nameLines.length === 1 ? 42 : 28) + n * 30, palette.text))
      font(29, 600)
      text(i.number(Math.round(entry.affinity * 10) / 10), x + cardWidth - 28, rowY + 35, palette.teal, 'right')
      font(17)
      text('/ 100', x + cardWidth - 28, rowY + 59, palette.muted, 'right')
      box(x + 84, rowY + 78, cardWidth - 112, 4, palette.raised, undefined, 2)
      box(x + 84, rowY + 78, Math.max(1, (cardWidth - 112) * entry.affinity / 100), 4,
        first ? palette.gold : palette.teal, undefined, 2)
    })
  })

  ctx.fillStyle = palette.line
  ctx.fillRect(padding, footer + 4, width - padding * 2, 1)
  font(24, 600)
  text(i.t('shareCardFooter'), padding, footer + 53, palette.gold)
  font(21)
  text(i.t('shareCardNote'), padding, footer + 92, palette.muted)
  font(21)
  // Display the public app address without including the user's route or any score data.
  const url = new URL(siteUrl)
  text(url.host + url.pathname.replace(/\/$/, ''), width - padding, footer + 53, palette.muted, 'right')
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob)
    else reject(new Error('Image export failed'))
  }, 'image/png'))
}
