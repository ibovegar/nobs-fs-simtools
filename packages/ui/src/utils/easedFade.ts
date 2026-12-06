/** A gradient stop: where along the gradient (0–1) and how opaque. */
export interface FadeStop {
  offset: number
  opacity: number
}

/**
 * A smooth fade from `startOpacity` to `endOpacity` between offsets `from` and `to` (flat
 * before and after), as `count` stops along a smoothstep: eased at both ends, so the
 * gradient has no visible corner or band.
 */
export function easedFade(
  startOpacity: number,
  endOpacity: number,
  from: number,
  to: number,
  count = 11,
): FadeStop[] {
  return Array.from({ length: count }, (_, i) => {
    const offset = i / (count - 1)
    const t = Math.min(1, Math.max(0, (offset - from) / (to - from)))
    const eased = t * t * (3 - 2 * t)
    const opacity = startOpacity + (endOpacity - startOpacity) * eased
    return { offset, opacity: Math.round(opacity * 1000) / 1000 }
  })
}
