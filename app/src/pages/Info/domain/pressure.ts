// The barometric pressure cards' values: the sea-level pressure (QNH) in hPa and inHg, where
// the aircraft is (the sim's weather) or at an airport (its METAR).

import type { MetarState } from './wind'

/** inHg in one hPa. */
export const INHG_PER_HPA = 0.029_529_98

export interface PressureReadouts {
  /** Whole hPa, as ATC gives it: '1013', or '—' without a value. */
  hpa: string
  /** Two decimals, as ATC gives it: '29.92', or '—'. */
  inhg: string
}

/** The QNH in both units; '—' when the sim has no value. */
export function pressureReadouts(hpa: number | undefined): PressureReadouts {
  if (hpa === undefined || !Number.isFinite(hpa) || hpa <= 0) return { hpa: '—', inhg: '—' }
  return {
    hpa: String(Math.round(hpa)),
    inhg: (hpa * INHG_PER_HPA).toFixed(2),
  }
}

/**
 * A METAR's pressure, hPa: its Q group (Q1013, hPa) or A group (A2992, hundredths of an
 * inch); undefined when it has none. Remarks (after RMK) are not read.
 */
export function metarPressureHpa(metarString: string | undefined): number | undefined {
  const body = (metarString ?? '').split(/\sRMK\s/)[0] ?? ''
  const match = /(?:^|\s)([QA])(\d{4})(?=\s|=|$)/.exec(body)
  if (!match) return undefined
  const value = Number(match[2])
  return match[1] === 'Q' ? value : value / 100 / INHG_PER_HPA
}

/** A pressure card: its title and hint, the readouts and their help texts. */
export interface PressureCardView {
  title: string
  hint: string | undefined
  readouts: PressureReadouts
  qnhHelp: string
  altimeterHelp: string
}

/** Where the aircraft is: the sim's sea-level pressure. */
export function aircraftPressureCard(hpa: number | undefined): PressureCardView {
  return {
    title: 'Barometric pressure',
    hint: undefined,
    readouts: pressureReadouts(hpa),
    qnhHelp:
      "The sea-level pressure where you are, from the sim's weather. Set it on the altimeter to read your altitude above sea level. Used in Europe and most of the world.",
    altimeterHelp: 'The same pressure in inches of mercury, as given in the US and Canada.',
  }
}

/** The picked airport's QNH, beside its distances: hPa, inHg beside it, and what it is. */
export interface AirportQnh {
  /** '1008', or '—'. */
  hpa: string
  /** '29.77', or '—'. */
  inhg: string
  help: string
}

const METAR_STATES: Record<'loading' | 'none', string> = {
  loading: 'Its METAR is being read.',
  none: 'The sim has no METAR for it.',
}

/** At an airport: the pressure in its METAR, in hPa and inHg, the METAR's time in the help. */
export function airportQnh(state: MetarState, ident: string): AirportQnh {
  const hpa = state.status === 'ready' ? metarPressureHpa(state.metar.metarString) : undefined
  const { hpa: hpaText, inhg } = pressureReadouts(hpa)
  const time =
    state.status === 'ready'
      ? `${String(state.metar.hour).padStart(2, '0')}${String(state.metar.min).padStart(2, '0')}Z`
      : ''
  const source =
    state.status !== 'ready'
      ? METAR_STATES[state.status]
      : hpa === undefined
        ? 'Its METAR gives no pressure.'
        : `From its METAR of ${time}.`
  return {
    hpa: hpaText,
    inhg,
    help: `The sea-level pressure at ${ident}, in hPa and inHg: set it on the altimeter for the approach to read your altitude above sea level there. ${source}`,
  }
}
