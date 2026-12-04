import type {
  NetworkQuality,
  RuntimeNetworkState,
} from "~/lib/network-telemetry";
import { createContext, type StoreSetter, useContext } from "~/lib/solid2";

export interface SliceSplitState {
  parent: string | null;
  child: string | null;
}

export interface RuntimeState {
  fps: Record<string, number>;
  split: Record<string, SliceSplitState>;
  network: RuntimeNetworkState;
  /** Whether the touch tuning panel is open. Targets the active slice. */
  tuningPanelOpen: boolean;
}

export type { NetworkQuality };

export const RuntimeContext = createContext<{
  runtime: RuntimeState;
  setRuntime: StoreSetter<RuntimeState>;
  historyBuffers: Map<string, OffscreenCanvas>;
}>();

export function useRuntime() {
  const ctx = useContext(RuntimeContext);
  if (!ctx) throw new Error("useRuntime must be used within <RuntimeProvider>");
  return ctx;
}
