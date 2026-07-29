export type ShiftSide = "left" | "right";

/**
 * Recognizes an alternating left/right Shift tap without swallowing or changing
 * either key. Using opposite sides makes accidental activation while typing
 * much less likely than a generic double-Shift gesture.
 */
export class ShiftGesture {
  private previous: { side: ShiftSide; releasedAt: number } | null = null;
  private blockedUntil = 0;

  constructor(
    private readonly intervalMs = 600,
    private readonly cooldownMs = 650,
  ) {}

  cancel() {
    this.previous = null;
  }

  release(side: ShiftSide, releasedAt = Date.now()): boolean {
    if (releasedAt < this.blockedUntil) return false;

    const prior = this.previous;
    this.previous = { side, releasedAt };

    if (!prior || prior.side === side || releasedAt - prior.releasedAt > this.intervalMs) {
      return false;
    }

    this.previous = null;
    this.blockedUntil = releasedAt + this.cooldownMs;
    return true;
  }
}
