// The airport's runways in the middle of the wind compass: drawn to scale at their true
// headings and real positions (parallel runways side by side), each end labelled, and the
// end with the most headwind marked. Pure.

/** A runway as the sim reports it (the fields used here). Lengths in metres. */
export interface RunwayInput {
  latitude: number
  longitude: number
  /** True heading of the primary end ('17' of '17-35'). */
  direction: number
  /** '17-35', '01-19'. */
  designation: string
  length: number
  /** SDK RunwayDesignatorChar: 0 none, 1 L, 2 R, 3 C, 4 W, 5 A, 6 B. */
  designatorCharPrimary: number
  designatorCharSecondary: number
}

export interface RunwayEndLabel {
  text: string
  /** Where the label goes, px from the compass centre (y down). */
  x: number
  y: number
  /** An end to land on: the most headwind (both of a parallel pair). */
  best: boolean
  /** The end the flight plan takes off from or lands on. */
  planned: boolean
  /** Its ILS / localizer frequency ('110.30'), on a line under the number; none without. */
  ils: { text: string; x: number; y: number } | undefined
  /** How far past the runway's end the label reaches, px: an approach line starts past it. */
  clearPx: number
}

/** The runway's length, written along it on one side, upright. */
export interface RunwayLengthLabel {
  /** '3,600 m'. */
  text: string
  /** The text's centre, px from the compass centre (y down). */
  x: number
  y: number
  /** The text's rotation, degrees clockwise: along the runway, never upside down. */
  angleDeg: number
}

export interface RunwayShape {
  key: string
  /** The runway's two ends, px from the compass centre (y down). */
  x1: number
  y1: number
  x2: number
  y2: number
  labels: readonly [RunwayEndLabel, RunwayEndLabel]
  length: RunwayLengthLabel
}

const DESIGNATOR_LETTERS = ['', 'L', 'R', 'C', 'W', 'A', 'B']
const RAD = Math.PI / 180
/** Labels sit this far past a runway's end, px. */
const LABEL_GAP_PX = 12
/** The length's text centre sits this far beside the runway's centreline, px. */
const LENGTH_GAP_PX = 11
/** Where along a runway its length may go (0 one end, 1 the other): the middle first. */
const LENGTH_SPOTS = [0.5, 0.35, 0.65, 0.25, 0.75]
/** With an ILS: the number and the frequency as a two-line block, line height px. */
const ILS_LINE_PX = 12
/** The block sits this far clear of the runway's end, px (whatever the runway's angle). */
const ILS_BLOCK_GAP_PX = 4
/** About how wide a monospaced text is, px: characters × font px × this. */
const CHAR_WIDTH = 0.62
const NUMBER_FONT_PX = 12
const ILS_FONT_PX = 10
/**
 * With ILS frequencies the runways are drawn this much smaller, and a runway end's extended
 * centreline starts this much further out past an end with one, px: room for the text.
 */
export const ILS_ROOM_PX = 14
/** Below this the wind picks no runway. */
const MIN_HEADWIND_KT = 1
/** Ends within this of the most headwind are as good (parallel runways). */
const SAME_HEADWIND_KT = 1

/** '17-35' with its designators → ['17L', '35R']. */
export function runwayEndNames(runway: RunwayInput): [string, string] {
  const [a = '', b = ''] = runway.designation.split('-')
  const letter = (code: number) => DESIGNATOR_LETTERS[code] ?? ''
  return [
    `${a.trim()}${letter(runway.designatorCharPrimary)}`,
    `${b.trim()}${letter(runway.designatorCharSecondary)}`,
  ]
}

/** 3600 → '3,600 m' (the sim's browser has no reliable toLocaleString). */
export function lengthText(metres: number): string {
  return `${String(Math.round(metres)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} m`
}

interface Segment {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** The distance from a point to a segment, px. */
function distanceToSegment(x: number, y: number, s: Segment): number {
  const dx = s.x2 - s.x1
  const dy = s.y2 - s.y1
  const len2 = dx * dx + dy * dy
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / len2)) : 0
  return Math.hypot(x - (s.x1 + t * dx), y - (s.y1 + t * dy))
}

/**
 * A runway end's number, just past the end; with an ILS, the number over its frequency as
 * one block, pushed out along the runway by the block's own size so it clears the runway
 * at any angle.
 */
function endLabel(
  name: string,
  ils: string | undefined,
  end: { x: number; y: number },
  /** Outward along the runway, unit vector. */
  ox: number,
  oy: number,
): Pick<RunwayEndLabel, 'text' | 'x' | 'y' | 'ils' | 'clearPx'> {
  if (!ils) {
    return {
      text: name,
      x: end.x + ox * LABEL_GAP_PX,
      y: end.y + oy * LABEL_GAP_PX,
      ils: undefined,
      clearPx: LABEL_GAP_PX + NUMBER_FONT_PX / 2,
    }
  }
  const w = Math.max(name.length * NUMBER_FONT_PX, ils.length * ILS_FONT_PX) * CHAR_WIDTH
  const h = 2 * ILS_LINE_PX
  // How far the block reaches from its centre along the runway.
  const reach = (Math.abs(ox) * w) / 2 + (Math.abs(oy) * h) / 2
  const d = ILS_BLOCK_GAP_PX + reach
  const cx = end.x + ox * d
  const cy = end.y + oy * d
  return {
    text: name,
    x: cx,
    y: cy - ILS_LINE_PX / 2,
    ils: { text: ils, x: cx, y: cy + ILS_LINE_PX / 2 },
    clearPx: d + reach,
  }
}

/**
 * Where a runway's length goes: beside it, on the side away from the middle of the layout
 * (outside a parallel pair), at the spot along it furthest from the other runways (clear
 * of a crossing one). Turned along the runway, kept upright.
 */
function lengthLabel(
  runway: Segment,
  others: readonly Segment[],
  metres: number,
): RunwayLengthLabel {
  const { x1, y1, x2, y2 } = runway
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const ux = (x2 - x1) / len
  const uy = (y2 - y1) / len
  // The side away from the layout's middle; a runway through it takes the (-uy, ux) side.
  const midX = (x1 + x2) / 2
  const midY = (y1 + y2) / 2
  const outward = -uy * midX + ux * midY
  const sides = Math.abs(outward) > 1 ? [Math.sign(outward), -Math.sign(outward)] : [1, -1]
  let best = { x: midX, y: midY, clearance: -1 }
  for (const t of LENGTH_SPOTS) {
    for (const side of sides) {
      const x = x1 + (x2 - x1) * t - uy * side * LENGTH_GAP_PX
      const y = y1 + (y2 - y1) * t + ux * side * LENGTH_GAP_PX
      // A spot is as good as the closest other runway is far (capped: far enough is enough).
      let clearance = LENGTH_GAP_PX * 3
      for (const o of others) clearance = Math.min(clearance, distanceToSegment(x, y, o))
      if (clearance > best.clearance + 0.5) best = { x, y, clearance }
    }
  }
  let angleDeg = (Math.atan2(uy, ux) * 180) / Math.PI
  if (angleDeg > 90) angleDeg -= 180
  if (angleDeg <= -90) angleDeg += 180
  return { text: lengthText(metres), x: best.x, y: best.y, angleDeg }
}

interface DiagramFrame {
  /** Each runway's ends in nm east / north of the first runway's centre. */
  ends: { r: RunwayInput; start: { e: number; n: number }; end: { e: number; n: number } }[]
  /** nm east / north of the first runway's centre → px from the compass centre, turned. */
  toPx: (p: { e: number; n: number }, upDeg: number) => { x: number; y: number }
  /** A position → nm east / north of the first runway's centre. */
  toNm: (p: { lat: number; lon: number }) => { e: number; n: number }
}

/**
 * Where the runway diagram draws: the layout centred and its furthest end scaled to the
 * radius (a little less with ILS frequencies to write). None without runways.
 */
function diagramFrame(
  runways: readonly RunwayInput[],
  radiusPx: number,
  ilsByEnd: Readonly<Record<string, string>>,
): DiagramFrame | undefined {
  if (runways.length === 0) return undefined
  const radius = Object.keys(ilsByEnd).length > 0 ? radiusPx - ILS_ROOM_PX : radiusPx
  const lat0 = runways[0]?.latitude ?? 0
  const lon0 = runways[0]?.longitude ?? 0
  const cosLat = Math.cos(lat0 * RAD)
  const toNm = (p: { lat: number; lon: number }) => ({
    e: (p.lon - lon0) * 60 * cosLat,
    n: (p.lat - lat0) * 60,
  })

  const ends = runways.map((r) => {
    const { e: east, n: north } = toNm({ lat: r.latitude, lon: r.longitude })
    const half = r.length / 1852 / 2
    const dx = Math.sin(r.direction * RAD) * half
    const dy = Math.cos(r.direction * RAD) * half
    // The primary number is painted where its direction starts: the far end of its heading.
    return { r, start: { e: east - dx, n: north - dy }, end: { e: east + dx, n: north + dy } }
  })

  // Centre the layout and scale its furthest end to the radius.
  // (No flatMap: the sim's browser doesn't have it.)
  const es: number[] = []
  const ns: number[] = []
  for (const x of ends) {
    es.push(x.start.e, x.end.e)
    ns.push(x.start.n, x.end.n)
  }
  const midE = (Math.min(...es) + Math.max(...es)) / 2
  const midN = (Math.min(...ns) + Math.max(...ns)) / 2
  let extent = 0
  for (const x of ends) {
    for (const p of [x.start, x.end]) extent = Math.max(extent, Math.hypot(p.e - midE, p.n - midN))
  }
  const scale = extent > 0 ? radius / extent : 0
  // Turned so the bearing upDeg points up (labels are placed after, so text stays upright).
  const toPx = (p: { e: number; n: number }, upDeg: number) => {
    const cosUp = Math.cos(upDeg * RAD)
    const sinUp = Math.sin(upDeg * RAD)
    const e = (p.e - midE) * scale
    const n = (p.n - midN) * scale
    return { x: e * cosUp - n * sinUp, y: -(n * cosUp + e * sinUp) }
  }
  return { ends, toPx, toNm }
}

/**
 * Positions drawn as the runway diagram draws its runways (same centre, scale and turn):
 * for the flight plan around an airport. None without runways.
 */
export function runwayDiagramProjection(
  runways: readonly RunwayInput[],
  radiusPx: number,
  upDeg = 0,
  ilsByEnd: Readonly<Record<string, string>> = {},
): ((p: { lat: number; lon: number }) => { x: number; y: number }) | undefined {
  const frame = diagramFrame(runways, radiusPx, ilsByEnd)
  return frame && ((p) => frame.toPx(frame.toNm(p), upDeg))
}

/**
 * The runways, fitted into `radiusPx` around the compass centre: positions and lengths to
 * scale (north up, or turned to upDeg), the layout centred. `wind` (where it blows from, knots) marks the
 * runway end with the most headwind; none when calm or unknown. `planned` marks the flight
 * plan's runway.
 */
export function runwayDiagram(
  runways: readonly RunwayInput[],
  radiusPx: number,
  wind?: { fromDeg: number; kt: number },
  /** The flight plan's runway end ('19R'), marked. */
  planned?: string,
  /** The bearing drawn at the top: 0 north up, the aircraft's heading when heading up. */
  upDeg = 0,
  /** ILS / localizer frequencies by runway end ('19R' → '110.30'), written at their ends. */
  ilsByEnd: Readonly<Record<string, string>> = {},
): RunwayShape[] {
  const frame = diagramFrame(runways, radiusPx, ilsByEnd)
  if (!frame) return []
  const { ends } = frame
  const px = (p: { e: number; n: number }) => frame.toPx(p, upDeg)

  // The ends with the most headwind (parallel runways share it): landing on heading h, the
  // headwind is the wind's component along it.
  const headwinds = ends.map(({ r }) =>
    [r.direction, r.direction + 180].map((heading) =>
      wind ? Math.cos((wind.fromDeg - heading) * RAD) * wind.kt : 0,
    ),
  )
  let most = 0
  for (const pair of headwinds) for (const h of pair) most = Math.max(most, h)
  const isBest = (i: number, end: 0 | 1) => {
    const headwind = headwinds[i]?.[end] ?? 0
    return most >= MIN_HEADWIND_KT && headwind >= most - SAME_HEADWIND_KT
  }

  const segments = ends.map(({ start, end }) => {
    const a = px(start)
    const b = px(end)
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
  })

  return ends.map(({ r, start, end }, i) => {
    const a = px(start)
    const b = px(end)
    const others = segments.filter((_, j) => j !== i)
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const ux = (b.x - a.x) / length
    const uy = (b.y - a.y) / length
    const [primary, secondary] = runwayEndNames(r)
    return {
      key: `${r.designation}-${i}`,
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      labels: [
        {
          ...endLabel(primary, ilsByEnd[primary], a, -ux, -uy),
          best: isBest(i, 0),
          planned: primary === planned,
        },
        {
          ...endLabel(secondary, ilsByEnd[secondary], b, ux, uy),
          best: isBest(i, 1),
          planned: secondary === planned,
        },
      ],
      length: lengthLabel({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, others, r.length),
    }
  })
}

/** A runway end's ILS frequency as drawn: keyed by the end's name. */
export interface RunwayIlsLabel {
  key: string
  text: string
  x: number
  y: number
}

/** The ILS frequencies written at a runway's ends (the ends that have one). */
export function runwayIlsLabels(runway: RunwayShape): RunwayIlsLabel[] {
  const shown: RunwayIlsLabel[] = []
  for (const l of runway.labels) if (l.ils) shown.push({ key: l.text, ...l.ils })
  return shown
}
