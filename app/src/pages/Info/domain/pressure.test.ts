import { describe, expect, it } from 'vitest'
import { airportQnh, metarPressureHpa, pressureReadouts } from './pressure'
import type { MetarState } from './wind'

describe('pressureReadouts', () => {
  it('gives the standard pressure in both units', () => {
    expect(pressureReadouts(1013.25)).toEqual({ hpa: '1013', inhg: '29.92' })
  })

  it('rounds hPa to whole and inHg to two decimals', () => {
    expect(pressureReadouts(992.6)).toEqual({ hpa: '993', inhg: '29.31' })
    expect(pressureReadouts(1030)).toEqual({ hpa: '1030', inhg: '30.42' })
  })

  it('shows a dash without a value', () => {
    expect(pressureReadouts(undefined)).toEqual({ hpa: '—', inhg: '—' })
    expect(pressureReadouts(0)).toEqual({ hpa: '—', inhg: '—' })
    expect(pressureReadouts(Number.NaN)).toEqual({ hpa: '—', inhg: '—' })
  })
})

describe('metarPressureHpa', () => {
  it('reads a Q group in hPa', () => {
    expect(metarPressureHpa('ENGM 261450Z 19012KT 9999 FEW030 08/03 Q1008')).toBe(1008)
    expect(metarPressureHpa('ENGM 261450Z 19012KT 9999 08/03 Q0998 NOSIG')).toBe(998)
  })

  it('reads an A group in hundredths of an inch', () => {
    const hpa = metarPressureHpa('KJFK 261451Z 31015KT 10SM FEW250 03/M09 A2992 RMK AO2')
    expect(pressureReadouts(hpa)).toEqual({ hpa: '1013', inhg: '29.92' })
  })

  it('ignores remarks and METARs without a pressure', () => {
    expect(metarPressureHpa('KXYZ 261451Z 31015KT RMK Q1020')).toBeUndefined()
    expect(metarPressureHpa('')).toBeUndefined()
    expect(metarPressureHpa(undefined)).toBeUndefined()
  })
})

describe('airportQnh', () => {
  const ready = (metarString: string): MetarState => ({
    status: 'ready',
    metar: { hour: 14, min: 50, windSpeedUnits: 0, vrb: false, metarString },
  })

  it("shows the METAR's pressure in both units, its time in the help", () => {
    const qnh = airportQnh(ready('ENGM 261450Z 19012KT Q1008'), 'ENGM')
    expect(qnh).toMatchObject({ hpa: '1008', inhg: '29.77' })
    expect(qnh.help).toContain('at ENGM')
    expect(qnh.help).toContain('METAR of 1450Z')
  })

  it('says why there is no value', () => {
    expect(airportQnh({ status: 'loading' }, 'ENGM').help).toContain('being read')
    expect(airportQnh({ status: 'none' }, 'ENGM').help).toContain('no METAR')
    const noGroup = airportQnh(ready('ENGM 261450Z 19012KT'), 'ENGM')
    expect(noGroup).toMatchObject({ hpa: '—', inhg: '—' })
    expect(noGroup.help).toContain('gives no pressure')
  })
})
