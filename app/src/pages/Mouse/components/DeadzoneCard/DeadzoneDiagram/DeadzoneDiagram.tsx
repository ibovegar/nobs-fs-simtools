import { useElementSize, useTheme } from '@nobs/ui'
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useRef,
} from 'react'
import { type DeadzoneDiagramModel, DIAGRAM_C, DIAGRAM_SIZE, DISC_R } from '~/pages/Mouse/domain'
import styles from './DeadzoneDiagram.module.css'

/** Shown as wide as the card, up to this (px at UI scale 1). */
const MAX_PX = 360
/** Down from a label's centre to its baseline (the sim's browser may not centre text). */
const BASELINE = 3.5

const supportsPointerEvents = typeof window !== 'undefined' && 'PointerEvent' in window

interface DeadzoneDiagramProps {
  model: DeadzoneDiagramModel
  /** A press or drag at (x, y) in drawing units: the ring follows it. */
  onDrag: (x: number, y: number) => void
  /** The press ended: keep the ring where it is. */
  onDragEnd: () => void
}

/**
 * The circle diagram: the mouse's movement around the deadzone's centre, to scale (the
 * disc's edge is the model's range in px). The pink ring is the deadzone; press anywhere and
 * drag to change its radius (the laser pointer or the mouse). Dashed: the vibration peak. Dots:
 * the last 0.7 s, grey held back, pink passed.
 */
export function DeadzoneDiagram(props: DeadzoneDiagramProps) {
  const { model, onDrag, onDragEnd } = props
  const { scale } = useTheme()
  const frameRef = useRef<HTMLDivElement>(null)
  const width = useElementSize(frameRef).width
  const size = Math.min(width, MAX_PX * scale)
  /** The drawing's place on screen, read once when a press starts (no layout reads while dragging). */
  const origin = useRef({ left: 0, top: 0, unitsPerPx: 1 })

  const begin = (target: Element, clientX: number, clientY: number) => {
    const rect = target.getBoundingClientRect()
    origin.current = { left: rect.left, top: rect.top, unitsPerPx: DIAGRAM_SIZE / rect.width }
    drag(clientX, clientY)
  }
  const drag = (clientX: number, clientY: number) => {
    const o = origin.current
    onDrag((clientX - o.left) * o.unitsPerPx, (clientY - o.top) * o.unitsPerPx)
  }

  const handlers = supportsPointerEvents
    ? {
        onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          begin(e.currentTarget, e.clientX, e.clientY)
        },
        onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e.clientX, e.clientY)
        },
        onPointerUp: onDragEnd,
        onPointerCancel: onDragEnd,
      }
    : {
        onMouseDown: (e: ReactMouseEvent<SVGSVGElement>) => {
          begin(e.currentTarget, e.clientX, e.clientY)
          const onMove = (ev: MouseEvent) => drag(ev.clientX, ev.clientY)
          const onUp = () => {
            onDragEnd()
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseup', onUp)
          }
          window.addEventListener('mousemove', onMove)
          window.addEventListener('mouseup', onUp)
        },
      }

  const peak = model.peakR !== undefined && (
    <circle className={styles.peak} cx={DIAGRAM_C} cy={DIAGRAM_C} r={model.peakR} />
  )

  return (
    <div ref={frameRef} className={styles.frame} data-no-drag-scroll>
      <svg
        className={styles.svg}
        width={size}
        height={size}
        viewBox={`0 0 ${DIAGRAM_SIZE} ${DIAGRAM_SIZE}`}
        role="img"
        aria-label={`Deadzone ${model.label}: press and drag to change it`}
        {...handlers}
      >
        <circle className={styles.disc} cx={DIAGRAM_C} cy={DIAGRAM_C} r={DISC_R} />
        {model.grid.map((ring) => (
          <circle
            key={ring.label}
            className={styles.grid}
            cx={DIAGRAM_C}
            cy={DIAGRAM_C}
            r={ring.r}
          />
        ))}
        <line
          className={styles.grid}
          x1={DIAGRAM_C - DISC_R}
          y1={DIAGRAM_C}
          x2={DIAGRAM_C + DISC_R}
          y2={DIAGRAM_C}
        />
        <line
          className={styles.grid}
          x1={DIAGRAM_C}
          y1={DIAGRAM_C - DISC_R}
          x2={DIAGRAM_C}
          y2={DIAGRAM_C + DISC_R}
        />
        {model.grid.map((ring) => (
          <text
            key={ring.label}
            className={styles.gridLabel}
            x={DIAGRAM_C + 3}
            y={DIAGRAM_C - ring.r - 2}
          >
            {ring.label}
          </text>
        ))}
        <circle className={styles.zone} cx={DIAGRAM_C} cy={DIAGRAM_C} r={model.ringR} />
        {model.nowR !== undefined && (
          <circle className={styles.zoneNow} cx={DIAGRAM_C} cy={DIAGRAM_C} r={model.nowR} />
        )}
        {peak}
        {model.dots.map((dot, i) => (
          <circle
            // The trail is redrawn whole on every answer; its order is its identity.
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            key={i}
            className={dot.passed ? styles.dotPassed : styles.dotHeld}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            opacity={dot.opacity}
          />
        ))}
        <circle className={styles.handle} cx={model.handle.x} cy={model.handle.y} r={5} />
        <text className={styles.label} x={DIAGRAM_C} y={model.labelY + BASELINE}>
          {model.label}
        </text>
      </svg>
    </div>
  )
}
