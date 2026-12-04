import { createMousePosition } from "@solid-primitives/mouse";
import { createPointerListeners } from "@solid-primitives/pointer";
import { createWindowSize } from "@solid-primitives/resize-observer";
import { debounce } from "@solid-primitives/scheduled";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { createEffect, createSignal, For, omit, Show } from "solid-js";
import { useControls } from "~/context/controls";
import useFlexRadio from "~/context/flexradio";
import { usePanafall } from "~/context/panafall";
import { usePreferences } from "~/context/preferences";
import {
  cn,
  frequencyToLabel,
  roundToDecimals,
  roundToDevicePixels,
} from "~/lib/utils";
import MaterialSymbolsAddCommentOutlineRounded from "~icons/material-symbols/add-comment-outline-rounded";
import ArrowCollapseHorizontal from "~icons/mdi/arrow-collapse-horizontal";
import ArrowExpandHorizontal from "~icons/mdi/arrow-expand-horizontal";
import MdiFilterPlus from "~icons/mdi/filter-plus";
import { LicenseGate } from "../license-gate";
import { CreateProfileDialog } from "../settings/profile-settings";
import { Button } from "../ui/button";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "../ui/context-menu";
import { Resizable, ResizablePanel } from "../ui/resizable";
import { Toggle } from "../ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { PanafallControl } from "./controls";
import { Panadapter } from "./panadapter";
import { Scale } from "./scale";
import { Waterfall } from "./waterfall";

type PanafallButtonProps<T extends ValidComponent = "button"> = ComponentProps<
  typeof TooltipTrigger<T>
> &
  ComponentProps<typeof Button<T>> & {
    tooltip?: JSX.Element;
    class?: JSX.ElementClass;
  };

export function PanafallButton(props: PanafallButtonProps) {
  const local = props;
  const others = omit(local, "class", "tooltip");
  return (
    <Tooltip>
      <TooltipTrigger
        as={Button}
        size="icon"
        variant="ghost"
        class={cn(
          "aspect-square fancy-bg-background size-control pointer-coarse:border pointer-coarse:[&_svg]:size-6",
          local.class,
        )}
        {...others}
      />
      <Show when={local.tooltip}>
        <TooltipContent>{local.tooltip}</TooltipContent>
      </Show>
    </Tooltip>
  );
}

type PanafallToggleButtonProps = ComponentProps<typeof TooltipTrigger> &
  ComponentProps<typeof Toggle> & {
    tooltip?: JSX.Element;
    class?: JSX.ElementClass;
  };

export function PanafallToggleButton(props: PanafallToggleButtonProps) {
  const local = props;
  const others = omit(local, "class", "tooltip");
  return (
    <Tooltip>
      <TooltipTrigger
        as={Toggle}
        size="icon"
        variant="ghost"
        class={cn(
          "aspect-square size-control pointer-coarse:border fancy-bg-background data-pressed:fancy-bg-primary data-pressed:text-primary-foreground pointer-coarse:text-xl",
          local.class,
        )}
        {...others}
      />
      <Show when={local.tooltip}>
        <TooltipContent>{local.tooltip}</TooltipContent>
      </Show>
    </Tooltip>
  );
}

export function Panafall(props: { index: number }) {
  const { preferences, setPreferences } = usePreferences();
  const { radio, state } = useFlexRadio();
  const [clickRef, setClickRef] = createSignal<HTMLElement>();
  const [createProfile, setCreateProfile] = createSignal(false);

  // Pointer bookkeeping. Only read in handlers, never rendered, so plain
  // fields: a read always sees the write just before it.
  const drag = { down: false, downX: 0, originX: 0, originFreq: 0 };
  const [dragging, setDragging] = createSignal(false);
  const pos = createMousePosition(() => clickRef() ?? window);
  const windowSize = createWindowSize();

  const {
    panadapter,
    waterfall,
    activeSlice,
    panadapterController,
    waterfallController,
    pxPerMHz,
    pxToMHz,
    mhzToPx,
    xToFreq,
    clientXToCellX,
    visibleInsets,
    setPanafallControlsRef,
    panadapterWrapperSize,
    setPanafallPortalRef,
    panafallPortalRef,
    dragOffset,
    setDragCenter,
  } = usePanafall();

  /** Cell-local mouse x, converted once per position change. */
  const cellPosX = () => clientXToCellX(pos.x);

  const { dispatch } = useControls();

  // Abandon any drag when the window resizes.
  createEffect(
    () => [windowSize.width, windowSize.height],
    () => {
      drag.down = false;
      drag.downX = 0;
      drag.originX = 0;
      drag.originFreq = 0;
      setDragging(false);
      setDragCenter(undefined);
    },
    { defer: true },
  );

  const _setPanCenter = (newCenter: number) => {
    newCenter = parseFloat(newCenter.toFixed(6));
    if (newCenter === panadapter()?.centerFrequencyMHz) {
      // No center update is coming to end the drag offset, so end it here.
      if (!drag.down) {
        drag.originX = 0;
        setDragCenter(undefined);
      }
      return;
    }
    panadapterController()?.setCenterFrequency(newCenter);
  };

  // eslint-disable-next-line solid/reactivity
  const _setPanCenterDebounced = debounce(_setPanCenter, 100);

  const setPanCenter = (newCenter: number, debounce: boolean = false) => {
    if (debounce) {
      return _setPanCenterDebounced(newCenter);
    }
    _setPanCenterDebounced.clear();
    return _setPanCenter(newCenter);
  };

  const fitPanadapterToPanafallBounds = () => {
    const pan = panadapter();
    const { left: boundsLeft, width: boundsWidth } = visibleInsets();

    const fullWidth = panadapterWrapperSize.width;
    if (!fullWidth) return;
    const currentCenter = pan.centerFrequencyMHz;
    const currentBandwidth = pan.bandwidthMHz;

    const targetBandwidth = (currentBandwidth * fullWidth) / boundsWidth;
    const targetMhzPerPixel = targetBandwidth / fullWidth;
    const boundsCenterX = boundsLeft + boundsWidth / 2;
    const targetCenter =
      currentCenter - (boundsCenterX - fullWidth / 2) * targetMhzPerPixel;

    panadapterController().update({
      centerFrequencyMHz: targetCenter,
      bandwidthMHz: targetBandwidth,
    });
  };

  const expandPanafallBoundsToFullPanadapter = () => {
    const pan = panadapter();
    const { left: boundsLeft, width: boundsWidth } = visibleInsets();

    const fullWidth = panadapterWrapperSize.width;
    if (!fullWidth) return;
    const currentCenter = pan.centerFrequencyMHz;
    const currentBandwidth = pan.bandwidthMHz;
    const mhzPerPixel = currentBandwidth / fullWidth;
    const boundsRight = boundsLeft + boundsWidth;
    const boundedLeftFrequency =
      currentCenter + (boundsLeft - fullWidth / 2) * mhzPerPixel;
    const boundedRightFrequency =
      currentCenter + (boundsRight - fullWidth / 2) * mhzPerPixel;

    const targetBandwidth = boundedRightFrequency - boundedLeftFrequency;
    const targetCenter = (boundedLeftFrequency + boundedRightFrequency) / 2;

    panadapterController().update({
      centerFrequencyMHz: targetCenter,
      bandwidthMHz: targetBandwidth,
    });
  };

  const finalizeDrag = (event: PointerEvent) => {
    if (event.button !== 0 && event.type !== "pointerleave") return;
    if (!drag.down) return;
    drag.down = false;
    if (!dragging()) {
      drag.originX = 0;
      return;
    }
    setDragging(false);
    if (!preferences.smoothScroll) {
      drag.originX = 0;
      return;
    }
    const newOffset = clientXToCellX(event.x) - drag.originX;
    const freq = drag.originFreq - pxToMHz(newOffset);
    setDragCenter(freq);
    setPanCenter(freq);
  };

  createPointerListeners({
    target: clickRef,
    onDown({ button, x }) {
      if (button !== 0) return; // Only left mouse button

      drag.down = true;
      drag.downX = clientXToCellX(x);
      drag.originX = 0;
      drag.originFreq = panadapter()?.centerFrequencyMHz ?? 0;
    },
    onMove(event) {
      if (!drag.down) return;
      if (!dragging()) {
        setDragging(true);
        drag.originX = drag.originX || drag.downX;
      }
      const newOffset = clientXToCellX(event.x) - drag.originX;
      const freq = drag.originFreq - pxToMHz(newOffset);
      if (preferences.smoothScroll) {
        setDragCenter(freq);
      }
      setPanCenter(freq, preferences.smoothScroll);
    },
    onUp: finalizeDrag,
    onLeave: finalizeDrag,
  });

  // Ends the drag offset when it no longer applies. dragOffset itself is
  // derived, so these writes only clean up; nothing reads a stale offset.
  createEffect(
    () => ({
      center: panadapter()?.centerFrequencyMHz,
      pxPerMHz: pxPerMHz(),
    }),
    (next, prev) => {
      if (!prev || next.center === undefined) return;
      if (prev.pxPerMHz !== next.pxPerMHz) {
        // bandwidth changed or screen resize
        setDragCenter(undefined);
      } else if (prev.center !== undefined && prev.center !== next.center) {
        if (!drag.down) {
          // the drag's final center landed
          setDragCenter(undefined);
        } else if (
          Math.abs(mhzToPx(next.center - prev.center)) >
          (panadapterWrapperSize.width ?? 0)
        ) {
          // this typically happens when changing bands: re-anchor the drag
          // at the pointer so it continues from the new center
          setDragCenter(undefined);
          drag.originFreq = next.center;
          drag.originX = cellPosX();
        }
      }
    },
  );

  return (
    <div class="relative size-full overflow-clip">
      <div
        class="absolute inset-0 overflow-visible bg-background"
        ref={setPanafallPortalRef}
        style={{
          "--drag-offset": `${dragOffset()}px`,
        }}
      >
        <Show when={panadapter()}>
          {(pan) => (
            <>
              <Show when={radio()}>
                {(radio) => (
                  <CreateProfileDialog
                    radio={radio()}
                    kind="global"
                    open={createProfile()}
                    onOpenChange={setCreateProfile}
                  />
                )}
              </Show>
              <div class="relative size-full overflow-visible select-none">
                <Resizable
                  class="size-full overflow-visible select-none"
                  orientation="vertical"
                  sizes={preferences.panadapterSizes[props.index]}
                  initialSizes={[0.25, 0.75]}
                  onSizesChange={(sizes) => {
                    if (sizes?.length !== 2) return;
                    const cellHeight = panafallPortalRef()?.clientHeight ?? 0;
                    if (!cellHeight) return;
                    const targetHeight = roundToDevicePixels(
                      sizes[0] * cellHeight,
                    );
                    const panHeight = roundToDecimals(
                      targetHeight / cellHeight,
                      6,
                    );
                    if (
                      Number.isNaN(panHeight) ||
                      panHeight ===
                        preferences.panadapterSizes[props.index]?.[0]
                    ) {
                      return;
                    }
                    setPreferences((draft) => {
                      draft.panadapterSizes[props.index] = [
                        panHeight,
                        1 - panHeight,
                      ];
                    });
                  }}
                >
                  <ResizablePanel
                    class="overflow-clip select-none"
                    minSize="16px"
                  >
                    <Panadapter
                      pan={pan()}
                      waterfall={waterfall()}
                      controller={panadapterController()}
                    />
                  </ResizablePanel>
                  <Scale pan={pan()} />
                  <ResizablePanel class="overflow-clip select-none">
                    <Show when={waterfall()}>
                      <Waterfall
                        pan={pan()}
                        waterfall={waterfall()}
                        controller={waterfallController()}
                      />
                    </Show>
                  </ResizablePanel>
                </Resizable>
                <ContextMenu>
                  <ContextMenuTrigger
                    class={cn("absolute inset-0 select-none touch-none", {
                      "cursor-grabbing": dragging(),
                      "cursor-crosshair": !dragging(),
                    })}
                    onWheel={
                      preferences.mousewheelTuning
                        ? (e: WheelEvent) => {
                            e.preventDefault();
                            const delta = (
                              preferences.invertMousewheelTuning
                                ? e.deltaY < 0
                                : e.deltaY > 0
                            )
                              ? 1
                              : -1;
                            dispatch({
                              target: "slice.frequency",
                              op: "adjust",
                              delta,
                            });
                          }
                        : undefined
                    }
                    onDblClick={(e: PointerEvent) => {
                      if (dragging()) return;
                      drag.originX = 0;
                      const slice = activeSlice();
                      const offset = slice
                        ? ["DIGU", "FDVU"].includes(slice.mode)
                          ? slice.diguOffsetHz
                          : ["DIGL", "FDVL"].includes(slice.mode)
                            ? -slice.diglOffsetHz
                            : 0
                        : 0;
                      const freq = roundToDecimals(
                        xToFreq(clientXToCellX(e.clientX)),
                        3,
                      );
                      panadapterController()?.clickTune(
                        freq + offset / 1_000_000,
                      );
                    }}
                    ref={setClickRef}
                  />
                  <ContextMenuPortal>
                    <ContextMenuContent>
                      <ContextMenuGroup>
                        <ContextMenuItem
                          class="pl-8"
                          onSelect={() => {
                            radio()?.requestSlice({
                              panadapterStreamId: pan().streamId,
                              frequencyMHz: roundToDecimals(
                                xToFreq(cellPosX()),
                                3,
                              ),
                            });
                          }}
                        >
                          <div class="absolute left-2 flex size-3.5 items-center justify-center">
                            <MaterialSymbolsAddCommentOutlineRounded />
                          </div>
                          Create Slice at{" "}
                          {`${roundToDecimals(xToFreq(cellPosX()), 3)}`} MHz
                        </ContextMenuItem>
                        <ContextMenuItem
                          class="pl-8"
                          onSelect={() => {
                            radio()?.createTnf(
                              roundToDecimals(xToFreq(cellPosX()), 6),
                            );
                          }}
                        >
                          <div class="absolute left-2 flex size-3.5 items-center justify-center">
                            <MdiFilterPlus />
                          </div>
                          {`Create TNF at ${Math.round(xToFreq(cellPosX()) * 1_000_000).toLocaleString("de-DE")} Hz`}
                        </ContextMenuItem>
                      </ContextMenuGroup>
                      <ContextMenuSeparator />
                      <ContextMenuGroup>
                        <ContextMenuSub overlap>
                          <ContextMenuSubTrigger>Profile</ContextMenuSubTrigger>
                          <ContextMenuPortal>
                            <ContextMenuSubContent>
                              <ContextMenuGroup>
                                <Show
                                  when={state.status.radio.profileGlobalList.find(
                                    (profile) =>
                                      profile ===
                                      state.status.radio.profileGlobalSelection,
                                  )}
                                >
                                  {(profile) => (
                                    <ContextMenuItem
                                      onSelect={() =>
                                        radio()?.saveGlobalProfile(profile())
                                      }
                                    >
                                      {`Save ${profile()}`}
                                    </ContextMenuItem>
                                  )}
                                </Show>
                                <ContextMenuItem
                                  onSelect={() => setCreateProfile(true)}
                                >
                                  Create New...
                                </ContextMenuItem>
                              </ContextMenuGroup>
                              <ContextMenuSeparator />
                              <ContextMenuGroup>
                                <ContextMenuCheckboxItem
                                  checked={state.status.radio.profileAutoSave}
                                  onChange={(checked) => {
                                    radio()?.setProfileAutoSave(checked);
                                  }}
                                >
                                  Enable Profile Auto-Save
                                </ContextMenuCheckboxItem>
                              </ContextMenuGroup>
                              <ContextMenuSeparator />
                              <ContextMenuRadioGroup
                                value={
                                  state.status.radio.profileGlobalSelection
                                }
                                onChange={(profile) =>
                                  radio()?.loadGlobalProfile(profile)
                                }
                              >
                                <For
                                  each={Array.from(
                                    state.status.radio.profileGlobalList,
                                  )}
                                >
                                  {(profile) => (
                                    <ContextMenuRadioItem value={profile}>
                                      {profile}
                                    </ContextMenuRadioItem>
                                  )}
                                </For>
                              </ContextMenuRadioGroup>
                            </ContextMenuSubContent>
                          </ContextMenuPortal>
                        </ContextMenuSub>
                      </ContextMenuGroup>
                      <ContextMenuSeparator />
                      <ContextMenuGroup>
                        <ContextMenuCheckboxItem
                          checked={state.status.radio.tnfEnabled}
                          onChange={(checked) => {
                            radio()?.setTnfEnabled(checked);
                          }}
                        >
                          Globally Enable TNFs
                        </ContextMenuCheckboxItem>
                        <ContextMenuSeparator />
                        <ContextMenuCheckboxItem
                          checked={preferences.showTuningGuide}
                          onChange={(checked) => {
                            setPreferences((draft) => {
                              draft.showTuningGuide = checked;
                            });
                          }}
                        >
                          Show Tuning Guide
                        </ContextMenuCheckboxItem>
                        <ContextMenuCheckboxItem
                          checked={preferences.spots.enabled}
                          onChange={(checked) => {
                            setPreferences((draft) => {
                              draft.spots.enabled = checked;
                            });
                          }}
                        >
                          Show Spots
                        </ContextMenuCheckboxItem>
                        <LicenseGate feature="PANADAPTER_VISUALS">
                          <ContextMenuCheckboxItem
                            checked={preferences.showDisplayMarkers}
                            onChange={(checked) => {
                              setPreferences((draft) => {
                                draft.showDisplayMarkers = checked;
                              });
                            }}
                          >
                            Show Band Plan
                          </ContextMenuCheckboxItem>
                        </LicenseGate>
                        <ContextMenuCheckboxItem
                          checked={preferences.showTxFilterInPan}
                          onChange={(checked) => {
                            setPreferences((draft) => {
                              draft.showTxFilterInPan = checked;
                            });
                          }}
                        >
                          Show TX Filter
                        </ContextMenuCheckboxItem>
                      </ContextMenuGroup>
                    </ContextMenuContent>
                  </ContextMenuPortal>
                </ContextMenu>
              </div>
              <PanafallControl>
                <div class="absolute bottom-2 left-2 grid grid-cols-2 gap-1 text-xs">
                  <PanafallToggleButton
                    pressed={pan().isBandZoomOn}
                    onChange={(pressed) =>
                      panadapterController()?.setBandZoom(pressed)
                    }
                    tooltip="Band Zoom"
                  >
                    B
                  </PanafallToggleButton>
                  <PanafallToggleButton
                    pressed={pan().isSegmentZoomOn}
                    onChange={(pressed) =>
                      panadapterController()?.setSegmentZoom(pressed)
                    }
                    tooltip="Segment Zoom"
                  >
                    S
                  </PanafallToggleButton>
                  <PanafallButton
                    disabled={pan().bandwidthMHz >= pan().maxBandwidthMHz}
                    onClick={() => {
                      const ctrl = panadapterController();
                      const newBandwidth = Math.min(
                        ctrl.bandwidthMHz * 2,
                        ctrl.maxBandwidthMHz,
                      );
                      ctrl.setBandwidth(newBandwidth);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      fitPanadapterToPanafallBounds();
                    }}
                    tooltip={
                      <>
                        Zoom Out (from {frequencyToLabel(pan().bandwidthMHz)} to{" "}
                        {frequencyToLabel(
                          Math.min(
                            pan().bandwidthMHz * 2,
                            pan().maxBandwidthMHz,
                          ),
                        )}
                        )
                      </>
                    }
                  >
                    <ArrowCollapseHorizontal />
                  </PanafallButton>
                  <PanafallButton
                    disabled={pan().bandwidthMHz <= pan().minBandwidthMHz}
                    onClick={() => {
                      const ctrl = panadapterController();
                      const newBandwidth = Math.max(
                        ctrl.bandwidthMHz / 2,
                        ctrl.minBandwidthMHz,
                      );
                      ctrl.setBandwidth(newBandwidth);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      expandPanafallBoundsToFullPanadapter();
                    }}
                    tooltip={
                      <>
                        Zoom In (from {frequencyToLabel(pan().bandwidthMHz)} to{" "}
                        {frequencyToLabel(
                          Math.max(
                            pan().bandwidthMHz / 2,
                            pan().minBandwidthMHz,
                          ),
                        )}
                        )
                      </>
                    }
                  >
                    <ArrowExpandHorizontal />
                  </PanafallButton>
                </div>
              </PanafallControl>
              <Show
                when={
                  preferences.showTuningGuide &&
                  pos.sourceType === "mouse" &&
                  pos.isInside
                }
              >
                <div
                  class={[
                    "absolute inset-y-0 w-px translate-x-(--cursor-x) pointer-events-none will-change-transform pointer-coarse:hidden z-(--z-chrome)",
                    {
                      "backdrop-invert-100":
                        preferences.enableTransparencyEffects,
                      "border-x border-l-foreground border-r-background opacity-75":
                        !preferences.enableTransparencyEffects,
                    },
                  ]}
                  style={{
                    "--cursor-x": `${cellPosX()}px`,
                    "--cursor-y": `${pos.y}px`,
                  }}
                >
                  <div class="absolute border rounded-md fancy-bg-popover py-1 px-2 text-xs top-4 translate-y-(--cursor-y) pointer-events-none -translate-x-1/2 whitespace-nowrap font-mono z-(--z-chrome) shadow shadow-black">
                    {`${Math.round(xToFreq(cellPosX()) * 1_000_000).toLocaleString("de-DE")} Hz`}
                  </div>
                </div>
              </Show>
            </>
          )}
        </Show>
      </div>
      <div
        ref={setPanafallControlsRef}
        class="absolute top-0 left-(--cell-inset-left) right-(--cell-inset-right) bottom-(--cell-inset-bottom) pointer-events-none *:pointer-events-auto transition-[left,right] duration-200 ease-linear"
      />
    </div>
  );
}
