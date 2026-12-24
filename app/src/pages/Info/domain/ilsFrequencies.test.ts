import { describe, expect, it } from 'vitest'
import { type IlsRunwayInput, ilsFrequencyByEnd, landingRunwayEnd } from './ilsFrequencies'

// Gardermoen's western runway, 01L / 19R, with an ILS at both ends.
const WEST: IlsRunwayInput = {
  latitude: 60.1934,
  longitude: 11.0731,
  direction: 14,
  designation: '01-19',
  length: 3600,
  designatorCharPrimary: 1,
  designatorCharSecondary: 2,
  primaryILSFrequency: {
    freqMHz: 111.3,
    hasGlideslope: true,
  },
  secondaryILSFrequency: {
    freqMHz: 110.299_999,
    hasGlideslope: true,
  },
}

// A runway with a localizer at one end and nothing at the other (frequency 0).
const LOC_ONLY: IlsRunwayInput = {
  ...WEST,
  designation: '09-27',
  designatorCharPrimary: 0,
  designatorCharSecondary: 0,
  primaryILSFrequency: { freqMHz: 0 },
  secondaryILSFrequency: {
    freqMHz: 110.3,
    hasGlideslope: false,
  },
}

describe('ilsFrequencyByEnd', () => {
  it('maps each end with an ILS or localizer to its frequency', () => {
    expect(ilsFrequencyByEnd([WEST, LOC_ONLY])).toEqual({
      '01L': '111.30',
      '19R': '110.30',
      '27': '110.30',
    })
  })
})

const line = (...args: Parameters<typeof landingRunwayEnd>) => {
  const end = landingRunwayEnd(...args)
  return end ? `${end.kind} ${end.name} ${end.frequency}`.trim() : ''
}

describe('landingRunwayEnd', () => {
  it("takes the flight plan's runway end first", () => {
    expect(line([WEST], '01L', 190)).toBe('ILS 01L 111.30')
  })

  it('else the end with the most headwind', () => {
    expect(line([WEST], undefined, 190)).toBe('ILS 19R 110.30')
    expect(line([WEST], '09', 20)).toBe('ILS 01L 111.30')
  })

  it('names a localizer as LOC; without a wind, only a single one is picked', () => {
    expect(line([LOC_ONLY], undefined, undefined)).toBe('LOC 27 110.30')
    // Two ILS ends and no wind: the longest runway's first end.
    expect(line([WEST], undefined, undefined)).toBe('ILS 01L 111.30')
    expect(line([], '19R', 190)).toBe('')
  })
})

describe('landingRunwayEnd without an ILS', () => {
  const PLAIN: IlsRunwayInput = {
    ...WEST,
    designation: '12-30',
    direction: 124,
    length: 2443,
    primaryILSFrequency: undefined,
    secondaryILSFrequency: undefined,
  }

  it('still picks a runway end to draw: into the wind, else the longest', () => {
    expect(line([PLAIN], undefined, 300)).toBe('none 30R')
    expect(line([PLAIN], undefined, undefined)).toBe('none 12L')
  })

  it("prefers an ILS end into the wind over a plain one; the plan's end over both", () => {
    expect(line([PLAIN, WEST], undefined, 190)).toBe('ILS 19R 110.30')
    expect(line([PLAIN, WEST], '30R', 190)).toBe('none 30R')
  })
})
