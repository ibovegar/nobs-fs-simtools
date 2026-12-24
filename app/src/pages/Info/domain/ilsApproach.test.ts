import { describe, expect, it } from 'vitest'
import { greatCircleNm } from '~/flightPlan/domain'
import {
  aroundAircraft,
  autoRangeNm,
  clipToCircle,
  planRangeNm,
  rangeChoice,
  rangeLabelDeg,
  rangeMenu,
  rangeRing,
  runwayApproach,
  thresholdOf,
} from './ilsApproach'
import type { LandingEnd } from './ilsFrequencies'

// A north-south runway, 3704 m (2 nm) long, centred at 60° N 10° E; landing on 36 (north).
const RUNWAY_36: LandingEnd = {
  name: '36',
  headingDeg: 0,
  kind: 'ILS',
  frequency: '110.30',
  runway: {
    latitude: 60,
    longitude: 10,
    direction: 180,
    designation: '18-36',
    length: 3704,
    designatorCharPrimary: 0,
    designatorCharSecondary: 0,
  },
}
const R = 120
/** n nautical miles north of the runway's centre. */
const north = (nm: number) => ({ lat: 60 + nm / 60, lon: 10 })
/** Around an aircraft n nm north of the runway's centre, at a range (north up). */
const around = (nm: number, rangeNm: number, upDeg = 0) =>
  aroundAircraft(north(nm), R / rangeNm, upDeg)

describe('clipToCircle', () => {
  it('keeps the part inside the circle', () => {
    expect(clipToCircle({ x: 0, y: 0 }, { x: 20, y: 0 }, 10)).toEqual({
      x1: 0,
      y1: 0,
      x2: 10,
      y2: 0,
    })
    expect(clipToCircle({ x: -20, y: 5 }, { x: 20, y: 5 }, 4)).toBeUndefined()
  })
})

describe('thresholdOf / flatDistanceNm', () => {
  it('puts the threshold half the runway back from the centre', () => {
    const t = thresholdOf(RUNWAY_36)
    expect(greatCircleNm(north(0), t)).toBeCloseTo(1)
    expect(t.lat).toBeLessThan(60)
  })
})

describe('autoRangeNm / rangeRing', () => {
  it('fits the first distance given, else the next', () => {
    expect(autoRangeNm(2, 30)).toBe(5)
    expect(autoRangeNm(8, undefined)).toBe(10)
    expect(autoRangeNm(60, 15)).toBe(20)
    // A runway only up to 40 nm; the next fix up to 320 nm.
    expect(autoRangeNm(60, undefined)).toBeUndefined()
    expect(autoRangeNm(undefined, 60)).toBe(80)
    expect(autoRangeNm(undefined, 400)).toBeUndefined()
  })

  it('names the range and its half, and sizes the aircraft', () => {
    expect(rangeRing(5)).toMatchObject({ rangeText: '5 nm', halfRangeText: '2.5 nm' })
    expect(rangeRing(5).aircraftScale).toBeGreaterThan(rangeRing(10).aircraftScale)
    expect(rangeRing(40).aircraftScale).toBeLessThan(rangeRing(10).aircraftScale)
  })
})

describe('runwayApproach', () => {
  it('draws the runway and the course out from the threshold, north up', () => {
    // 5 nm south of the centre: 4 nm before the threshold, at a 5 nm range (24 px a nm).
    const shape = runwayApproach(around(-5, 5), RUNWAY_36, R, false)
    expect(shape.inRange).toBe(true)
    expect(shape.kind).toBe('ils')
    expect(shape.runway?.x1).toBeCloseTo(0)
    expect(shape.runway?.y1).toBeCloseTo(-96, 0)
    expect(shape.runway?.y2).toBeLessThan(shape.runway?.y1 ?? 0)
    // The course runs from the threshold south through the aircraft, cut at the ring.
    expect(shape.course?.y1).toBeCloseTo(-96, 0)
    expect(shape.course?.y2).toBeCloseTo(R, 0)
  })

  it("names the course's kind: the plan's ILS, another ILS, or a plain runway", () => {
    expect(runwayApproach(around(-5, 5), RUNWAY_36, R, true).kind).toBe('plan')
    const plain: LandingEnd = { ...RUNWAY_36, kind: 'none', frequency: '' }
    expect(runwayApproach(around(-5, 5), plain, R, true).kind).toBe('plain')
  })

  it('turns with the heading', () => {
    // Heading 090 at the top: north (the runway) is now on the left.
    const shape = runwayApproach(around(-12, 20, 90), RUNWAY_36, R, false)
    expect(shape.runway?.x1).toBeLessThan(0)
    expect(Math.abs(shape.runway?.y1 ?? 99)).toBeLessThan(1)
  })

  it('out of range: the runway left out, no label', () => {
    const shape = runwayApproach(around(-30, 10), RUNWAY_36, R, false, ['ENGM'])
    expect(shape.inRange).toBe(false)
    expect(shape.runway).toBeUndefined()
    expect(shape.label).toEqual([])
  })

  it('zooms in: at 5 nm the same runway is drawn twice as large as at 10', () => {
    const five = runwayApproach(around(-5, 5), RUNWAY_36, R, false)
    const ten = runwayApproach(around(-5, 10), RUNWAY_36, R, false)
    expect(five.runway?.y1).toBeCloseTo(2 * (ten.runway?.y1 ?? 0))
  })
})

describe('the airport label beside the runway', () => {
  const lines = ['ENGM', '047°', '4.0 nm']

  it('writes the lines as a block past the far end, clear of the runway', () => {
    // 2 nm south of the centre, north up, 10 nm range: the runway runs up the screen.
    const shape = runwayApproach(around(-2, 10), RUNWAY_36, R, false, lines)
    if (!shape.runway) throw new Error('no runway')
    expect(shape.label.map((l) => l.text)).toEqual(lines)
    // All above the far end (y up is negative), one line apart.
    const farY = Math.min(shape.runway.y1, shape.runway.y2)
    for (const l of shape.label) expect(l.y + 6).toBeLessThan(farY)
    expect((shape.label[1]?.y ?? 0) - (shape.label[0]?.y ?? 0)).toBeCloseTo(12)
  })

  it('goes to the side when past the far end would leave the ring', () => {
    // At 5 nm range the far end is near the top of the ring: no room above it.
    const shape = runwayApproach(around(-3.2, 5), RUNWAY_36, R, false, lines)
    if (!shape.runway) throw new Error('no runway')
    expect(shape.label).toHaveLength(3)
    const farY = Math.min(shape.runway.y1, shape.runway.y2)
    expect(shape.label[0]?.y).toBeGreaterThan(farY)
  })
})

describe('rangeMenu', () => {
  it('names the range on the button and selects it in the menu', () => {
    const menu = rangeMenu(10)
    expect(menu.buttonText).toBe('Range: 10 nm')
    expect(menu.options.map((o) => o.label)).toEqual([
      'Auto',
      '5 nm',
      '10 nm',
      '20 nm',
      '40 nm',
      '80 nm',
      '160 nm',
      '320 nm',
    ])
    expect(menu.options.filter((o) => o.selected).map((o) => o.value)).toEqual([10])
    expect(rangeMenu('auto').buttonText).toBe('Range: Auto')
    // Whole plan only with a flight plan shown.
    expect(rangeMenu('plan', true).buttonText).toBe('Range: Whole plan')
    expect(rangeMenu('auto', true).options[1]?.label).toBe('Whole plan')
    expect(rangeMenu('auto', false).options.some((o) => o.value === 'plan')).toBe(false)
    // In short rows, so the menu needs no scrolling.
    expect(rangeMenu('auto', true).rows.map((row) => row.map((o) => o.label))).toEqual([
      ['Auto', 'Whole plan'],
      ['5 nm', '10 nm', '20 nm', '40 nm'],
      ['80 nm', '160 nm', '320 nm'],
    ])
  })

  it('reads a saved range back, anything else as Auto', () => {
    expect(rangeChoice(20)).toBe(20)
    expect(rangeChoice(320)).toBe(320)
    expect(rangeChoice('plan')).toBe('plan')
    expect(rangeChoice(15)).toBe('auto')
    expect(rangeChoice(undefined)).toBe('auto')
  })
})

describe('rangeLabelDeg', () => {
  it('takes the lower right, unless the marker or the wind is there', () => {
    expect(rangeLabelDeg(undefined, undefined)).toBe(140)
    expect(rangeLabelDeg(47, 250)).toBe(140)
    expect(rangeLabelDeg(135, undefined)).toBe(220)
    expect(rangeLabelDeg(undefined, 150)).toBe(220)
  })
})

describe('planRangeNm', () => {
  it('fits the farthest fix well inside the ring, rounded up to a round number', () => {
    // 170 nm / 0.85 = 200 nm; 30 → 35.3 → 40; 300 → 352.9 → 400; 1000 → 1176.5 → 1200.
    expect(planRangeNm(170)).toBe(200)
    expect(planRangeNm(30)).toBe(40)
    expect(planRangeNm(300)).toBe(400)
    expect(planRangeNm(1000)).toBe(1200)
    expect(planRangeNm(0)).toBe(10)
  })

  it('sizes the aircraft as the next menu range up', () => {
    expect(rangeRing(200).aircraftScale).toBe(rangeRing(320).aircraftScale)
    expect(rangeRing(30).aircraftScale).toBe(rangeRing(40).aircraftScale)
  })
})
