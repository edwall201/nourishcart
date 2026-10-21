// Horizontal intent must be clear so scrolling and button taps stay unaffected.
export function isRightSwipeIntent(dx: number, dy: number) {
  return dx > 24 && dx > Math.abs(dy) * 1.5
}

export function completesRightSwipe(dx: number, dy: number, vx: number) {
  return isRightSwipeIntent(dx, dy) && (dx >= 80 || (dx >= 40 && vx >= 0.5))
}
