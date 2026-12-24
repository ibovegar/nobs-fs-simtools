import { describe, expect, it } from 'vitest'
import { describeRoute } from './route'
import { parseSimbrief, simbriefRunway, simbriefUrl } from './simbrief'

/** A SimBrief OFP in its JSON feed's shape (the fields read; values are strings). */
const OFP = {
  fetch: { userid: '123456', status: 'Success' },
  general: { initial_altitude: '35000' },
  origin: { icao_code: 'ENGM', plan_rwy: '01L' },
  destination: { icao_code: 'ENBR', plan_rwy: '17' },
  navlog: {
    fix: [
      {
        ident: 'GM401',
        type: 'wpt',
        pos_lat: '60.30',
        pos_long: '11.05',
        via_airway: 'GM2A',
        is_sid_star: '1',
      },
      {
        ident: 'TOC',
        type: 'ltlg',
        pos_lat: '60.40',
        pos_long: '10.80',
        via_airway: 'T305',
        is_sid_star: '0',
      },
      {
        ident: 'OKSAT',
        type: 'wpt',
        pos_lat: '60.50',
        pos_long: '9.00',
        via_airway: 'T305',
        is_sid_star: '0',
      },
      {
        ident: 'BEPAN',
        type: 'wpt',
        pos_lat: '60.40',
        pos_long: '6.00',
        via_airway: 'DCT',
        is_sid_star: '0',
      },
      {
        ident: 'ENBR',
        type: 'apt',
        pos_lat: '60.29',
        pos_long: '5.22',
        via_airway: 'DCT',
        is_sid_star: '0',
      },
    ],
  },
}

describe('parseSimbrief', () => {
  it('reads the airports, runways, cruise and the fixes as positions', () => {
    const result = parseSimbrief(OFP)
    if (!result.ok) throw new Error(result.error)
    const { plan } = result
    expect(plan.departureAirport.ident).toBe('ENGM')
    expect(plan.destinationAirport.ident).toBe('ENBR')
    expect(plan.departureRunway).toEqual({ number: '01', designator: 'L' })
    expect(plan.destinationRunway).toEqual({ number: '17', designator: '' })
    expect(plan.cruiseAltitude).toEqual({ altitude: 35000, isFlightLevel: false })
    // TOC and the destination airport left out; positions as numbers, airways kept.
    expect(plan.enroute.map((l) => l.fixIcao.ident)).toEqual(['GM401', 'OKSAT', 'BEPAN'])
    expect(plan.enroute[1]).toMatchObject({ hasLatLon: true, lat: 60.5, lon: 9, via: 'T305' })
    // A SID fix and a direct leg have no airway.
    expect(plan.enroute[0]?.via).toBe('')
    expect(plan.enroute[2]?.via).toBe('')
    // No procedures looked up by name.
    expect([plan.departure, plan.arrival, plan.approach.type]).toEqual(['', '', ''])
    expect(describeRoute(plan, 'simbrief').title).toBe('ENGM 01L → ENBR 17 · SimBrief')
  })

  it('takes a single fix given as an object, and no navlog (a direct route)', () => {
    const one = parseSimbrief({ ...OFP, navlog: { fix: OFP.navlog.fix[2] } })
    expect(one.ok && one.plan.enroute.map((l) => l.fixIcao.ident)).toEqual(['OKSAT'])
    const direct = parseSimbrief({ ...OFP, navlog: undefined })
    expect(direct.ok && direct.plan.enroute).toEqual([])
  })

  it("passes on SimBrief's error, and an answer without airports", () => {
    expect(parseSimbrief({ fetch: { status: 'Error: Unknown UserID' } })).toEqual({
      ok: false,
      error: 'Error: Unknown UserID',
    })
    expect(parseSimbrief({}).ok).toBe(false)
    expect(parseSimbrief('not json').ok).toBe(false)
  })
})

describe('simbriefRunway / simbriefUrl', () => {
  it('splits a runway name, empty when none', () => {
    expect(simbriefRunway('09R')).toEqual({ number: '09', designator: 'R' })
    expect(simbriefRunway('')).toEqual({ number: '', designator: '' })
  })

  it("asks SimBrief's JSON feed by Pilot ID", () => {
    expect(simbriefUrl('123456')).toBe(
      'https://www.simbrief.com/api/xml.fetcher.php?userid=123456&json=1',
    )
  })
})
