import { describe, expect, it } from 'vitest'
import { ILS_ROOM_PX, type RunwayInput, runwayDiagram, runwayIlsLabels } from './runwayDiagram'

// Bergen: one runway, 17-35, heading 172° true.
const ENBR_17: RunwayInput = {
  latitude: 60.2934,
  longitude: 5.2181,
  direction: 172,
  designation: '17-35',
  length: 2990,
  designatorCharPrimary: 0,
  designatorCharSecondary: 0,
}

// Gardermoen: two parallel runways, 01L/19R west of 01R/19L.
const ENGM_WEST: RunwayInput = {
  latitude: 60.1934,
  longitude: 11.0731,
  direction: 14,
  designation: '01-19',
  length: 3600,
  designatorCharPrimary: 1,
  designatorCharSecondary: 2,
}
const ENGM_EAST: RunwayInput = {
  ...ENGM_WEST,
  longitude: 11.1182,
  latitude: 60.1993,
  length: 2950,
  designatorCharPrimary: 2,
  designatorCharSecondary: 1,
}

describe('runwayDiagram', () => {
  it('draws a runway at its heading through the centre, filling the radius', () => {
    const [rw] = runwayDiagram([ENBR_17], 40)
    if (!rw) throw new Error('no runway')
    // 17 starts at the north end (it's flown toward 172°), 35 at the south end.
    expect(rw.y1).toBeLessThan(0)
    expect(rw.y2).toBeGreaterThan(0)
    expect(Math.hypot(rw.x1, rw.y1)).toBeCloseTo(40, 0)
    expect(rw.labels.map((l) => l.text)).toEqual(['17', '35'])
    // Labels just beyond the ends.
    expect(rw.labels[0].y).toBeLessThan(rw.y1)
  })

  it('places parallel runways side by side, with their letters', () => {
    const [west, east] = runwayDiagram([ENGM_WEST, ENGM_EAST], 40)
    if (!west || !east) throw new Error('no runways')
    expect((west.x1 + west.x2) / 2).toBeLessThan((east.x1 + east.x2) / 2)
    expect(west.labels.map((l) => l.text)).toEqual(['01L', '19R'])
    expect(east.labels.map((l) => l.text)).toEqual(['01R', '19L'])
  })

  it('writes the length beside the runway, upright and along it', () => {
    const [rw] = runwayDiagram([{ ...ENBR_17, length: 2990 }], 40)
    if (!rw) throw new Error('no runway')
    expect(rw.length.text).toBe('2,990 m')
    // Off the centreline, near the middle, turned along the runway (~172°) but upright.
    const midX = (rw.x1 + rw.x2) / 2
    const midY = (rw.y1 + rw.y2) / 2
    expect(Math.hypot(rw.length.x - midX, rw.length.y - midY)).toBeCloseTo(11, 0)
    expect(Math.abs(rw.length.angleDeg)).toBeLessThanOrEqual(90)
  })

  it('writes a parallel pair’s lengths on their outer sides', () => {
    const [west, east] = runwayDiagram([ENGM_WEST, ENGM_EAST], 40)
    if (!west || !east) throw new Error('no runways')
    expect(west.length.x).toBeLessThan(Math.min(west.x1, west.x2))
    expect(east.length.x).toBeGreaterThan(Math.max(east.x1, east.x2))
  })

  it('moves the length clear of a crossing runway', () => {
    const crossing: RunwayInput = { ...ENBR_17, direction: 80, designation: '08-26' }
    const [a, b] = runwayDiagram([ENBR_17, crossing], 40)
    if (!a || !b) throw new Error('no runways')
    // Not at the middle, where the other runway crosses.
    const midX = (a.x1 + a.x2) / 2
    const midY = (a.y1 + a.y2) / 2
    expect(Math.hypot(a.length.x - midX, a.length.y - midY)).toBeGreaterThan(12)
  })

  it('marks the runway end with the most headwind', () => {
    const [south] = runwayDiagram([ENBR_17], 40, { fromDeg: 170, kt: 12 })
    expect(south?.labels.map((l) => l.best)).toEqual([true, false])
    const [north] = runwayDiagram([ENBR_17], 40, { fromDeg: 350, kt: 12 })
    expect(north?.labels.map((l) => l.best)).toEqual([false, true])
  })

  it('marks both of a parallel pair', () => {
    const [west, east] = runwayDiagram([ENGM_WEST, ENGM_EAST], 40, { fromDeg: 190, kt: 10 })
    expect(west?.labels.map((l) => [l.text, l.best])).toEqual([
      ['01L', false],
      ['19R', true],
    ])
    expect(east?.labels.map((l) => [l.text, l.best])).toEqual([
      ['01R', false],
      ['19L', true],
    ])
  })

  it('marks none when calm, or for a pure crosswind', () => {
    expect(
      runwayDiagram([ENBR_17], 40, { fromDeg: 170, kt: 0.5 })[0]?.labels.some((l) => l.best),
    ).toBe(false)
    expect(
      runwayDiagram([ENBR_17], 40, { fromDeg: 82, kt: 15 })[0]?.labels.some((l) => l.best),
    ).toBe(false)
  })

  it("marks the flight plan's runway end", () => {
    const [west, east] = runwayDiagram([ENGM_WEST, ENGM_EAST], 40, undefined, '19R')
    expect(west?.labels.map((l) => l.planned)).toEqual([false, true])
    expect(east?.labels.map((l) => l.planned)).toEqual([false, false])
  })

  it('is empty without runways', () => {
    expect(runwayDiagram([], 40)).toEqual([])
  })
})

describe('runwayDiagram heading up', () => {
  it('turns the runways so the given bearing points up', () => {
    // Flying 172° toward Bergen's 17: runway 17 then lies straight up the screen.
    const [rw] = runwayDiagram([ENBR_17], 40, undefined, undefined, 172)
    if (!rw) throw new Error('no runway')
    expect(rw.x1).toBeCloseTo(0)
    expect(rw.y1).toBeCloseTo(40)
    expect(rw.y2).toBeCloseTo(-40)
  })
})

describe('runwayDiagram ILS frequencies', () => {
  it('writes the number over its frequency, as a block clear of the runway', () => {
    const [rw] = runwayDiagram([ENBR_17], 40, undefined, undefined, 0, { '17': '110.50' })
    if (!rw) throw new Error('no runway')
    const [north, south] = rw.labels
    // The frequency a line under the number, at the same x.
    expect(north.ils?.text).toBe('110.50')
    expect(north.ils?.x).toBeCloseTo(north.x)
    expect(north.ils?.y).toBeCloseTo(north.y + 12)
    // 17 is the north end: the whole block (24 px high) sits above it.
    expect((north.ils?.y ?? 0) + 6).toBeLessThan(rw.y1)
    expect(north.clearPx).toBeGreaterThan(24)
    expect(south.ils).toBeUndefined()
    expect(runwayIlsLabels(rw)).toEqual([{ key: '17', ...north.ils }])
  })

  it("clears a runway across the graphic by the block's width", () => {
    // Heading 082 at the top: Bergen's 172° runway lies nearly left-right.
    const [rw] = runwayDiagram([ENBR_17], 40, undefined, undefined, 82, { '17': '110.50' })
    if (!rw) throw new Error('no runway')
    const [north] = rw.labels
    // The block's near edge (half its ~37 px width) is still past the runway's end.
    const outward = Math.sign(rw.x1 - rw.x2)
    expect(outward * (north.x - rw.x1)).toBeGreaterThan(37 / 2)
  })

  it('draws the runways smaller to make room for the frequencies', () => {
    const plain = runwayDiagram([ENBR_17], 40)[0]
    const withIls = runwayDiagram([ENBR_17], 40, undefined, undefined, 0, { '35': '109.90' })[0]
    const len = (r: typeof plain) => (r ? Math.hypot(r.x2 - r.x1, r.y2 - r.y1) : 0)
    expect(len(plain)).toBeCloseTo(80)
    expect(len(withIls)).toBeCloseTo(2 * (40 - ILS_ROOM_PX))
  })
})
