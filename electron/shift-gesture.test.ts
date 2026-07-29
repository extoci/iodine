import { describe, expect, it } from "bun:test";
import { ShiftGesture } from "./shift-gesture.js";

describe("ShiftGesture", () => {
  it("accepts left then right and right then left", () => {
    const first = new ShiftGesture();
    expect(first.release("left", 1_000)).toBe(false);
    expect(first.release("right", 1_400)).toBe(true);

    const second = new ShiftGesture();
    expect(second.release("right", 1_000)).toBe(false);
    expect(second.release("left", 1_250)).toBe(true);
  });

  it("rejects the same side, slow sequences, and cancelled sequences", () => {
    const gesture = new ShiftGesture();
    expect(gesture.release("left", 1_000)).toBe(false);
    expect(gesture.release("left", 1_100)).toBe(false);
    expect(gesture.release("right", 1_800)).toBe(false);
    gesture.cancel();
    expect(gesture.release("left", 1_900)).toBe(false);
  });

  it("applies a cooldown after activation", () => {
    const gesture = new ShiftGesture();
    gesture.release("left", 1_000);
    expect(gesture.release("right", 1_100)).toBe(true);
    expect(gesture.release("left", 1_200)).toBe(false);
  });
});
