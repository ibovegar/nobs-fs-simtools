import { useEffect, useState } from 'react'
import type { IlsRunwayInput } from '~/pages/Info/domain'
import { useNavData } from '~/sim'

const NO_RUNWAYS: readonly IlsRunwayInput[] = []

export interface AirportData {
  /** With each end's ILS / localizer, when it has one. */
  runways: readonly IlsRunwayInput[]
  /** The sim has answered (found or not). */
  loaded: boolean
  /** Metres; undefined until loaded. */
  elevationM: number | undefined
}

const NOT_LOADED: AirportData = { runways: NO_RUNWAYS, loaded: false, elevationM: undefined }
const NOT_FOUND: AirportData = { ...NOT_LOADED, loaded: true }

/**
 * The runways (with their ILS / localizers) and elevation of an airport (the wind card's, or
 * the flight plan's destination), loaded once when it's picked (the
 * sim connection keeps loaded airports). Nothing without an airport, or until loaded.
 */
export function useAirportData(airport: { ident: string } | null | undefined): AirportData {
  const session = useNavData()
  const ident = airport?.ident
  const [loaded, setLoaded] = useState<{ ident: string; data: AirportData }>()

  useEffect(() => {
    if (!ident || !session) return
    let current = true
    // Airports are identified by their code alone (no region).
    void session.loadAirport({ type: 'A', region: '', airport: '', ident }).then((found) => {
      if (!current) return
      const data = found
        ? { runways: found.runways ?? NO_RUNWAYS, loaded: true, elevationM: found.altitude }
        : NOT_FOUND
      setLoaded({ ident, data })
    })
    return () => {
      current = false
    }
  }, [ident, session])

  return loaded && loaded.ident === ident ? loaded.data : NOT_LOADED
}
