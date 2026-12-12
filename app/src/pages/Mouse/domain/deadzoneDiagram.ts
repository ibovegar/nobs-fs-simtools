// The circle diagram's geometry, in drawing units (the SVG's viewBox): the mouse's movement
// around the deadzone's centre, to scale. The disc's edge is `rangePx` of movement, so the
// ring's radius is proportional to the deadzone: a bigger ring filters more.
// Same drawing as the CursorCloak app's window (src/Ui/DeadzoneView.cs there).

import type { TrailPoint } from './cursorCloak'

/** The drawing's size and the disc in it. */
export const DIAGRAM_SIZE = 260
export const DIAGRAM_C = DIAGRAM_SIZE / 2
export const DISC_R = 120
/** A trail point this old has faded out. */
export const TRAIL_MS = 700
/** Scale rings every this many px of movement. */
const GRID_STEP_PX = 10
/** The radius label: its distance from the ring to its centre, and half its height. */
const LABEL_GAP = 16
const LABEL_HALF_H = 8

/** Under the ring; inside it, above its bottom, when under it would leave the drawing. */
function labelCentre(ringR: number): number {
  const below = DIAGRAM_C + ringR + LABEL_GAP
  return below + LABEL_HALF_H <= DIAGRAM_SIZE ? below : DIAGRAM_C + ringR - LABEL_GAP
}

export interface DiagramDot {
  x: number
  y: number
  r: number
  /** The movement moved the cursor (else it was held back). */
  passed: boolean
  opacity: number
}

export interface DiagramGridRing {
  r: number
  label: string
}

export interface DeadzoneDiagramModel {
  /** The deadzone ring's radius, drawing units. */
  ringR: number
  /** The ring's handle (bottom right, on the ring). */
  handle: { x: number; y: number }
  /** The ring in use now when it has grown in turbulence (drawing units), else undefined. */
  nowR: number | undefined
  /** The vibration peak's dashed ring; undefined when nothing shook. */
  peakR: number | undefined
  grid: DiagramGridRing[]
  /** Oldest first; the last is the newest, drawn larger. */
  dots: DiagramDot[]
  /** The radius as text, under the ring (inside it, above its bottom, when that would be cut off). */
  label: string
  /** The label's centre. */
  labelY: number
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Where a point is drawn: to scale, or on the edge when it is past it. */
function onDisc(x: number, y: number, unitsPerPx: number) {
  const dx = x * unitsPerPx
  const dy = y * unitsPerPx
  const d = Math.sqrt(dx * dx + dy * dy)
  const k = d > DISC_R ? DISC_R / d : 1
  return { x: DIAGRAM_C + dx * k, y: DIAGRAM_C + dy * k }
}

export function deadzoneDiagram(
  radiusPx: number,
  vibrationPx: number,
  trail: readonly TrailPoint[],
  rangePx: number,
  /** The ring in use now (grown in turbulence); drawn when wider than radiusPx. */
  radiusNowPx: number = radiusPx,
): DeadzoneDiagramModel {
  const unitsPerPx = DISC_R / Math.max(1, rangePx)
  const ringR = clamp(radiusPx, 0, rangePx) * unitsPerPx
  const grown = radiusNowPx > radiusPx
  const nowR = grown ? clamp(radiusNowPx, 0, rangePx) * unitsPerPx : undefined
  const grid: DiagramGridRing[] = []
  for (let px = GRID_STEP_PX; px < rangePx; px += GRID_STEP_PX) {
    grid.push({ r: px * unitsPerPx, label: String(px) })
  }
  const dots = trail.map((p, i) => {
    const at = onDisc(p.x, p.y, unitsPerPx)
    const newest = i === trail.length - 1
    const fade = 1 - Math.min(1, p.ageMs / TRAIL_MS)
    return {
      x: at.x,
      y: at.y,
      r: newest ? 4.5 : 2.2,
      passed: p.passed,
      opacity: newest ? 1 : 0.15 + 0.7 * fade,
    }
  })
  return {
    ringR,
    handle: { x: DIAGRAM_C + ringR * Math.SQRT1_2, y: DIAGRAM_C + ringR * Math.SQRT1_2 },
    peakR: vibrationPx > 0.2 ? Math.min(rangePx, vibrationPx) * unitsPerPx : undefined,
    grid,
    dots,
    nowR,
    label: grown
      ? `${Math.round(radiusPx)} → ${Math.round(radiusNowPx)} px`
      : `${Math.round(radiusPx)} px`,
    labelY: labelCentre(nowR ?? ringR),
  }
}

/**
 * The radius for a tap or drag at (x, y) in drawing units: its distance from the centre, in px
 * of movement, whole, within the limits.
 */
export function radiusAtPoint(
  x: number,
  y: number,
  rangePx: number,
  radiusMin: number,
  radiusMax: number,
): number {
  const dx = x - DIAGRAM_C
  const dy = y - DIAGRAM_C
  const px = (Math.sqrt(dx * dx + dy * dy) / DISC_R) * rangePx
  return clamp(Math.round(px), radiusMin, radiusMax)
}
