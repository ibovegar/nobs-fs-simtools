import { describe, expect, it } from 'vitest'
import { aroundAircraft } from './ilsApproach'
import { nextFixNm, planFixes, planRoute } from './planOverlay'

const R = 120
const at = { lat: 60, lon: 10 }
/** A fix n nm north (and e nm east) of the aircraft. */
const fix = (ident: string, n: number, e = 0) => ({
  ident,
  lat: 60 + n / 60,
  lon: 10 + e / (60 * Math.cos((60 * Math.PI) / 180)),
})

describe('planRoute', () => {
  it('draws the legs cut at the ring, and the fixes inside it with their names', () => {
    // 10 nm range: 12 px a nm. A at 2 nm north, B at 6 nm, C 30 nm off.
    const route = planRoute([fix('A', 2), fix('B', 6), fix('C', 30)], aroundAircraft(at, 12), R)
    expect(route.legs).toHaveLength(2)
    expect(route.legs[0]?.y1).toBeCloseTo(-24, 1)
    expect(route.legs[1]?.y2).toBeCloseTo(-R)
    expect(route.fixes.map((f) => f.ident)).toEqual(['A', 'B'])
  })

  it('leaves the names off when asked (zoomed far out)', () => {
    const route = planRoute([fix('A', 2), fix('B', 6)], aroundAircraft(at, 12), R, false)
    expect(route.fixes.map((f) => f.ident)).toEqual(['', ''])
  })

  it('leaves out legs entirely outside the ring', () => {
    const route = planRoute([fix('X', 30, 30), fix('Y', 35, 30)], aroundAircraft(at, 12), R)
    expect(route.legs).toEqual([])
    expect(route.fixes).toEqual([])
  })
})

describe('nextFixNm', () => {
  it('takes the nearest fix ahead, else the nearest', () => {
    const fixes = [fix('BEHIND', -3), fix('AHEAD', 8)]
    expect(nextFixNm(fixes, at, 0)).toBeCloseTo(8, 1)
    expect(nextFixNm(fixes, at, 180)).toBeCloseTo(3, 1)
    expect(nextFixNm(fixes, at, undefined)).toBeCloseTo(3, 1)
    expect(nextFixNm([], at, 0)).toBeUndefined()
  })
})

describe('planFixes', () => {
  it('leaves the airports and runway thresholds unnamed', () => {
    const fixes = planFixes(
      [
        { ident: 'ENGM', lat: 1, lon: 1 },
        { ident: 'RW01L', lat: 1, lon: 1, runway: '01L' },
        { ident: 'GM401', lat: 2, lon: 2 },
      ],
      ['ENGM', 'ENBR'],
    )
    expect(fixes.map((f) => f.ident)).toEqual(['', '', 'GM401'])
  })
})
