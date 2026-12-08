// WCAG 2.x contrast helpers for the colours a School Coordinator picks for their portal
// (FR-ADM-003). The school portal fills its primary buttons, active nav item and progress
// bars with the school's primary colour, so the text drawn on it must still reach WCAG
// AA's 4.5:1 (NFR-ACC-001) whatever colour the school chose.
//
// - StoreContext uses readableTextOn() to pick white or near-black text for the primary.
//   It replaced a perceived-brightness cut-off that gave mid-tones such as #2E8B57 white
//   text at about 4.2:1.
// - Portal settings uses it to show the coordinator the result, and to warn when neither
//   white nor near-black text reaches 4.5:1 on the colour they picked.
//
// The same colour is also used as text and lines on the page itself: links, and the
// current step of the scholar's timeline. readableBrandText() checks it against the page,
// and StoreContext sets --primary-text to the colour, or a darker shade of it, that reads.

export const AA_TEXT_RATIO = 4.5
export const WHITE = '#ffffff'
export const NEAR_BLACK = '#09090b'
// The page behind the portal's text: --background in index.css, the homepage's pale blue.
// Cards are white, which is lighter still, so a colour that reads on the page reads on a
// card too.
export const PAGE = '#eef4fa'

const HEX = /^#[0-9a-fA-F]{6}$/

export function isHexColour(value: string): boolean {
  return HEX.test(value)
}

// Relative luminance, as WCAG 2.x defines it.
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const channel = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  )
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// The text colour that reads best on a background, and how well it reads.
export function readableTextOn(background: string): {
  color: string
  ratio: number
  passes: boolean
} {
  if (!isHexColour(background)) return { color: WHITE, ratio: 0, passes: false }
  const onWhite = contrastRatio(background, WHITE)
  const onBlack = contrastRatio(background, NEAR_BLACK)
  const color = onWhite >= onBlack ? WHITE : NEAR_BLACK
  const ratio = Math.max(onWhite, onBlack)
  return { color, ratio, passes: ratio >= AA_TEXT_RATIO }
}

// The dark theme's cards, --card in index.css (the homepage's dark panel colour): the
// lightest surface text sits on in dark mode, so a colour that reads here reads on the
// darker page too.
export const DARK_SURFACE = '#10253e'

// Mixes a colour toward black (darken) or white (lighten): t = 0 keeps it, t = 1 is black
// or white. The hue stays the school's.
function mix(hex: string, t: number, toward: 0 | 255): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) =>
    Math.round(v + (toward - v) * t)
      .toString(16)
      .padStart(2, '0')
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`
}

export const darken = (hex: string, t: number) => mix(hex, t, 0)

// The school's colour as text on a surface (links, the timeline's current step): the
// colour itself when it reaches 4.5:1 there, otherwise the nearest shade of it that does,
// darker on the light page and lighter on the dark theme's cards. A light school colour
// such as #F2E600 would otherwise leave links at about 1.2:1 on the page, and CIT-U's
// maroon would sit at about 1.6:1 in dark mode.
export function readableBrandText(
  colour: string,
  surface: string = PAGE,
): {
  color: string
  ratio: number
  /** How the chosen colour itself reads on the page. */
  ownRatio: number
  /** True when a darker shade stands in for the chosen colour. */
  adjusted: boolean
} {
  const darkSurface = luminance(surface) < 0.18
  const fallback = darkSurface ? WHITE : NEAR_BLACK
  if (!isHexColour(colour)) {
    return {
      color: fallback,
      ratio: contrastRatio(fallback, surface),
      ownRatio: 0,
      adjusted: true,
    }
  }
  const ownRatio = contrastRatio(colour, surface)
  if (ownRatio >= AA_TEXT_RATIO)
    return { color: colour, ratio: ownRatio, ownRatio, adjusted: false }
  for (let step = 1; step <= 20; step++) {
    const shade = mix(colour, step * 0.05, darkSurface ? 255 : 0)
    const ratio = contrastRatio(shade, surface)
    if (ratio >= AA_TEXT_RATIO) return { color: shade, ratio, ownRatio, adjusted: true }
  }
  return {
    color: fallback,
    ratio: contrastRatio(fallback, surface),
    ownRatio,
    adjusted: true,
  }
}
