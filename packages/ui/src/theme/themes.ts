// Every colour theme of the Nobs look, in one place. A theme is a full palette: its own dark
// surfaces, lines, text greys and glows, plus the colours every theme shares (the pink
// accent, the status colours, the yellow highlight). Components never read a palette
// directly: tokens.ts names each colour's role and cssVars.ts turns the roles into CSS custom
// properties for the theme in use.

export interface Palette {
  background: {
    /** The header strip and the darkest wells (switch tracks, segmented-control tracks). */
    darker: string
    /** The page, just darker than the cards. */
    default: string
    card: string
    /** Raised controls: soft buttons, a hovered tab. */
    raised: string
    /** Selected or hovered raised surfaces: the selected chip of a segmented control. */
    raisedHover: string
    /** Popovers (help tooltips): near-black glass, darker than the page. */
    popover: string
  }
  line: {
    /** The outline of a card or section: just lighter than the card, barely there. */
    subtle: string
    hairline: string
    mid: string
    /** A scrollbar thumb under the pointer and while dragged: a step lighter each, muted. */
    midHover: string
    midActive: string
  }
  text: {
    dim: string
    mid: string
    main: string
    bright: string
  }
  accent: {
    light: string
    main: string
    dark: string
    /** The warm end of the accent gradient (the selected tab's underline). */
    warm: string
  }
  glow: {
    /**
     * The bottom-left corner a highlighted card's gradient starts from (Card / Section `glow`):
     * a colour other than the theme's own (rose on plum, teal on navy, wine on brown and taupe),
     * so it reads as a glow. Instruments glow in it too (the wind compass, the flight plan fill).
     */
    card: string
    /** The rim line of a glowing dial (the wind compass). */
    instrumentRim: string
  }
  danger: {
    light: string
    main: string
  }
  status: {
    success: string
    /** An amber for "attention soon" states, e.g. approaching top of descent. */
    warning: string
    /** A bright yellow that stands out from the accent and status colours: the own aircraft, the wind. */
    yellow: string
  }
}

/** The colours every theme shares. */
const shared = {
  accent: { light: '#FF6B98', main: '#FF3D7A', dark: '#B0154C', warm: '#FF8A3D' },
  danger: { light: '#FF8A7A', main: '#F0442E' },
  status: { success: '#34D399', warning: '#F5A524', yellow: '#FACC15' },
  bright: '#FFFFFF',
} as const

const navy: Palette = {
  background: {
    darker: '#06080C',
    default: '#080A10',
    card: '#151722',
    raised: '#1C1E2B',
    raisedHover: '#282B3D',
    popover: '#05060A',
  },
  line: {
    subtle: '#1D1F2D',
    hairline: '#242838',
    mid: '#393D51',
    midHover: '#474C63',
    midActive: '#565C76',
  },
  text: { dim: '#7F8397', mid: '#ABAFBF', main: '#E5E7EE', bright: shared.bright },
  glow: { card: '#14373D', instrumentRim: '#3D4961' },
  accent: shared.accent,
  danger: shared.danger,
  status: shared.status,
}

const plum: Palette = {
  background: {
    darker: '#08070A',
    default: '#0A090F',
    card: '#17141E',
    raised: '#1F1C28',
    raisedHover: '#2C2736',
    popover: '#060608',
  },
  line: {
    subtle: '#211D28',
    hairline: '#28232E',
    mid: '#3D3747',
    midHover: '#4B4559',
    midActive: '#5B546B',
  },
  text: { dim: '#898194', mid: '#B3ACBC', main: '#EDE9EF', bright: shared.bright },
  glow: { card: '#3B1F33', instrumentRim: '#49435F' },
  accent: shared.accent,
  danger: shared.danger,
  status: shared.status,
}

const taupe: Palette = {
  background: {
    darker: '#080708',
    default: '#0B090B',
    card: '#171417',
    raised: '#1F1B1F',
    raisedHover: '#2A262A',
    popover: '#060606',
  },
  line: {
    subtle: '#1F1B1E',
    hairline: '#272326',
    mid: '#3A3539',
    midHover: '#484248',
    midActive: '#575157',
  },
  text: { dim: '#898389', mid: '#B4AEB3', main: '#EDE9EB', bright: shared.bright },
  glow: { card: '#37202A', instrumentRim: '#453E45' },
  accent: shared.accent,
  danger: shared.danger,
  status: shared.status,
}

const brown: Palette = {
  background: {
    darker: '#080706',
    default: '#0B0908',
    card: '#171413',
    raised: '#1E1B1A',
    raisedHover: '#292523',
    popover: '#060605',
  },
  line: {
    subtle: '#1E1B1A',
    hairline: '#272321',
    mid: '#3B3531',
    midHover: '#49423D',
    midActive: '#57504C',
  },
  text: { dim: '#8B847F', mid: '#B6AFAA', main: '#EDE9E6', bright: shared.bright },
  glow: { card: '#3A1D24', instrumentRim: '#453E39' },
  accent: shared.accent,
  danger: shared.danger,
  status: shared.status,
}

/** Every colour theme, by name. */
export const themes = { navy, plum, taupe, brown } as const

export type ThemeName = keyof typeof themes

/** The themes in the order a picker shows them, each with its display name. */
export const THEME_OPTIONS: readonly { name: ThemeName; label: string }[] = [
  { name: 'plum', label: 'Plum' },
  { name: 'navy', label: 'Navy' },
  { name: 'taupe', label: 'Taupe' },
  { name: 'brown', label: 'Brown' },
]

export const DEFAULT_THEME: ThemeName = 'plum'
