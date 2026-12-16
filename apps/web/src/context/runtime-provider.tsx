import { createPageVisibility } from "@solid-primitives/page-visibility";
import { createSignal, type ParentComponent } from "solid-js";
import {
  createInitialNetworkState,
  NetworkTelemetryAggregator,
  type ServerNetworkDiagnosticsPayload,
} from "~/lib/network-telemetry";
import { createEffect, createMemo, createStore, reconcile } from "~/lib/solid2";
import useFlexRadio from "./flexradio";
import { usePreferences } from "./preferences";
import { useRtc } from "./rtc";
import { RuntimeContext, type RuntimeState } from "./runtime";

const RTC_STATS_INTERVAL_MS = 1_000;
const END_TO_END_PING_INTERVAL_MS = 2_000;

type SignalingDiagnosticsMessage = {
  type: "networkDiagnostics";
  payload: ServerNetworkDiagnosticsPayload;
};

export const RuntimeProvider: ParentComponent = (props) => {
  const { state, radio } = useFlexRadio();
  const { peerConnection, signalingWs } = useRtc();
  const { preferences } = usePreferences();
  const [runtime, setRuntime] = createStore<RuntimeState>({
    fps: {},
    split: {},
    network: createInitialNetworkState(),
    tuningPanelOpen: false,
  });

  const historyBuffers = new Map<string, OffscreenCanvas>();

  const visible = createPageVisibility();
  const [wakeLock, setWakeLock] = createSignal<WakeLockSentinel>();
  const networkTelemetry = new NetworkTelemetryAggregator();
  let endToEndPingInFlight = false;

  const syncNetwork = () =>
    setRuntime((draft) => {
      reconcile(networkTelemetry.snapshot())(draft.network);
    });

  const resetNetwork = () => {
    endToEndPingInFlight = false;
    networkTelemetry.reset();
    syncNetwork();
  };

  createEffect(
    () => Object.keys(state.status.waterfall),
    (waterfallIds) => {
      for (const id of historyBuffers.keys()) {
        if (!waterfallIds.includes(id)) historyBuffers.delete(id);
      }
    },
  );

  createEffect(
    () => ({
      isVisible: visible(),
      enabled: preferences.preventScreenSleep && state.clientHandle,
      wakeLock: wakeLock(),
    }),
    ({ isVisible, wakeLock, enabled }) => {
      if (!enabled) {
        wakeLock?.release();
        return;
      }
      if (wakeLock?.released !== false && isVisible) {
        navigator.wakeLock?.request("screen").then(setWakeLock);
      }
    },
  );

  createEffect(
    () => new Set(Object.keys(state.status.slice)),
    (slices) => {
      setRuntime(({ split }) => {
        Object.entries(split).forEach(([key, value]) => {
          const partner = value.child ?? value.parent;
          if (!(slices.has(key) && partner != null && slices.has(partner))) {
            delete split[key];
          }
        });
      });
    },
  );

  createEffect(
    () => ({
      activeRadio: radio(),
      clientHandle: state.clientHandle,
    }),
    ({ activeRadio, clientHandle }) => {
      if (!activeRadio || !clientHandle) {
        resetNetwork();
        return;
      }

      resetNetwork();

      const interval = setInterval(() => {
        networkTelemetry.updateRadioLoss(
          activeRadio.networkDiagnosticsSnapshot(),
        );
        syncNetwork();
      }, RTC_STATS_INTERVAL_MS);

      return () => clearInterval(interval);
    },
  );

  createEffect(
    () => ({
      pc: peerConnection(),
      clientHandle: state.clientHandle,
      activeRadio: radio(),
    }),
    ({ pc, activeRadio, clientHandle }) => {
      if (!pc || !activeRadio || !clientHandle) {
        networkTelemetry.reset();
        syncNetwork();
        return;
      }

      const sampleRtcStats = () => {
        pc.getStats()
          .then((report) => {
            networkTelemetry.updateRtcReport(report);
            syncNetwork();
          })
          .catch((error) => {
            console.warn("Failed to read RTC stats", error);
          });
      };

      sampleRtcStats();
      const interval = setInterval(sampleRtcStats, RTC_STATS_INTERVAL_MS);
      return () => clearInterval(interval);
    },
  );

  createEffect(
    () => ({
      activeRadio: radio(),
      clientHandle: state.clientHandle,
    }),
    ({ activeRadio, clientHandle }) => {
      if (!activeRadio || !clientHandle) {
        endToEndPingInFlight = false;
        return;
      }

      const runPing = () => {
        if (endToEndPingInFlight) return;

        endToEndPingInFlight = true;
        const startedAt = performance.now();
        activeRadio
          .command("ping")
          .then(() => {
            networkTelemetry.updateEndToEndRtt(
              Math.round(performance.now() - startedAt),
            );
            syncNetwork();
          })
          .catch((error) => {
            console.warn("End-to-end ping failed", error);
          })
          .finally(() => {
            endToEndPingInFlight = false;
          });
      };

      runPing();
      const interval = setInterval(runPing, END_TO_END_PING_INTERVAL_MS);
      return () => {
        clearInterval(interval);
        endToEndPingInFlight = false;
      };
    },
  );

  const wsOnMessage = createMemo(() => {
    if (!state.clientHandle || !radio()) return;
    return (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(event.data) as SignalingDiagnosticsMessage;
        if (parsed.type !== "networkDiagnostics") return;

        networkTelemetry.updateServerDiagnostics(parsed.payload);
        syncNetwork();
      } catch (err) {
        console.error("Failed to parse signaling message", err);
      }
    };
  });

  createEffect(wsOnMessage, (onMessage) => {
    if (!onMessage) return;
    signalingWs.addEventListener("message", onMessage);
    return () => signalingWs.removeEventListener("message", onMessage);
  });

  return (
    <RuntimeContext value={{ runtime, setRuntime, historyBuffers }}>
      {props.children}
    </RuntimeContext>
  );
};
