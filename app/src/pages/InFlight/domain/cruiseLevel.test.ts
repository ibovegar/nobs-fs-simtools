import { describe, expect, it } from 'vitest'
import { cruiseField, cruiseFromAltitude, cruiseLevel, cruiseRouteText } from './cruiseLevel'

describe('cruiseLevel', () => {
  it("uses the plan's altitude without a pick", () => {
    expect(cruiseLevel(24_000, undefined)).toEqual({ ft: 24_000, source: 'plan', planFt: 24_000 })
  })

  it("uses the pilot's pick over the plan's", () => {
    expect(cruiseLevel(24_000, 18_000)).toEqual({ ft: 18_000, source: 'pilot', planFt: 24_000 })
  })

  it("treats a pick equal to the plan's as the plan", () => {
    expect(cruiseLevel(24_000, 24_000).source).toBe('plan')
  })

  it('assumes an altitude when the plan has none', () => {
    expect(cruiseLevel(undefined, undefined)).toEqual({
      ft: 10_000,
      source: 'assumed',
      planFt: undefined,
    })
    expect(cruiseLevel(undefined, 8000).source).toBe('pilot')
  })
})

describe('cruiseRouteText', () => {
  it('says where the altitude comes from', () => {
    expect(cruiseRouteText(cruiseLevel(24_000, undefined))).toBe('FL240')
    expect(cruiseRouteText(cruiseLevel(24_000, 26_000))).toBe('FL260 set')
    expect(cruiseRouteText(cruiseLevel(undefined, undefined))).toBe('10,000 assumed')
  })
})

describe('cruiseFromAltitude', () => {
  it('rounds to 500 ft within the range', () => {
    expect(cruiseFromAltitude(23_780)).toBe(24_000)
    expect(cruiseFromAltitude(8_340)).toBe(8_500)
    expect(cruiseFromAltitude(120)).toBe(1000)
    expect(cruiseFromAltitude(51_000)).toBe(45_000)
  })
})

describe('cruiseField', () => {
  it("offers a reset to the plan's altitude only after a pick", () => {
    expect(cruiseField(cruiseLevel(24_000, undefined)).resetWhat).toBeUndefined()
    expect(cruiseField(cruiseLevel(24_000, 20_000)).resetWhat).toBe(
      "cruise altitude to the plan's FL240",
    )
    expect(cruiseField(cruiseLevel(undefined, 8000)).resetWhat).toBe(
      'cruise altitude to the assumed 10,000',
    )
  })

  it('shows feet below the transition altitude, flight levels above', () => {
    expect(cruiseField(cruiseLevel(8000, undefined)).unit).toBe('ft')
    expect(cruiseField(cruiseLevel(24_000, undefined)).unit).toBeUndefined()
  })

  it('mentions an assumed altitude', () => {
    expect(cruiseField(cruiseLevel(undefined, undefined)).help).toContain('10,000 is assumed')
  })
})
