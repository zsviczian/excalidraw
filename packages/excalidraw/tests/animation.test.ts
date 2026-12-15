import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AnimationController } from "../renderer/animation";

const FIRST_KEY = "animation-test-first";
const SECOND_KEY = "animation-test-second";

describe("AnimationController", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.EXCALIDRAW_THROTTLE_RENDER = false;
  });

  afterEach(() => {
    AnimationController.cancel(FIRST_KEY);
    AnimationController.cancel(SECOND_KEY);
    window.EXCALIDRAW_THROTTLE_RENDER = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks(); // zsviczian -- restore window schedulers used by cross-document tests
  });

  it("shares one frame per window even with render throttling disabled", () => {
    let paint!: FrameRequestCallback;
    const scheduler = {
      requestAnimationFrame: vi.fn((callback: FrameRequestCallback) => {
        paint = callback;
        return 0;
      }),
      cancelAnimationFrame: vi.fn(),
      setTimeout: vi.fn(),
      clearTimeout: vi.fn(),
    };
    const animate = vi.fn(() => ({}));
    AnimationController.start(FIRST_KEY, animate, scheduler);
    AnimationController.start(SECOND_KEY, animate, scheduler);
    expect(animate).toHaveBeenCalledTimes(2);
    expect(scheduler.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(scheduler.setTimeout).not.toHaveBeenCalled();

    paint(10);
    paint(26);
    expect(animate).toHaveBeenCalledTimes(6);
    expect(animate).toHaveBeenLastCalledWith({ deltaTime: 16, state: {} });
    expect(scheduler.requestAnimationFrame).toHaveBeenCalledTimes(3);

    AnimationController.cancel(FIRST_KEY);
    expect(scheduler.cancelAnimationFrame).not.toHaveBeenCalled();
    AnimationController.cancel(SECOND_KEY);
    expect(scheduler.cancelAnimationFrame).toHaveBeenCalledWith(0);
  });

  it("starts a new animation after the previous last animation was cancelled", async () => {
    let firstFrames = 0;
    AnimationController.start(FIRST_KEY, () => {
      firstFrames++;
      return { keep: true };
    });

    expect(firstFrames).toBe(1);

    AnimationController.cancel(FIRST_KEY);
    await vi.runOnlyPendingTimersAsync();

    let secondFrames = 0;
    AnimationController.start(SECOND_KEY, () => {
      secondFrames++;
      return secondFrames === 1 ? { keep: true } : null;
    });

    expect(secondFrames).toBe(1);

    await vi.runOnlyPendingTimersAsync();

    expect(secondFrames).toBe(2);
    expect(AnimationController.running(SECOND_KEY)).toBe(false);
  });

  it("cancels a frame scheduled during a tick if no animations remain", async () => {
    let firstFrames = 0;
    let secondFrames = 0;

    AnimationController.start(FIRST_KEY, ({ state }) => {
      if (!state) {
        return { keep: true };
      }

      firstFrames++;

      AnimationController.start(SECOND_KEY, () => {
        secondFrames++;
        return { keep: true };
      });
      AnimationController.cancel(SECOND_KEY);

      return null;
    });

    await vi.runOnlyPendingTimersAsync();

    expect(firstFrames).toBe(1);
    expect(secondFrames).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not resurrect an animation cancelled during its initial callback", () => {
    let frames = 0;

    AnimationController.start(FIRST_KEY, () => {
      frames++;
      AnimationController.cancel(FIRST_KEY);
      return { keep: true };
    });

    expect(frames).toBe(1);
    expect(AnimationController.running(FIRST_KEY)).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cleans up the registration when the initial callback throws", () => {
    expect(() =>
      AnimationController.start(FIRST_KEY, () => {
        throw new Error("initial frame failed");
      }),
    ).toThrow("initial frame failed");

    expect(AnimationController.running(FIRST_KEY)).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("preserves a same-key replacement started during the initial callback", async () => {
    let originalFrames = 0;
    let replacementFrames = 0;

    const replacement = ({ state }: { state?: { keep: true } }) => {
      replacementFrames++;
      return state ? null : { keep: true as const };
    };

    AnimationController.start(FIRST_KEY, () => {
      originalFrames++;
      AnimationController.cancel(FIRST_KEY);
      AnimationController.start(FIRST_KEY, replacement);
      return { keep: true };
    });

    expect(originalFrames).toBe(1);
    expect(replacementFrames).toBe(1);
    expect(AnimationController.running(FIRST_KEY)).toBe(true);

    await vi.runOnlyPendingTimersAsync();

    expect(originalFrames).toBe(1);
    expect(replacementFrames).toBe(2);
    expect(AnimationController.running(FIRST_KEY)).toBe(false);
  });

  it("does not let a completed callback delete its same-key replacement", async () => {
    // tests for this unwanted case:
    //
    // 1. The original animation’s scheduled callback begins.
    // 2. Before it returns, application code cancels it and starts
    //    a replacement using the same key.
    // 3. The original callback returns null.
    // 4. Previously, tick() then called delete(key), accidentally deleting
    //    the replacement.

    let originalFrames = 0;
    let replacementFrames = 0;

    const replacement = ({ state }: { state?: { keep: true } }) => {
      replacementFrames++;
      return state ? null : { keep: true as const };
    };

    AnimationController.start(FIRST_KEY, ({ state }) => {
      if (!state) {
        return { keep: true };
      }

      originalFrames++;
      AnimationController.cancel(FIRST_KEY);
      AnimationController.start(FIRST_KEY, replacement);
      return null;
    });

    await vi.runOnlyPendingTimersAsync();

    expect(originalFrames).toBe(1);
    expect(replacementFrames).toBe(1);
    expect(AnimationController.running(FIRST_KEY)).toBe(true);

    await vi.runOnlyPendingTimersAsync();

    expect(originalFrames).toBe(1);
    expect(replacementFrames).toBe(2);
    expect(AnimationController.running(FIRST_KEY)).toBe(false);
  });

  // zsviczian -- protect popout animations from an occluded main-window frame queue
  it("advances an animation on its supplied window while the main frame is stalled", () => {
    window.EXCALIDRAW_THROTTLE_RENDER = true;

    let mainFrame: FrameRequestCallback | undefined;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      mainFrame = callback;
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    let popoutFrame: FrameRequestCallback | undefined;
    const popoutWindow = {
      requestAnimationFrame: vi.fn((callback: FrameRequestCallback) => {
        popoutFrame = callback;
        return 2;
      }),
      cancelAnimationFrame: vi.fn(),
      setTimeout: vi.fn(),
      clearTimeout: vi.fn(),
    };

    let mainFrames = 0;
    AnimationController.start(FIRST_KEY, () => {
      mainFrames++;
      return { keep: true };
    });

    let popoutFrames = 0;
    AnimationController.start(
      SECOND_KEY,
      ({ state }) => {
        popoutFrames++;
        return state ? null : { keep: true };
      },
      popoutWindow,
    );

    expect(mainFrames).toBe(1);
    expect(popoutFrames).toBe(1);
    expect(mainFrame).toBeTypeOf("function");
    expect(popoutFrame).toBeTypeOf("function");

    popoutFrame!(16);

    expect(popoutFrames).toBe(2);
    expect(mainFrames).toBe(1);
    expect(AnimationController.running(SECOND_KEY)).toBe(false);
  });

  // zsviczian -- protect owner-window cleanup even when normal renders are synchronous
  it("schedules and cancels an animation frame through the supplied window", () => {
    window.EXCALIDRAW_THROTTLE_RENDER = false;
    const popoutWindow = {
      requestAnimationFrame: vi.fn(() => 3),
      cancelAnimationFrame: vi.fn(),
    };

    AnimationController.start(SECOND_KEY, () => ({ keep: true }), popoutWindow);

    expect(popoutWindow.requestAnimationFrame).toHaveBeenCalledTimes(1);

    AnimationController.cancel(SECOND_KEY);

    expect(popoutWindow.cancelAnimationFrame).toHaveBeenCalledWith(3);
    expect(AnimationController.running(SECOND_KEY)).toBe(false);
  });
});
