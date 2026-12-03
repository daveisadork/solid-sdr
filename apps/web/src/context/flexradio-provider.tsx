import * as ToastPrimitive from "@kobalte/core/toast";
import type {
  ConnectionProgressDetail,
  DisconnectedReason,
  DisplayMarkerStateChange,
  FlexWireMessage,
  RadioStateChange,
  SpotStateChange,
  Subscription,
} from "@repo/flexlib";
import {
  FlexClient,
  FlexCommandRejectedError,
  type FlexRadioDescriptor,
  type Radio,
} from "@repo/flexlib";
import { BridgeTransport } from "@repo/flexlib/bridge";
import { ReactiveMap } from "@solid-primitives/map";
import {
  createMemo,
  createSignal,
  onCleanup,
  type ParentComponent,
  Show,
} from "solid-js";
import { InfoItem } from "~/components/settings/common";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Timeline } from "~/components/ui/timeline";
import { showToast } from "~/components/ui/toast";
import { createEffect, createStore, flush, reconcile } from "~/lib/solid2";
import { useDebugMode } from "./debug-mode";
import {
  ConnectionStage,
  ConnectionState,
  FlexRadioContext,
  initialState,
  type SpotState,
} from "./flexradio";
import { usePreferences } from "./preferences";
import { useRtc } from "./rtc";

const WS_STATES = ["Connecting...", "Established", "Closing...", "Closed"];

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Makes `current` match `next` field by field, keeping `current` itself.
 *  Writes of an unchanged value don't notify, so assigning everything is fine. */
const syncObject = (current: Record<string, unknown>, next: object) => {
  Object.assign(current, next);
  for (const field of Object.keys(current))
    if (!(field in next)) delete current[field];
};

// TODO: investigate turning the remaining arrays of objects in radio state
// (filterPreset.ssb/cw/am/digital/rtty, radio.logModules, dvk.recordings) into
// records keyed by id, as was done for the other entities. They were left as
// arrays because they're nested inside another entity, where records are
// awkward.
/** Makes `current` match `next` position by position, keeping `current`
 *  itself. Object items are synced field by field (every array of objects in
 *  radio state is positional), other items are written only if they changed,
 *  and extra trailing items are removed. */
const syncArray = (current: unknown[], next: readonly unknown[]) => {
  next.forEach((value, i) => {
    const item = current[i];
    if (isPlainObject(item) && isPlainObject(value)) syncObject(item, value);
    else if (item !== value) current[i] = value;
  });
  if (current.length > next.length) current.splice(next.length);
};

/** Merges `diff` into `table[key]`, or stores it there if the entry is new.
 *  The radio resends lists like the profile names whenever they might have
 *  changed, so arrays are synced in place rather than replaced: an identical
 *  resend then writes nothing. */
const mergeInto = (
  table: Record<string, object | undefined>,
  key: string,
  diff: object,
) => {
  const existing = table[key] as Record<string, unknown> | undefined;
  if (!existing) {
    table[key] = diff;
    return;
  }
  for (const [field, value] of Object.entries(diff)) {
    const current = existing[field];
    if (Array.isArray(current) && Array.isArray(value))
      syncArray(current, value);
    else existing[field] = value;
  }
};

export const FlexRadioProvider: ParentComponent = (props) => {
  const [state, setState] = createStore(initialState());

  const isLicensed = (feature: string) =>
    state.status.featureLicense?.features?.[feature]?.enabled === true;
  const { preferences, setPreferences } = usePreferences();
  const { peerConnection, rtcState, signalingWsState } = useRtc();
  const [activeRadio, setActiveRadio] = createSignal<Radio | null>(null);
  const [alertMessage, setAlertMessage] = createSignal("");

  const spots = new ReactiveMap<string, SpotState>();

  let radioSubscriptions: Subscription[] = [];

  const teardownRadioConnection = (options?: { resetState?: boolean }) => {
    const { resetState = true } = options ?? {};
    cleanupRadioSubscriptions();
    const currentRadio = activeRadio();
    // Reset state BEFORE nulling the radio accessor: components resolve
    // controllers from state-held ids, so state must unmount them while the
    // radio can still satisfy the lookups.
    if (resetState) {
      setState(reconcile(initialState()));
      spots.clear();
      flush();
    }
    setActiveRadio(null);
    flush();
    currentRadio
      ?.disconnect()
      .then(() => console.log("disconnected"))
      .catch((error) =>
        console.error("Error closing flex radio session", error),
      );
  };

  const debug = useDebugMode();
  const flexClient = createMemo(() => {
    const pc = peerConnection();
    if (!pc || rtcState.connectionState !== "connected") return null;
    const transport = debug.wrapTransportIfEnabled(new BridgeTransport(pc));
    return new FlexClient({ transport });
  });

  const updateDiscoveryRadio = (descriptor?: FlexRadioDescriptor) => {
    if (!descriptor) return;
    setState(({ discoveredRadios }) => {
      const existing = discoveredRadios[descriptor.host];
      // Each discovery packet is a complete snapshot: reconcile so fields the
      // radio stopped reporting (e.g. guiClients after the last client
      // disconnects) are removed instead of merged over.
      if (existing) reconcile({ ...descriptor })(existing);
      else discoveredRadios[descriptor.host] = { ...descriptor };
    });
  };

  createEffect(flexClient, (client) => {
    if (!client) return;

    const clientSubscriptions = [
      client.on("radioDiscovered", (radio) =>
        updateDiscoveryRadio(radio.descriptor),
      ),
      client.on("radioUpdated", (radio) =>
        updateDiscoveryRadio(radio.descriptor),
      ),
      client.on("radioLost", (radio) =>
        setState(({ discoveredRadios }) => {
          delete discoveredRadios[radio.endpoint.host];
        }),
      ),
    ];

    client.startDiscovery().catch((error) => {
      console.error("Failed to start discovery session", error);
    });

    return () => {
      console.debug("Cleaning up discovery subscriptions and session");
      for (const sub of clientSubscriptions) sub.unsubscribe();
      client
        .stopDiscovery()
        .catch((error) =>
          console.error("Failed to stop discovery session", error),
        );
    };
  });

  const cleanupRadioSubscriptions = () => {
    for (const sub of radioSubscriptions) sub.unsubscribe();
    radioSubscriptions = [];
  };

  const handleSpotChange = (change: SpotStateChange) => {
    if (change.removed) {
      const callsign = state.status.spot[change.id].callsign;
      setState(({ status }) => {
        delete status.spot[change.id];
      });
      if (spots.get(callsign)?.id === change.id) {
        spots.delete(callsign);
      }
    } else {
      // TODO(solid 2): this reads the spot back right after writing it. In 2.0
      // writes apply on a microtask, so a new spot isn't in `state` yet and
      // `.callsign` throws. Fix: take the callsign from the draft inside the
      // setter, and make `spots` map callsign -> spot id (its one consumer,
      // calculateLayout in spots.tsx, looks the spot up by id). Needs testing
      // on a machine that receives spots.
      setState(({ status }) => {
        mergeInto(status.spot, change.id, change.diff);
      });
      const callsign = state.status.spot[change.id].callsign;
      if (spots.get(callsign)?.id !== change.id) {
        spots.set(callsign, state.status.spot[change.id]);
      }
    }
  };

  const handleDisplayMarkerChange = (change: DisplayMarkerStateChange) => {
    setState(({ status }) => {
      const groups = status.displayMarker;
      if (change.removed) {
        delete groups[change.group]?.[change.id];
        return;
      }
      if (!groups[change.group]) groups[change.group] = {};
      // Re-read rather than keep the {} above: that's the plain object, and
      // writes to it would skip the store's change tracking.
      mergeInto(groups[change.group], change.id, change.diff);
    });
  };

  const handleStateChange = (change: RadioStateChange) => {
    try {
      switch (change.entity) {
        case "spot":
          handleSpotChange(change);
          break;
        case "displayMarker":
          handleDisplayMarkerChange(change);
          break;
        case "apd":
        case "cwx":
        case "dvk":
        case "featureLicense":
        case "filterPreset":
        case "radio":
          // singleton entities are never removed
          if (!change.removed)
            setState(({ status }) => {
              mergeInto(
                status as unknown as Record<string, object | undefined>,
                change.entity,
                change.diff,
              );
            });
          break;
        case "unknown":
          console.warn("Unknown state change", change);
          break;
        default:
          setState(({ status }) => {
            const table: Record<string, object | undefined> =
              status[change.entity];
            if (change.removed) delete table[change.id];
            else mergeInto(table, change.id, change.diff);
          });
          break;
      }
    } catch (err) {
      console.error("Failed to update state", change, err);
    }
  };

  createEffect(
    () => state.connectModal.status === ConnectionState.connecting,
    (isConnecting) => {
      if (!isConnecting) return;

      const handle = setTimeout(() => {
        console.warn("Connection timed out");
        showToast({
          description: "Connection timed out",
          variant: "error",
        });
        disconnect();
      }, 15_000);
      return () => clearTimeout(handle);
    },
  );

  const sendCommand = async (command: string) => {
    const currentRadio = activeRadio();
    if (!currentRadio) {
      throw new Error("Not connected to a Flex radio");
    }
    try {
      const response = await currentRadio.command(command);
      return {
        response: response.code ?? (response.accepted ? 0 : 1),
        message: response.message ?? "",
        debugOutput: response.raw,
      };
    } catch (error) {
      if (error instanceof FlexCommandRejectedError) {
        showToast({
          description: error.message,
          variant: "error",
        });
      }
      throw error;
    }
  };

  const previousToasts: Record<string, number> = {};

  const handleFlexMessage = (message: FlexWireMessage) => {
    switch (message.kind) {
      case "notice":
        // this keeps us from spamming duplicate messages
        if (message.text in previousToasts) {
          ToastPrimitive.toaster.dismiss(previousToasts[message.text]);
        }
        switch (message.severity) {
          case "info":
            console.info(message.text);
            previousToasts[message.text] = showToast({
              description: message.text,
              variant: message.severity,
            });
            break;
          case "warning":
            console.warn(message.text);
            previousToasts[message.text] = showToast({
              description: message.text,
              variant: message.severity,
            });
            break;
          case "error": {
            console.error(message.text);
            previousToasts[message.text] = showToast({
              description: message.text,
              variant: message.severity,
            });
            break;
          }
          case "fatal": {
            console.error(message.text);
            setAlertMessage(message.text);
            break;
          }
          default:
            console.log(message.text);
            previousToasts[message.text] = showToast({
              description: message.text,
            });
        }
        break;
      case "reply":
        switch (message.level) {
          case "info":
            console.info("Command reply", message.raw);
            break;
          case "warning":
            console.warn("Command reply", message.raw);
            break;
          case "error":
          case "fatal":
            console.error("Command reply", message.raw);
            break;
        }
        break;
    }
  };

  const disconnect = (reason?: DisconnectedReason) => {
    if (reason) {
      showToast({
        title: "Disconnected by another client",
        description: `Reason: ${reason.replaceAll("_", " ")}`,
        variant: "warning",
      });
    }
    teardownRadioConnection();
  };

  const attachRadioListeners = (
    radio: Radio,
    handleProgress: (progress: ConnectionProgressDetail) => void,
  ) => {
    cleanupRadioSubscriptions();
    radioSubscriptions = [
      radio.on("change", handleStateChange),
      radio.on("message", handleFlexMessage),
      radio.on("connectingProgress", handleProgress),
      radio.on("ready", () => handleProgress({ stage: "ready" })),
      radio.on("disconnected", disconnect),
    ];
  };

  const connect = async (addr: { host: string; port: number }) => {
    console.log("Connecting to", addr);
    setState((draft) => {
      Object.assign(draft.connectModal, {
        status: ConnectionState.connecting,
        selectedRadio: addr.host,
        stage: ConnectionStage.TCP,
      });
    });
    const client = flexClient();
    if (!client) return;
    const radio = client.radioByEndpoint(addr);
    if (!radio?.serial) {
      showToast({
        description: "Selected radio is unavailable",
        variant: "error",
      });
      setState((draft) => {
        Object.assign(draft.connectModal, {
          status: ConnectionState.disconnected,
          selectedRadio: null,
          stage: ConnectionStage.TCP,
        });
      });
      return;
    }
    if (!radio) {
      showToast({
        description: "Selected radio handle is unavailable",
        variant: "error",
      });
      setState((draft) => {
        Object.assign(draft.connectModal, {
          status: ConnectionState.disconnected,
          selectedRadio: null,
          stage: ConnectionStage.TCP,
        });
      });
      return;
    }

    const handleProgress = (progress: ConnectionProgressDetail) => {
      switch (progress.stage) {
        case "tcp":
          setState((draft) => {
            draft.connectModal.stage = ConnectionStage.TCP;
          });
          break;
        case "sync":
          setState((draft) => {
            draft.connectModal.stage = ConnectionStage.Data;
          });
          break;
        case "udp":
          setState((draft) => {
            draft.connectModal.stage = ConnectionStage.UDP;
          });
          break;
        case "ready":
          setState((draft) => {
            draft.connectModal.stage = ConnectionStage.Done;
            draft.connectModal.status = ConnectionState.connected;
          });
          break;
      }
    };

    attachRadioListeners(radio, handleProgress);
    setActiveRadio(radio);
    try {
      await radio.connect({
        clientInfo: {
          isGui: true,
          program: "SolidSDR",
          guiClientId: preferences.guiClientId,
          station: preferences.stationName,
        },
        networkMtu: preferences.networkMtu,
      });
    } catch (error) {
      console.error("Failed to connect to radio", error);
      showToast({
        description: "Failed to connect to radio",
        variant: "error",
      });
      setState((draft) => {
        draft.connectModal.status = ConnectionState.disconnected;
        draft.connectModal.selectedRadio = null;
        draft.connectModal.stage = ConnectionStage.TCP;
        draft.clientHandle = null;
        draft.clientHandleInt = null;
      });
      cleanupRadioSubscriptions();
      if (activeRadio() === radio) {
        setActiveRadio(null);
      }
      try {
        await radio.disconnect();
      } catch (closeError) {
        console.error("Error while closing failed session", closeError);
      }
      return;
    }
    setState((draft) => {
      draft.clientHandle = radio.clientHandle;
      draft.clientHandleInt = radio.clientHandle
        ? parseInt(radio.clientHandle, 16)
        : null;
    });
    // Tearing down a connection clears radio.clientId. Persisting that null
    // would make the next connect send a bare "client gui", and the radio
    // answers that by minting a new id with an all-default settings record.
    if (radio.clientId) {
      setPreferences((draft) => {
        draft.guiClientId = radio.clientId;
      });
    }
  };

  onCleanup(() => {
    teardownRadioConnection({ resetState: false });
  });

  createEffect(activeRadio, (radio) => {
    globalThis.radio = radio;
  });

  globalThis.state = state;
  globalThis.sendCommand = sendCommand; // Expose for debugging

  const bands = new ReactiveMap<string, string>([
    ["160", "160m"],
    ["80", "80m"],
    ["60", "60m"],
    ["40", "40m"],
    ["30", "30m"],
    ["20", "20m"],
    ["17", "17m"],
    ["15", "15m"],
    ["12", "12m"],
    ["10", "10m"],
    ["6", "6m"],
    ["33", "WWV"],
    ["34", "GEN"],
    ["2200", "2200m"],
    ["630", "630m"],
  ]);

  createEffect(
    () =>
      new Map<string, string>(
        Object.values(state.status.xvtr)
          .filter(({ valid }) => valid)
          .toSorted((a, b) => a.order - b.order)
          .map(({ id, name }) => [`x${id}`, name]),
      ),
    (xvtrBands) => {
      for (const band of bands.keys()) {
        if (band.startsWith("x") && !xvtrBands.has(band)) bands.delete(band);
      }
      for (const [key, value] of xvtrBands) {
        bands.set(key, value);
      }
    },
  );

  return (
    <>
      <Show
        when={flexClient()}
        fallback={
          <Card class="w-sm max-w-[95%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <CardHeader>
              <CardTitle>Initializing</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline
                items={[
                  {
                    title: "WebSocket",
                    description: WS_STATES[signalingWsState()],
                  },
                  {
                    title: "WebRTC",
                    description: (
                      <>
                        <InfoItem
                          label="Connection State"
                          value={rtcState.connectionState}
                        />
                        <InfoItem
                          label="Signaling State"
                          value={rtcState.signalingState}
                        />
                        <InfoItem
                          label="ICE Gathering State"
                          value={rtcState.iceGatheringState}
                        />
                        <InfoItem
                          label="ICE Conn State"
                          value={rtcState.iceConnectionState}
                        />
                      </>
                    ),
                  },
                ]}
                activeItem={[
                  true,
                  signalingWsState() === 1,
                  rtcState.connectionState === "connected",
                ].lastIndexOf(true)}
              />
            </CardContent>
          </Card>
        }
      >
        {(client) => (
          <FlexRadioContext
            value={{
              spots,
              state,
              setState,
              sendCommand,
              connect,
              disconnect,
              bands,
              isLicensed,
              radio: activeRadio,
              client,
            }}
          >
            {props.children}
          </FlexRadioContext>
        )}
      </Show>
      <AlertDialog
        open={Boolean(alertMessage())}
        onOpenChange={(isOpen) => {
          if (!isOpen) setAlertMessage("");
        }}
      >
        <AlertDialogContent class="border-error-foreground">
          <AlertDialogTitle>Fatal Error</AlertDialogTitle>
          <AlertDialogDescription>{alertMessage()}</AlertDialogDescription>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
