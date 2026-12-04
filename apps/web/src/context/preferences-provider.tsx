import { makePersisted } from "@solid-primitives/storage";
import { createResource, type ParentComponent, Show } from "solid-js";
import {
  createStore,
  produce,
  type SetStoreFunction,
  type Store,
} from "solid-js/store";
import { showToast } from "~/components/ui/toast";
import { SLOT_COUNT } from "~/lib/panafall-layout";
import { createEffect, type StoreSetter } from "~/lib/solid2";
import {
  type DaxIqConfig,
  type DaxRxConfig,
  type Preferences,
  PreferencesContext,
} from "./preferences";

const defaultDaxRxConfig = () => {
  const config: Record<number, DaxRxConfig> = {};
  for (let i = 1; i <= 8; i++) {
    config[i] = {
      enabled: false,
      outputDeviceId: "default",
      channelMode: "both",
      gain: 100,
    };
  }
  return config;
};

const defaultDaxIqConfig = () => {
  const config: Record<number, DaxIqConfig> = {};
  for (let i = 1; i <= 4; i++) {
    config[i] = {
      enabled: false,
      sampleRate: 24_000,
      outputDeviceId: "default",
    };
  }
  return config;
};

const getDefaults = (): Preferences => ({
  stationName: "",
  smoothScroll: true,
  mousewheelTuning: false,
  invertMousewheelTuning: false,
  enableBlurEffects: true,
  enableTransparencyEffects: true,
  showDisplayMarkers: true,
  guiClientId: null,
  networkMtu: 1450,
  panadapterOffset: -1,
  waterfallOffset: -1,
  midiMappings: [],
  spots: {
    enabled: true,
    levels: 3,
    position: 0,
    fontSize: 1,
    verticalSpacing: 20,
    overrideColor: null,
    overrideBackgroundColor: null,
  },
  peakStyle: "points",
  fillStyle: "solid",
  gradientStyle: "color",
  meterStyle: "smooth",
  sliceTxMeter: "power",
  theme: "dark",
  panBackgroundColor: "#02517e",
  showFps: false,
  sMeterEnabled: true,
  showTuningGuide: false,
  preventScreenSleep: false,
  panadapterSizes: Array.from(
    { length: SLOT_COUNT },
    () => [0.25, 0.75] as [number, number],
  ),
  radioPanelOpen: true,
  sidebarPanels: ["tx", "p-cw", "phone", "rx", "eq"],
  toolsPanelOpen: false,
  toolsPanel: "cwx",
  cwx: {
    live: false,
    macroHotkeys: true,
  },
  dvk: {
    playbackHotkeys: true,
    compactLayout: false,
  },
  showTxFilterInPan: true,
  dax: {
    rx: defaultDaxRxConfig(),
    iq: defaultDaxIqConfig(),
    tx: {
      enabled: false,
      inputDeviceId: "default",
      reducedBandwidth: true,
      channelMode: "both",
      autoGainControl: false,
      echoCancellation: false,
      noiseSuppression: false,
      voiceIsolation: false,
    },
  },
  remoteAudio: {
    rx: {
      enabled: true,
      outputDeviceId: "default",
    },
    tx: {
      enabled: true,
      inputDeviceId: "default",
      autoGainControl: true,
      echoCancellation: true,
      noiseSuppression: true,
      voiceIsolation: true,
    },
  },
  palette: {
    gradients: [
      {
        name: "SmartSDR",
        stops: [
          { color: "#000000", offset: 0.0 },
          { color: "#0000ff", offset: 0.15 },
          { color: "#00ffff", offset: 0.25 },
          { color: "#00ff00", offset: 0.35 },
          { color: "#ffff00", offset: 0.55 },
          { color: "#ff0000", offset: 0.9 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },
      {
        name: "SmartSDR + Purple",
        stops: [
          { color: "#000000", offset: 0.0 },
          { color: "#0000ff", offset: 0.15 },
          { color: "#00ffff", offset: 0.225 },
          { color: "#00ff00", offset: 0.3 },
          { color: "#ffff00", offset: 0.45 },
          { color: "#ff0000", offset: 0.6 },
          { color: "#ff00ff", offset: 0.75 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },

      {
        name: "Dark",
        stops: [
          { color: "#000000", offset: 0.0 },
          { color: "#0000ff", offset: 0.65 },
          { color: "#00ff00", offset: 0.9 },
          { color: "#ff0000", offset: 0.95 },
          { color: "#ffb6c1", offset: 1.0 },
        ],
      },
      {
        name: "Grayscale",
        stops: [
          { color: "#000000", offset: 0.0 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },
      {
        name: "Deuteranopia",
        stops: [
          { color: "#000000", offset: 0.0 },
          { color: "#083c6b", offset: 0.15 },
          { color: "#84a2d6", offset: 0.5 },
          { color: "#a59673", offset: 0.65 },
          { color: "#ffff00", offset: 0.75 },
          { color: "#ffff00", offset: 0.95 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },
      {
        name: "Tritanopia",
        stops: [
          { color: "#000000", offset: 0.0 },
          { color: "#004552", offset: 0.15 },
          { color: "#6bbad6", offset: 0.45 },
          { color: "#4a0818", offset: 0.46 },
          { color: "#ff0000", offset: 0.9 },
          { color: "#d67984", offset: 0.99 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },
      // {
      //   name: "Vintage Warm",
      //   stops: [
      //     { color: "#000000", offset: 0.0 },
      //     { color: "#1d4877", offset: 0.15 },
      //     { color: "#1ba4a1", offset: 0.25 },
      //     { color: "#1b8a5a", offset: 0.35 },
      //     { color: "#fbb021", offset: 0.55 },
      //     { color: "#ee3e32", offset: 0.6 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "Vintage Warm + Pink",
      //   stops: [
      //     { color: "#000000", offset: 0.0 },
      //     { color: "#1d4877", offset: 0.15 },
      //     { color: "#1ba4a1", offset: 0.225 },
      //     { color: "#1b8a5a", offset: 0.3 },
      //     { color: "#fbb021", offset: 0.45 },
      //     { color: "#f68838", offset: 0.525 },
      //     { color: "#ee3e32", offset: 0.6 },
      //     { color: "#f36a82", offset: 0.75 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "CMYK",
      //   stops: [
      //     { color: "#000000", offset: 0.0 },
      //     { color: "#00ffff", offset: 0.25 },
      //     { color: "#ffff00", offset: 0.5 },
      //     { color: "#ff00ff", offset: 0.75 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "RGB",
      //   stops: [
      //     { color: "#000000", offset: 0.0 },
      //     { color: "#0000ff", offset: 0.25 },
      //     { color: "#00ff00", offset: 0.5 },
      //     { color: "#ff0000", offset: 0.75 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "Solarized",
      //   stops: [
      //     { color: "#002b36", offset: 0.0 },
      //     { color: "#268bd2", offset: 0.15 },
      //     { color: "#2aa198", offset: 0.25 },
      //     { color: "#859900", offset: 0.35 },
      //     { color: "#b58900", offset: 0.55 },
      //     { color: "#dc322f", offset: 0.9 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "Solarized + Pink",
      //   stops: [
      //     { color: "#002b36", offset: 0.0 },
      //     { color: "#268bd2", offset: 0.15 },
      //     { color: "#2aa198", offset: 0.225 },
      //     { color: "#859900", offset: 0.3 },
      //     { color: "#b58900", offset: 0.45 },
      //     { color: "#cb4b16", offset: 0.525 },
      //     { color: "#dc322f", offset: 0.6 },
      //     { color: "#d33682", offset: 0.75 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "High Contrast",
      //   stops: [
      //     { color: "#000000", offset: 0.0 },
      //     { color: "#000080", offset: 0.15 },
      //     { color: "#00ffff", offset: 0.25 },
      //     { color: "#00ff00", offset: 0.3 },
      //     { color: "#ffff00", offset: 0.45 },
      //     { color: "#ff0000", offset: 0.6 },
      //     { color: "#ff00ff", offset: 0.75 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      // {
      //   name: "Contrasty",
      //   stops: [
      //     { color: "#000000", offset: 0.1 },
      //     // { color: "#400040", offset: 0.2 },
      //     { color: "#2a1049", offset: 0.2 },
      //     // { color: "#1f6a96", offset: 0.3 },
      //     { color: "#0090e2", offset: 0.4 },
      //     { color: "#009bb1", offset: 0.5 },
      //     { color: "#bedf0d", offset: 0.6 },
      //     // { color: "#ff0000", offset: 0.6 },
      //     { color: "#ff00ff", offset: 0.7 },
      //     { color: "#ffffff", offset: 1.0 },
      //   ],
      // },
      {
        name: "Spectral",
        stops: [
          { color: "#000000", offset: 0.1 },
          { color: "#330033", offset: 0.2 },
          { color: "#00ffff", offset: 0.3 },
          { color: "#ffff00", offset: 0.5 },
          { color: "#ff00ff", offset: 0.7 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },
      {
        name: "Aurora",
        stops: [
          { color: "#000000", offset: 0.1 },
          { color: "#5f2a84", offset: 0.2 },
          { color: "#524096", offset: 0.3 },
          { color: "#2082a6", offset: 0.4 },
          { color: "#01cbae", offset: 0.5 },
          { color: "#01efac", offset: 0.6 },
          // { color: "#ff0000", offset: 0.6 },
          // { color: "#ff00ff", offset: 0.7 },
          { color: "#ffffff", offset: 1.0 },
        ],
      },
    ],
  },
});

const deepMerge = <T extends object>(source: Partial<T>, target: T): T => {
  const targetRecord = target as Record<string, unknown>;
  for (const [key, value] of Object.entries(source)) {
    const targetValue = targetRecord[key];
    if (targetValue === value) continue;
    if (targetValue === undefined) {
      if (Array.isArray(target)) targetRecord[key] = value;
      continue;
    }
    targetRecord[key] =
      typeof value === "object" && value !== null
        ? deepMerge(value as object, targetValue as object)
        : value;
  }
  return target;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Returns only what differs from the defaults (undefined if nothing does), so
// users who never changed a pref pick up new defaults. Arrays are compared
// whole.
const diffFromDefaults = (value: unknown, defaults: unknown): unknown => {
  if (isPlainObject(value) && isPlainObject(defaults)) {
    const diff: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      const d = diffFromDefaults(v, defaults[key]);
      if (d !== undefined) diff[key] = d;
    }
    return Object.keys(diff).length > 0 ? diff : undefined;
  }
  return JSON.stringify(value) === JSON.stringify(defaults) ? undefined : value;
};

export const PreferencesProviderInner: ParentComponent<{
  getDefaults: () => Preferences;
}> = (props) => {
  // makePersisted (storage 4.x) drives the 1.x setter itself, so the store
  // stays on the 1.x API underneath and the app gets a 2.0-style draft setter.
  const [store, setStore] = createStore(props.getDefaults());
  // getDefaults builds a fresh object, so this copy is never written to.
  const defaults = props.getDefaults();
  const [preferences, setPersisted] = makePersisted<
    Preferences,
    [Store<Preferences>, SetStoreFunction<Preferences>]
  >([store, setStore], {
    name: "preferences",
    serialize: (prefs) =>
      JSON.stringify(diffFromDefaults(prefs, defaults) ?? {}),
    // populate any missing defaults, and clean up any deprecated/removed prefs
    deserialize: (data) => deepMerge(JSON.parse(data), props.getDefaults()),
  });
  const setPreferences: StoreSetter<Preferences> = (fn) =>
    setPersisted(produce(fn));

  createEffect(
    () => preferences.enableTransparencyEffects,
    (enableTransparencyEffects) => {
      document.documentElement.classList.toggle(
        "disable-transparency-effects",
        !enableTransparencyEffects,
      );
    },
  );

  createEffect(
    () => preferences.enableBlurEffects,
    (enableBlurEffects) => {
      document.documentElement.classList.toggle(
        "disable-blur-effects",
        !enableBlurEffects,
      );
    },
  );

  return (
    <PreferencesContext value={{ preferences, setPreferences }}>
      {props.children}
    </PreferencesContext>
  );
};

export const PreferencesProvider: ParentComponent = (props) => {
  const [serverDefaults] = createResource<Partial<Preferences>>(async () => {
    const defaults = getDefaults();
    try {
      const response = await fetch("/defaults.json");
      if (!response.ok) throw new Error(response.statusText);
      const serverDefaults = await response.json();
      for (const key in serverDefaults) {
        if (!(key in defaults)) {
          console.warn("Unknown key in serverDefaults:", key);
        }
      }
      if ("guiClientId" in serverDefaults) {
        console.warn(
          "serverDefaults contains guiClientId, which is not recommended!",
        );
      }
      return deepMerge(serverDefaults, defaults);
    } catch (err) {
      console.error(err);
      showToast({
        variant: "error",
        title: "Failed to load server defaults",
        description: String(err),
      });
      return defaults;
    }
  });

  return (
    <Show
      when={serverDefaults()}
      fallback={
        <div class="absolute top-1/2 left-1/2 -translate-1/2 border rounded-lg p-4">
          Loading...
        </div>
      }
    >
      {(serverDefaults) => (
        <PreferencesProviderInner
          getDefaults={() => deepMerge(serverDefaults(), getDefaults())}
        >
          {props.children}
        </PreferencesProviderInner>
      )}
    </Show>
  );
};
