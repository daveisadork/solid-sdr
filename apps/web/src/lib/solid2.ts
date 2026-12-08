// Solid 2.0 is installed: these are the real APIs. Call sites keep importing
// from here so this branch stays close to the 1.x prep branch, which shims
// the same names.
export {
  type Context,
  createContext,
  createEffect,
  createMemo,
  createProjection,
  createSignal,
  createStore,
  Errored,
  flush,
  merge,
  omit,
  onFlush,
  onSettled,
  reconcile,
  type Store,
  type StoreSetter,
  snapshot,
  useContext,
} from "solid-js";
