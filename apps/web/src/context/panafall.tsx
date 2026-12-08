import type { PanadapterController, WaterfallController } from "@repo/flexlib";
import type { createElementSize } from "@solid-primitives/resize-observer";
import type { Accessor } from "solid-js";
import { createContext, useContext } from "~/lib/solid2";
import type {
  PanadapterState,
  SliceState,
  SpotState,
  WaterfallState,
} from "./flexradio";

export type PanafallSpot = SpotState & {
  x: number;
};

/**
 * Context for a single panadapter/waterfall pair ("panafall").
 *
 * Coordinate system notes:
 * - **px** values are cell-local: pixel offsets measured from the left edge of
 *   the panadapter wrapper's content box, in every mode. Convert viewport
 *   `clientX` values at event boundaries with `clientXToCellX`.
 * - **MHz** values are frequency widths (not absolute frequencies).
 * - **freq** values are absolute frequencies in MHz.
 */
export interface VisibleInsets {
  /** Cell-local x where the visible (not-under-chrome) region starts. */
  left: number;
  /** Width of chrome overlaying the cell's right edge. */
  right: number;
  /** Width of the visible region. */
  width: number;
}

export const PanafallContext = createContext<{
  /** The currently active (transmit/receive focus) slice, if any. */
  activeSlice: Accessor<SliceState | undefined>;
  /** Converts a viewport clientX to a cell-local x. */
  clientXToCellX: (clientX: number) => number;
  /**
   * Converts an absolute frequency (MHz) to a cell-local x pixel position.
   * Math-space only (drag deltas, hit tests, xToFreq round-trips) — anything
   * RENDERED at a frequency must use `freqToAnchorX` instead so it lands on a
   * device pixel.
   */
  freqToX: (freq: number) => number;
  /**
   * Device-pixel-aligned x for rendering anything anchored at a frequency.
   * The single place frequency→CSS positioning is rounded — components must
   * not layer their own rounding on top.
   */
  freqToAnchorX: (freq: number) => number;
  /** MHz represented by a single pixel — the inverse of `pxPerMHz`. */
  mhzPerPx: Accessor<number>;
  /**
   * Converts a frequency width in MHz to a pixel width. Math-space only —
   * rendered widths/offsets must use `mhzToAnchorPx`.
   */
  mhzToPx: (mhz: number) => number;
  /**
   * Device-pixel-aligned pixel size for rendered widths and offsets derived
   * from MHz spans.
   */
  mhzToAnchorPx: (mhz: number) => number;
  /** The current panadapter state object from the radio. */
  panadapter: Accessor<PanadapterState>;
  /** Sets the panadapter wrapper element so the context can track its size. */
  setPanadapterWrapper: (el: HTMLElement) => void;
  /**
   * Reactive size of the panadapter wrapper (the canvas's CSS box). This is the
   * coordinate space mouse events live in, so all freq<->pixel math keys off its
   * width rather than `pan.width` (the radio's integer dimension).
   */
  panadapterWrapperSize: ReturnType<typeof createElementSize>;
  /** Controller for sending commands to the panadapter (pan, zoom, etc.). */
  panadapterController: Accessor<PanadapterController>;
  /** Pixels per MHz — how many pixels represent one MHz of bandwidth. */
  pxPerMHz: Accessor<number>;
  /** Converts a pixel width to a frequency width in MHz. */
  pxToMHz: (px: number) => number;
  panafallPortalRef: Accessor<HTMLElement | undefined>;
  setPanafallPortalRef: (el: HTMLElement) => void;
  panafallControlsRef: Accessor<HTMLElement | undefined>;
  setPanafallControlsRef: (el: HTMLElement) => void;
  panadapterControlsRef: Accessor<HTMLElement | undefined>;
  setPanadapterControlsRef: (el: HTMLElement) => void;
  waterfallControlsRef: Accessor<HTMLElement | undefined>;
  setWaterfallControlsRef: (el: HTMLElement) => void;
  /** All slices that are in-use and belong to this panadapter. */
  slices: Accessor<SliceState[]>;
  /** The current waterfall state object from the radio. */
  waterfall: Accessor<WaterfallState>;
  /** Controller for sending commands to the waterfall (speed, colors, etc.). */
  waterfallController: Accessor<WaterfallController>;
  /**
   * Cell-local insets of the region not covered by chrome (sidebars) —
   * derived from known chrome state and this cell's tree edges, never
   * measured.
   */
  visibleInsets: Accessor<VisibleInsets>;
  /**
   * visibleInsets gated by the chrome squeeze transition: updates settle one
   * transition duration after the last change. Flag-side/detach math only, so
   * flags flip when the sliding chrome settles instead of at animation start.
   */
  settledInsets: Accessor<VisibleInsets>;
  /**
   * Whether a slice's flag anchor sits under chrome / outside the cell —
   * derived arithmetic, replaces the old sentinel rect observation.
   */
  isSliceDetached: (slice: SliceState) => boolean;
  /**
   * Which edge a detached slice sits beyond, positionally (tracks the
   * mid-drag translate); null while the slice is visible. Drives which side
   * the detached-slice arrows appear on.
   */
  sliceDetachedSide: (slice: SliceState) => "left" | "right" | null;
  /**
   * Cell-local x of the slice's anchor line, rounded to device pixels
   * (diversity children anchor to their parent). Layout-space: excludes the
   * transient pan-drag translate, which CSS applies via --drag-offset — use
   * this for values that feed CSS-translated elements.
   */
  sliceAnchorX: (slice: SliceState) => number;
  /**
   * Where the slice's anchor line is on screen right now: `sliceAnchorX` plus
   * the transient pan-drag translate (--drag-offset). During a smooth-scroll
   * drag the debounced center-frequency update holds off while the pointer
   * keeps moving, so freqToX alone lags the visual position. All JS position
   * math (detach, flag-side) must use this rather than reading the drag
   * offset directly.
   */
  visualAnchorX: (slice: SliceState) => number;
  /**
   * The transient pan-drag translate, in px, derived from the drag target
   * (`setDragCenter`) and the panadapter's actual center. The pan drag
   * machinery renders it as --drag-offset. Position math must go through
   * `visualAnchorX` instead of reading it.
   */
  dragOffset: Accessor<number>;
  /**
   * The center frequency (MHz) the view is being dragged to, or undefined
   * when no drag offset should apply.
   */
  setDragCenter: (mhz: number | undefined) => void;
  /** Converts a cell-local x pixel position to an absolute frequency (MHz). */
  xToFreq: (x: number) => number;
}>();

export function usePanafall() {
  const context = useContext(PanafallContext);
  if (!context) {
    throw new Error("usePanafall must be used within a PanafallProvider");
  }

  return context;
}
