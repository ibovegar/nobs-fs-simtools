import { describe, expect, it } from 'vitest'
import type { RoutePhase } from '~/flightPlan/domain'
import {
  altitudeAt,
  computeVerticalProfile,
  type ProfileInputs,
  type ProfileWaypoint,
  planWaypoints,
} from './verticalProfile'

const at = (distanceNm: number, phase: RoutePhase = 'enroute', extra = {}): ProfileWaypoint => ({
  distanceNm,
  phase,
  ...extra,
})

const base: ProfileInputs = {
  waypoints: [at(0, 'departure'), at(200), at(400, 'approach')],
  startFt: 0,
  endFt: 0,
  cruiseFt: 30000,
  climbFtPerNm: 300,
  descentFtPerNm: 300,
}

describe('computeVerticalProfile', () => {
  it('climbs to cruise, cruises, and descends to the runway', () => {
    const p = computeVerticalProfile(base)
    expect(p.tocNm).toBeCloseTo(100, 6)
    expect(p.todNm).toBeCloseTo(300, 6)
    expect(p.topFt).toBe(30000)
    expect(p.reachesCruise).toBe(true)
    expect(p.totalNm).toBe(400)
    expect(altitudeAt(p.points, 50)).toBeCloseTo(15000, 6)
    expect(altitudeAt(p.points, 350)).toBeCloseTo(15000, 6)
    expect(altitudeAt(p.points, 400)).toBe(0)
  })

  it('peaks where climb and descent meet on a short route', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [at(0, 'departure'), at(100, 'approach')],
    })
    expect(p.reachesCruise).toBe(false)
    expect(p.tocNm).toBeCloseTo(50, 6)
    expect(p.todNm).toBeCloseTo(50, 6)
    expect(p.topFt).toBeCloseTo(15000, 6)
  })

  it('starts and ends at the runway elevations', () => {
    const p = computeVerticalProfile({ ...base, startFt: 700, endFt: 100 })
    expect(altitudeAt(p.points, 0)).toBe(700)
    expect(altitudeAt(p.points, 400)).toBe(100)
    expect(p.tocNm).toBeCloseTo((30000 - 700) / 300, 6)
    expect(p.todNm).toBeCloseTo(400 - (30000 - 100) / 300, 6)
  })

  it('levels off below a SID "at or below" limit until the fix', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(10, 'departure', { altitude: { kind: 'atOrBelow', upperFt: 2000 } }),
        at(400, 'approach'),
      ],
    })
    expect(altitudeAt(p.points, 8)).toBeCloseTo(2000, 6)
    expect(altitudeAt(p.points, 10)).toBeCloseTo(2000, 6)
    expect(altitudeAt(p.points, 20)).toBeCloseTo(5000, 6)
    expect(p.tocNm).toBeCloseTo(10 + 28000 / 300, 6)
  })

  it('descends earlier to make a STAR "at" limit', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(350, 'arrival', { altitude: { kind: 'at', lowerFt: 10000, upperFt: 10000 } }),
        at(400, 'approach'),
      ],
    })
    expect(altitudeAt(p.points, 350)).toBeCloseTo(10000, 6)
    expect(p.todNm).toBeCloseTo(350 - 20000 / 300, 6)
    // Then a continuous descent (no 17 nm level at 10,000 ft), level for the last 2 nm
    // before the glide path, joined 8 nm out at 2,400 ft.
    expect(altitudeAt(p.points, 360)).toBeCloseTo(8100, 6)
    expect(altitudeAt(p.points, 390)).toBeCloseTo(2400, 6)
    expect(altitudeAt(p.points, 392)).toBeCloseTo(2400, 6)
    expect(altitudeAt(p.points, 396)).toBeCloseTo(1200, 6)
  })

  it('joins the glide path at the final approach fix, flown at its own gradient', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(300, 'approach', { altitude: { kind: 'at', lowerFt: 6000, upperFt: 6000 } }),
        at(390, 'approach', { altitude: { kind: 'atOrAbove', lowerFt: 3000 } }),
        at(400, 'approach'),
      ],
      finalApproach: { fromIndex: 2, ftPerNm: 318 },
    })
    expect(altitudeAt(p.points, 300)).toBeCloseTo(6000, 6)
    // Down gently to the FAF's altitude on the glide path, level for 2 nm, then 3°.
    expect(altitudeAt(p.points, 388)).toBeCloseTo(3180, 6)
    expect(altitudeAt(p.points, 390)).toBeCloseTo(3180, 6)
    expect(altitudeAt(p.points, 395)).toBeCloseTo(1590, 6)
    expect(altitudeAt(p.points, 344)).toBeCloseTo(6000 - 44 * (2820 / 88), 6)
  })

  it('stays level where a limit on the way needs it, and descends after it', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(300, 'approach'),
        at(340, 'approach', { altitude: { kind: 'atOrAbove', lowerFt: 6000 } }),
        at(400, 'approach'),
      ],
      reference: { index: 1, altitudeFt: 6000 },
    })
    expect(altitudeAt(p.points, 320)).toBeCloseTo(6000, 6)
    expect(altitudeAt(p.points, 340)).toBeCloseTo(6000, 6)
    expect(altitudeAt(p.points, 365)).toBeCloseTo(6000 - 25 * (3600 / 50), 6)
    expect(altitudeAt(p.points, 391)).toBeCloseTo(2400, 6)
  })

  it('stays up for an approach "at or above" limit', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(390, 'approach', { altitude: { kind: 'atOrAbove', lowerFt: 5000 } }),
        at(400, 'approach'),
      ],
    })
    expect(altitudeAt(p.points, 390)).toBeCloseTo(5000, 6)
    expect(p.todNm).toBeCloseTo(390 - 25000 / 300, 6)
  })

  it('ignores descent limits in the climb and climb limits in the descent', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(20, 'enroute', { altitude: { kind: 'atOrBelow', upperFt: 2000 } }),
        at(400, 'approach'),
      ],
    })
    expect(altitudeAt(p.points, 20)).toBeCloseTo(6000, 6)
  })

  it('copes with a single waypoint', () => {
    const p = computeVerticalProfile({ ...base, waypoints: [at(0)] })
    expect(p.totalNm).toBe(0)
    expect(p.points).toHaveLength(1)
  })
})

describe('computeVerticalProfile with a reference fix', () => {
  it('plans the descent from cruise to the fix, level from there until the runway path', () => {
    const waypoints = [at(0, 'departure'), at(200), at(350, 'approach'), at(400, 'approach')]
    const p = computeVerticalProfile({
      ...base,
      waypoints,
      reference: { index: 2, altitudeFt: 3000 },
    })
    expect(p.todNm).toBeCloseTo(350 - 27000 / 300, 6)
    expect(altitudeAt(p.points, 350)).toBeCloseTo(3000, 6)
    expect(altitudeAt(p.points, 370)).toBeCloseTo(3000, 6)
    expect(altitudeAt(p.points, 390)).toBeCloseTo(3000, 6)
    expect(altitudeAt(p.points, 400)).toBe(0)
    // Without it, the descent runs straight to the runway.
    expect(computeVerticalProfile({ ...base, waypoints }).todNm).toBeCloseTo(300, 6)
  })

  it('stays on the straight descent past a fix it may cross higher', () => {
    const waypoints = [at(0, 'departure'), at(200), at(350, 'approach'), at(400, 'approach')]
    const p = computeVerticalProfile({
      ...base,
      waypoints,
      reference: { index: 2, altitudeFt: 3000, orHigher: true },
    })
    // The path from the runway is at 15,000 ft there: no level-off at 3,000.
    expect(p.todNm).toBeCloseTo(300, 6)
    expect(altitudeAt(p.points, 350)).toBeCloseTo(15000, 6)
    expect(altitudeAt(p.points, 375)).toBeCloseTo(7500, 6)
    // Lower than its floor there: raised to it, as with an "at" limit.
    const close = computeVerticalProfile({
      ...base,
      waypoints,
      reference: { index: 2, altitudeFt: 20000, orHigher: true },
    })
    expect(altitudeAt(close.points, 350)).toBeCloseTo(20000, 6)
  })

  it('runs straight to a picked fix, past the limits before it', () => {
    const waypoints = [
      at(0, 'departure'),
      at(200),
      at(350, 'approach', { altitude: { kind: 'atOrBelow', upperFt: 7000 } }),
      at(380, 'approach'),
      at(400, 'approach'),
    ]
    const honoured = computeVerticalProfile({
      ...base,
      waypoints,
      reference: { index: 3, altitudeFt: 4000 },
    })
    expect(honoured.todNm).toBeCloseTo(350 - 23000 / 300, 6)
    expect(altitudeAt(honoured.points, 350)).toBeCloseTo(7000, 6)

    const picked = computeVerticalProfile({
      ...base,
      waypoints,
      reference: { index: 3, altitudeFt: 4000, overridesEarlierLimits: true },
    })
    expect(picked.todNm).toBeCloseTo(380 - 26000 / 300, 6)
    expect(altitudeAt(picked.points, 350)).toBeCloseTo(13000, 6)
    expect(altitudeAt(picked.points, 380)).toBeCloseTo(4000, 6)
  })

  it('applies in any phase', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [at(0, 'departure'), at(200), at(300), at(400, 'approach')],
      reference: { index: 2, altitudeFt: 10000 },
    })
    expect(altitudeAt(p.points, 300)).toBeCloseTo(10000, 6)
    expect(p.todNm).toBeCloseTo(300 - 20000 / 300, 6)
  })

  it('crosses the fix at its altitude even below the path from the runway', () => {
    const p = computeVerticalProfile({
      ...base,
      waypoints: [
        at(0, 'departure'),
        at(200),
        at(300),
        at(350, 'approach', { altitude: { kind: 'atOrAbove', lowerFt: 20000 } }),
        at(400, 'approach'),
      ],
      reference: { index: 2, altitudeFt: 5000 },
    })
    expect(altitudeAt(p.points, 300)).toBeCloseTo(5000, 6)
    expect(altitudeAt(p.points, 350)).toBeCloseTo(5000, 6)
    expect(altitudeAt(p.points, 400)).toBe(0)
    expect(p.todNm).toBeCloseTo(300 - 25000 / 300, 6)
  })
})

describe('planWaypoints', () => {
  it('gives each waypoint its planned altitude', () => {
    const waypoints = [
      at(0, 'departure'),
      at(10, 'departure', { altitude: { kind: 'atOrAbove', lowerFt: 5000 } }),
      at(400, 'approach'),
    ]
    const planned = planWaypoints(waypoints, computeVerticalProfile({ ...base, waypoints }))
    expect(planned.map((p) => p.plannedFt)).toEqual([0, 3000, 0])
    expect(planned[1]?.waypoint).toBe(waypoints[1])
  })
})
