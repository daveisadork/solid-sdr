import type { VitaWaterfallPacket, WaterfallController } from "@repo/flexlib";
import { createElementSize } from "@solid-primitives/resize-observer";
import { batch, createMemo, Show } from "solid-js";
import useFlexRadio, {
  type PanadapterState,
  type WaterfallState,
} from "~/context/flexradio";
import { usePanafall } from "~/context/panafall";
import { usePreferences } from "~/context/preferences";
import { useRuntime } from "~/context/runtime";
import { createEffect, createSignal } from "~/lib/solid2";
import { LinearScale } from "../linear-scale";

/**
 * Waterfall history buffers, keyed by waterfall stream id. Module-scoped so
 * history survives component remounts — adding or removing a panafall
 * reshapes the layout tree and remounts every cell, which must not wipe the
 * surviving panafalls' waterfalls. Entries for closed streams are pruned on
 * the next mount.
 */
const historyBuffers = new Map<string, OffscreenCanvas>();

export function Waterfall(props: {
  waterfall: WaterfallState;
  pan: PanadapterState;
  controller: WaterfallController;
}) {
  const { setRuntime } = useRuntime();
  const { preferences } = usePreferences();
  const { mhzToAnchorPx } = usePanafall();
  const { state } = useFlexRadio();

  // This stream's history buffer, reclaimed after a cell remount. Follows the
  // stream id, so a different stream gets its own buffer (and history).
  const historyBuffer = createMemo(() => {
    const id = props.waterfall.streamId;
    let buffer = historyBuffers.get(id);
    if (!buffer) {
      buffer = new OffscreenCanvas(1, window.screen.height);
      historyBuffers.set(id, buffer);
    }
    return buffer;
  });

  // Drop history buffers whose streams have closed.
  createEffect(
    () => Object.keys(state.status.waterfall),
    (ids) => {
      for (const id of historyBuffers.keys())
        if (!ids.includes(id)) historyBuffers.delete(id);
    },
  );

  const [canvasWidth, setCanvasWidth] = createSignal(() =>
    Math.max(1, historyBuffer().width),
  );
  const [binBandwidth, setBinBandwidth] = createSignal(1);
  const [canvasRef, setCanvasRef] = createSignal<HTMLCanvasElement>();
  const [wrapper, setWrapper] = createSignal<HTMLDivElement>();
  const [lastCalculatedCenter, setLastCalculatedCenter] = createSignal(0);
  const [lastBandwidth, setLastBandwidth] = createSignal(0);
  const [autoBlackLevel, setAutoBlackLevel] = createSignal(0);
  const [black, setBlack] = createSignal("#000000");
  const [colorMin, setColorMin] = createSignal(0);
  const colorMax = createMemo(() => {
    // translate the configured color gain into a colorMax value
    const colorGain = props.waterfall.colorGain;
    const range = 1 - colorMin();
    const gain = (1 - colorGain / 100) ** 3;
    return colorMin() + range * gain;
  });

  // 4096 colors to stay under canvas size limits on iOS
  const paletteCanvas = new OffscreenCanvas(4096, 1);

  // NEW: packed 32-bit palette for fast strip writes
  const [palette32, setPalette32] = createSignal<Uint32Array>(
    new Uint32Array(4096),
  );
  const packRGBA = (r: number, g: number, b: number, a: number) =>
    (a << 24) | (b << 16) | (g << 8) | (r << 0);

  // Used to map the 16-bit waterfall value to the palette index
  const paletteDivisor = Math.round(0x10000 / paletteCanvas.width);

  const wrapperSize = createElementSize(wrapper);

  // Glass mode: canvases are screen-height, taller than any panel can be, and
  // never resize with the pan/waterfall split — a canvas resize clears its
  // contents, so the fixed height is what lets the split drag reveal/hide
  // history instead of erasing it (the cell's overflow-clip hides the excess).
  // Opaque mode is partly a "my device is too slow for glass" preference, so
  // it deliberately keeps the cheap panel-sized canvas and accepts that the
  // split drag erases history. Both are intentional tradeoffs.
  const [canvasHeight, setCanvasHeight] = createSignal(() =>
    historyBuffer().width > 1 ? historyBuffer().height : 1,
  );

  const frameTimes: number[] = [];

  createEffect(
    () => ({
      autoBlackLevel: autoBlackLevel(),
      autoBlackLevelEnabled: props.waterfall.autoBlackLevelEnabled,
      blackLevel: props.waterfall.blackLevel,
      controller: props.controller,
    }),
    ({ autoBlackLevel, autoBlackLevelEnabled, blackLevel, controller }) => {
      if (autoBlackLevelEnabled) {
        // Copy the auto black level to the waterfall black level,
        // so the display is consistent when toggling auto black off.
        controller.setBlackLevel(Math.round((autoBlackLevel / 0x4000) * 100));
      }

      setColorMin(
        autoBlackLevelEnabled ? autoBlackLevel / 0xffff : blackLevel / 400,
      );
    },
  );

  createEffect(
    () => ({
      // Copy the stops so each offset/color is read (and tracked) here.
      stops: preferences.palette.gradients[
        props.waterfall.gradientIndex
      ].stops.map(({ offset, color }) => ({ offset, color })),
      min: colorMin(),
      max: colorMax(),
    }),
    ({ stops, min, max }) => {
      const paletteCtx = paletteCanvas.getContext("2d", {
        willReadFrequently: true,
      });
      if (!paletteCtx) return;
      setBlack(stops[0].color);
      const gradient = paletteCtx.createLinearGradient(
        0,
        0,
        paletteCanvas.width,
        paletteCanvas.height,
      );
      const range = max - min;
      stops.forEach(({ offset, color }) => {
        gradient.addColorStop(offset * range + min, color);
      });

      paletteCtx.fillStyle = gradient;
      paletteCtx.fillRect(0, 0, paletteCanvas.width, paletteCanvas.height);
      const imageData = paletteCtx.getImageData(
        0,
        0,
        paletteCanvas.width,
        paletteCanvas.height,
      );

      // NEW: build packed 32-bit palette once per update
      const u32 = new Uint32Array(4096);
      for (let i = 0; i < 4096; i++) {
        const o = i * 4;
        u32[i] = packRGBA(
          imageData.data[o + 0] | 0,
          imageData.data[o + 1] | 0,
          imageData.data[o + 2] | 0,
          imageData.data[o + 3] | 0,
        );
      }
      setPalette32(u32);
      // loadGradientPNG("/public/gradients/gradient.png", colorMin, colorMax)
      //   .then(setPalette32)
      //   .catch(console.error);
    },
  );

  const widthMultiplier = createMemo(
    () =>
      (binBandwidth() * (wrapperSize.width ?? 0)) /
      (props.pan.bandwidthMHz * 1_000_000),
  );

  const totalSeconds = createMemo(() => {
    const height = canvasHeight();
    const duration = props.waterfall.lineDurationMs;
    if (!height || !duration) return 0;
    return (height * duration) / 1000;
  });

  const formatSeconds = (value: number) => {
    if (!Number.isFinite(value)) return "";
    if (value <= -10) return `${Math.round(value).toFixed(0)}s`;
    if (value <= -1) return `${value.toFixed(0)}s`;
    if (value >= 0) return "0s";
    return `${value.toFixed(2)}s`;
  };

  const targetCanvasHeight = createMemo(() =>
    preferences.enableTransparencyEffects
      ? window.screen.height
      : wrapperSize.height,
  );

  const onWaterfall = createMemo(() => {
    // console.log("Waterfall handler created");
    const canvas = canvasRef();
    if (!canvas) return;
    const screenCtx = canvas.getContext("2d");
    if (!screenCtx) return;
    screenCtx.imageSmoothingEnabled = false;

    const offscreen = historyBuffer();
    const offscreenCtx = offscreen.getContext("2d");
    if (!offscreenCtx) return;
    offscreenCtx.imageSmoothingEnabled = false;

    let frameStartTime = performance.now();
    let expFrame = 0;
    let lastFrame = -1;

    // NEW: reusable strip buffer (avoid per-packet alloc)
    let stripImageData: ImageData | null = null;
    let strip32: Uint32Array | null = null;
    let stripRow: Uint32Array | null = null;
    let stripW = 0;
    let stripH = 0;
    const ensureStrip = (
      w: number,
      h: number,
    ): [ImageData, Uint32Array, Uint32Array] => {
      let imageData = stripImageData;
      let s32 = strip32;
      if (!imageData || !s32 || stripW !== w || stripH !== h) {
        imageData = offscreenCtx.createImageData(w, h);
        s32 = new Uint32Array(imageData.data.buffer);
        stripImageData = imageData;
        strip32 = s32;
        stripW = w;
        stripH = h;
      }
      let row = stripRow;
      if (!row || row.length !== w) {
        row = new Uint32Array(w);
        stripRow = row;
      }
      return [imageData, s32, row];
    };

    let paintScheduled = false;
    const paint = () => {
      paintScheduled = false;
      screenCtx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);
    };

    // Repaint reclaimed history right away after a cell remount instead of
    // waiting for the next waterfall frame.
    if (offscreen.width > 1) {
      requestAnimationFrame(paint);
    }

    return (packet: VitaWaterfallPacket) => {
      const tile = packet.tile;
      const binBandwidth = tile.binBandwidth.freqHz;
      const firstBinFreq = tile.frameLowFreq.freqHz;
      const autoBlackLevel = tile.autoBlackLevel;
      const binsInThisFrame = tile.width;
      const totalBins = tile.totalBinsInFrame;
      const startingBin = tile.firstBinIndex;
      const frame = tile.timecode;
      const height = tile.height;
      const bins = tile.data;

      if (startingBin === 0) {
        frameStartTime = performance.now();
      }

      if (expFrame > 0 && expFrame !== frame) {
        console.warn(
          `Received frame ${frame} does not match expected frame ${expFrame}.`,
        );
      }

      setAutoBlackLevel(autoBlackLevel);

      const bandwidth = totalBins * binBandwidth;
      const calculatedCenter = firstBinFreq + binBandwidth + bandwidth / 2;

      if (frame > lastFrame) {
        frameStartTime = performance.now();
        const scale = (lastBandwidth() || bandwidth) / bandwidth;
        setLastBandwidth(bandwidth);

        let src: CanvasImageSource =
          offscreen.width === totalBins &&
          offscreen.height === targetCanvasHeight()
            ? offscreen
            : canvas;
        if (offscreen.width !== totalBins) {
          offscreen.width = totalBins;
        }
        const targetHeight = targetCanvasHeight();
        if (targetHeight !== null && offscreen.height !== targetHeight) {
          offscreen.height = targetHeight;
        }

        const xOffset =
          (lastCalculatedCenter() - calculatedCenter) / binBandwidth;
        const scaleWidth = Math.max(1, Math.round(offscreen.width * scale));
        const scaleOffset = Math.round(
          xOffset * scale + (offscreen.width - scaleWidth) / 2,
        );

        offscreenCtx.fillStyle = black();
        if (scale < 1.0) {
          // shrink path: draw from last on-screen image to avoid smearing
          src = canvas;
          offscreenCtx.fillRect(0, 0, offscreen.width, offscreen.height);
        }
        const yOffset = (frame - lastFrame) * height;

        offscreenCtx.drawImage(
          src,
          scaleOffset,
          yOffset,
          scaleWidth,
          src.height,
        );

        if (scale <= 1.0 && scaleOffset !== 0) {
          // shrink/normal path with horizontal shift: fill the gap left by the shift with black
          offscreenCtx.fillRect(
            scaleOffset > 0 ? 0 : offscreen.width + scaleOffset,
            yOffset,
            Math.abs(scaleOffset),
            offscreen.height,
          );
        }
      }

      // We got a packet out of order, so we compute the offset to draw it in the correct place.
      const yOffset = lastFrame > frame ? (lastFrame - frame) * height : 0;
      lastFrame = frame;

      // FAST PATH: write only the incoming strip, using packed Uint32 palette
      {
        const pal32 = palette32();
        const w = binsInThisFrame;
        const h = height;
        const [imgData, s32, row] = ensureStrip(w, h);

        // Fill the strip: replicate each bin color vertically for 'height' rows
        // line layout is row-major: [row][x]
        for (let x = 0; x < w; x++) {
          const idx = (bins[x] / paletteDivisor) | 0; // 0..4095
          row[x] = pal32[idx];
        }
        s32.set(row, 0);
        let filled = w;
        const total = w * h;
        while (filled < total) {
          const copyCount = Math.min(filled, total - filled);
          s32.copyWithin(filled, 0, copyCount);
          filled += copyCount;
        }

        offscreenCtx.putImageData(
          imgData,
          startingBin + preferences.waterfallOffset,
          yOffset,
        );
      }

      if (startingBin + binsInThisFrame >= totalBins) {
        batch(() => {
          if (canvas.width !== offscreen.width) {
            setCanvasWidth(offscreen.width);
          }

          if (canvas.height !== offscreen.height) {
            setCanvasHeight(offscreen.height);
          }
        });

        // Coalesce to one paint per frame
        if (!paintScheduled) {
          paintScheduled = true;
          requestAnimationFrame(paint);
        }

        if (preferences.showFps) {
          frameTimes.push(performance.now() - frameStartTime);
          if (frameTimes.length > 10) frameTimes.shift();
          const avgFrameTime =
            frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
          setRuntime((draft) => {
            draft.fps.W = Math.round(1000 / avgFrameTime);
          });
        }

        batch(() => {
          setBinBandwidth(binBandwidth);
          setLastCalculatedCenter(calculatedCenter);
        });
        expFrame = Math.max(frame + 1, expFrame);
      }
    };
  });

  createEffect(
    () => ({ controller: props.controller, handler: onWaterfall() }),
    ({ handler, controller }) => {
      if (!handler) return;
      const subscription = controller.on("data", handler);
      return subscription?.unsubscribe;
    },
  );

  const offset = createMemo(() => {
    const centerMHz = lastCalculatedCenter() / 1_000_000;
    const offsetMHz = centerMHz - props.pan.centerFrequencyMHz;
    return mhzToAnchorPx(offsetMHz);
  });

  return (
    <div
      ref={setWrapper}
      class="relative size-full flex justify-center overflow-clip select-none"
    >
      <canvas
        class="absolute shrink-0 select-none scale-x-(--width-multiplier) translate-x-(--waterfall-offset)"
        ref={setCanvasRef}
        width={canvasWidth()}
        height={canvasHeight()}
        style={{
          "--width-multiplier": widthMultiplier(),
          "--waterfall-offset": `calc(var(--drag-offset) + ${offset()}px)`,
        }}
      />
      <div class="absolute inset-y-0 left-(--cell-inset-left) w-(--cell-visible-width) pointer-events-none transition-[left,width] duration-200 ease-linear">
        <Show when={totalSeconds() > 0}>
          <div
            class="pointer-events-none absolute top-0 right-0 h-(--canvas-height) w-scale-gutter"
            style={{ "--canvas-height": `${canvasHeight()}px` }}
          >
            <div class="relative h-full px-1.5 flex items-center">
              <LinearScale
                min={-totalSeconds()}
                max={0}
                tickClass="pr-0.5"
                labelClass="text-[10px] font-semibold scale-text-shadow"
                tickSpacing={24}
                hideMax
                format={formatSeconds}
              />
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}
