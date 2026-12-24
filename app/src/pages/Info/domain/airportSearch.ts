// The wind card's airport field: suggestions from the airports picked lately, the airports
// near the aircraft (by code or name) and the sim's search by code. Pure.

import { lengthText } from './runwayDiagram'

export interface AirportCandidate {
  ident: string
  /** '' when the sim has no name. */
  name: string
  lat: number
  lon: number
  /** The flight plan's runway end here ('19R'), when it came from the flight plan. */
  runway?: string
  /** Its longest runway, metres, when the sim gave it. */
  longestRunwayM?: number | undefined
}

export interface AirportSuggestion {
  key: string
  ident: string
  name: string
  /** '12 nm' from the aircraft; undefined without its position. */
  distanceText: string | undefined
  /** '2,990 m': its longest runway; undefined when not known. */
  runwayText: string | undefined
  airport: AirportCandidate
}

/** At most this many suggestions (matches for what is typed, or the closest airports). */
export const MAX_SUGGESTIONS = 8
/** The airports picked lately: this many are kept, and offered first while nothing is typed. */
export const MAX_RECENT = 4

/** A titled block of suggestions: 'Most recent', 'Closest', or the matches (no title). */
export interface AirportSuggestionGroup {
  key: string
  title: string | undefined
  suggestions: AirportSuggestion[]
}

const EARTH_RADIUS_NM = 3440.065

/** Great-circle distance between two positions (degrees), nautical miles. */
export function distanceNm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_NM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Upper case without accents, as typed on the keypad (A–Z, 0–9): 'Værnes' → 'VAERNES',
 * 'Sørstokken' → 'SORSTOKKEN'.
 */
export function searchText(text: string): string {
  return text
    .toUpperCase()
    .replace(/Æ/g, 'AE')
    .replace(/Ø/g, 'O')
    .replace(/Å/g, 'A')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

/** What the pilot typed, tidied: upper case, letters, digits and spaces. */
export function airportQuery(text: string): string {
  return searchText(text)
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/^ +/, '')
}

/** Worth asking the sim to search by code: 2–4 letters and digits. */
export function isIdentQuery(query: string): boolean {
  return /^[A-Z0-9]{2,4}$/.test(query.trim())
}

/** 0 exact code, 1 code starts with it, 2 a word of the name starts with it; else no match. */
function matchRank(airport: AirportCandidate, query: string): number | undefined {
  if (airport.ident === query) return 0
  if (airport.ident.startsWith(query)) return 1
  const words = searchText(airport.name).split(/[^A-Z0-9]+/)
  const name = words.join(' ')
  if (words.some((w) => w.startsWith(query)) || name.startsWith(query)) return 2
  return undefined
}

function toSuggestion(
  airport: AirportCandidate,
  from: { lat: number; lon: number } | undefined,
): AirportSuggestion {
  return {
    key: airport.ident,
    ident: airport.ident,
    name: airport.name,
    distanceText: from ? `${Math.round(distanceNm(from, airport))} nm` : undefined,
    runwayText: airport.longestRunwayM ? lengthText(airport.longestRunwayM) : undefined,
    airport,
  }
}

/**
 * The suggestions for what is typed: with nothing typed, the airports nearest the aircraft;
 * else those whose code or a word of the name starts with it (nearby airports and the sim's
 * code search), best match first, then nearest first.
 */
export function airportSuggestions(
  query: string,
  nearby: readonly AirportCandidate[],
  identHits: readonly AirportCandidate[],
  from: { lat: number; lon: number } | undefined,
): AirportSuggestion[] {
  const q = airportQuery(query).trim()
  const all = new Map<string, AirportCandidate>()
  for (const a of [...nearby, ...identHits]) if (!all.has(a.ident)) all.set(a.ident, a)

  const distance = (a: AirportCandidate) => (from ? distanceNm(from, a) : 0)
  return [...all.values()]
    .map((airport) => ({ airport, rank: q === '' ? 0 : matchRank(airport, q) }))
    .filter((r): r is { airport: AirportCandidate; rank: number } => r.rank !== undefined)
    .sort((a, b) => a.rank - b.rank || distance(a.airport) - distance(b.airport))
    .slice(0, MAX_SUGGESTIONS)
    .map(({ airport }) => toSuggestion(airport, from))
}

/**
 * The dropdown's suggestions in groups. Nothing typed: the airports picked lately ('Most
 * recent', latest first), then the closest ones ('Closest', nearest first), always all of
 * them, also those among the recent ones. Typing: one list of matches, the recent airports competing like any other.
 */
export function airportSuggestionGroups(
  query: string,
  nearby: readonly AirportCandidate[],
  identHits: readonly AirportCandidate[],
  from: { lat: number; lon: number } | undefined,
  recent: readonly AirportCandidate[],
): AirportSuggestionGroup[] {
  if (airportQuery(query).trim() !== '') {
    const matches = airportSuggestions(query, [...recent, ...nearby], identHits, from)
    return matches.length > 0 ? [{ key: 'matches', title: undefined, suggestions: matches }] : []
  }
  const recentShown = recent.slice(0, MAX_RECENT)
  const groups: AirportSuggestionGroup[] = [
    {
      key: 'recent',
      title: 'Most recent',
      suggestions: recentShown.map((a) => toSuggestion(a, from)),
    },
    {
      key: 'closest',
      title: 'Closest',
      suggestions: airportSuggestions('', nearby, [], from),
    },
  ]
  return groups.filter((g) => g.suggestions.length > 0)
}

/** The airports picked lately with a new pick: it goes first, once, and the oldest drop off. */
export function rememberRecent(
  recent: readonly AirportCandidate[],
  picked: AirportCandidate,
): AirportCandidate[] {
  return [picked, ...recent.filter((a) => a.ident !== picked.ident)].slice(0, MAX_RECENT)
}

/** How many suggestions the groups hold. */
export function suggestionCount(groups: readonly AirportSuggestionGroup[]): number {
  return groups.reduce((n, g) => n + g.suggestions.length, 0)
}

/** The airport field's text for a chosen airport: 'ENBR  Bergen Flesland'. */
export function airportLabel(airport: AirportCandidate): string {
  return airport.name ? `${airport.ident}  ${airport.name}` : airport.ident
}

/** The line under the suggestions: searching, or why there are none. */
export function suggestionsStatus(
  count: number,
  loading: boolean,
  query: string,
  hasNavData: boolean,
): string | undefined {
  if (!hasNavData) return 'No sim: airports can only be found in the sim.'
  if (loading) return 'Finding airports…'
  if (count > 0) return undefined
  return query.trim() === '' ? 'No airports near you.' : 'No airport found.'
}
