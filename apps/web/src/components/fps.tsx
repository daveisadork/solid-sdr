import { createPointerListeners } from "@solid-primitives/pointer";
import { Portal } from "@solidjs/web";
import { createSignal, createStore, For, onSettled } from "solid-js";
import { Card, CardContent } from "~/components/ui/card";
import { usePreferences } from "~/context/preferences";
import { useRuntime } from "~/context/runtime";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuTrigger,
} from "./ui/context-menu";

const COLORS = [
  "text-amber-400",
  "text-emerald-400",
  "text-sky-400",
  "text-pink-400",
  "text-violet-400",
];

export function FPSCounter() {
  const [running, setRunning] = createSignal(true);
  const { runtime, setRuntime } = useRuntime();
  const { setPreferences } = usePreferences();
  const [dragState, setDragState] = createStore({
    xPos: 0,
    yPos: 0,
    isDragging: false,
  });

  createPointerListeners({
    onMove(event) {
      if (!dragState.isDragging) return;
      setDragState((state) => {
        state.xPos += event.movementX;
        state.yPos += event.movementY;
      });
    },
    onUp() {
      setDragState((draft) => {
        draft.isDragging = false;
      });
    },
    onLeave() {
      setDragState((draft) => {
        draft.isDragging = false;
      });
    },
  });

  let lastTime = performance.now();
  const frameTimes: number[] = [];

  const handleFrame = (time: number) => {
    frameTimes.push(time - lastTime);
    if (frameTimes.length > 10) frameTimes.shift();
    lastTime = time;
    if (running()) refreshLoop();
    const avgFrameTime =
      frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
    setRuntime((draft) => {
      draft.fps.B = Math.round(1000 / avgFrameTime);
    });
  };

  const refreshLoop = () => window.requestAnimationFrame(handleFrame);

  // Starts the rAF loop after mount; setRunning is a write, so it can't run
  // in setup or a cleanup registered there via a tracked effect.
  onSettled(() => {
    refreshLoop();
    return () => setRunning(false);
  });

  return (
    <Portal>
      <ContextMenu>
        <div
          class="absolute z-50 translate-y-(--y-pos) translate-x-(--x-pos)"
          style={{
            "--x-pos": `${dragState.xPos}px`,
            "--y-pos": `${dragState.yPos}px`,
          }}
        >
          <ContextMenuTrigger>
            <Card
              class="fancy-bg-card! handle cursor-move"
              onPointerDown={() =>
                setDragState((draft) => {
                  draft.isDragging = true;
                })
              }
            >
              <CardContent class="py-2 px-4 select-none pointer-events-none">
                <For each={Object.keys(runtime.fps)}>
                  {(key, i) => (
                    <div
                      class={`text-lg font-mono whitespace-pre font-bold ${
                        COLORS[i() % COLORS.length]
                      }`}
                    >
                      {key}: {runtime.fps[key]?.toString().padStart(4, " ")}
                    </div>
                  )}
                </For>
              </CardContent>
            </Card>
          </ContextMenuTrigger>
        </div>
        <ContextMenuPortal>
          <ContextMenuContent>
            <ContextMenuItem
              onSelect={() =>
                setPreferences((draft) => {
                  draft.showFps = false;
                })
              }
            >
              Close
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenuPortal>
      </ContextMenu>
    </Portal>
  );
}
