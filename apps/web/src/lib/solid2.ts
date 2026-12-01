import {
  type Context as Context1,
  createComponent,
  createContext as createContext1,
  createEffect as createEffect1,
  ErrorBoundary,
  type JSX,
  mergeProps,
  on,
  onCleanup,
  onMount,
  splitProps,
  useContext as useContext1,
} from "solid-js";
import {
  createStore as createStore1,
  produce,
  reconcile as reconcile1,
  unwrap,
} from "solid-js/store";

// Solid 2.0 interfaces on top of Solid 1.x. Call sites use the 2.0 form; when
// we upgrade, these imports switch to the real ones and the call sites stay.

export type Store<T> = T;
export type StoreSetter<T> = (fn: (draft: T) => void) => void;

export function createStore<T extends object>(
  initialValue: T,
): [get: Store<T>, set: StoreSetter<T>] {
  const [store, setStore] = createStore1<T>(initialValue);
  // biome-ignore lint/suspicious/noExplicitAny: 1.x setter overloads
  return [store, (fn) => (setStore as any)(produce(fn))];
}

export function reconcile<T>(value: T, key: string | null = "id") {
  return (draft: T) => reconcile1(value, { key })(unwrap(draft));
}

export const snapshot = unwrap;

export function createEffect<T>(
  compute: (prev: T | undefined) => T,
  // biome-ignore lint/suspicious/noConfusingVoidType: matches the 2.0 signature
  effect: (value: T, prev?: T) => void | (() => void),
  options?: { defer?: boolean },
): void {
  let prev: T | undefined;
  createEffect1(
    on(
      () => (prev = compute(prev)),
      (value, last) => {
        const cleanup = effect(value, last);
        if (cleanup) onCleanup(cleanup);
      },
      { defer: options?.defer },
    ),
  );
}

export function onSettled(
  // biome-ignore lint/suspicious/noConfusingVoidType: matches the 2.0 signature
  callback: () => void | (() => void),
): void {
  onMount(() => {
    const cleanup = callback();
    if (cleanup) onCleanup(cleanup);
  });
}

export const merge = mergeProps;

// biome-ignore lint/suspicious/noExplicitAny: matches splitProps; interface props lack index signatures
export function omit<T extends Record<any, any>, K extends keyof T>(
  props: T,
  ...keys: K[]
) {
  return splitProps(props, keys)[1];
}

type ProviderProps<T> = { value: T; children: JSX.Element };

export type Context<T> = Context1<T> &
  ((props: ProviderProps<T>) => JSX.Element);

export function createContext<T>(defaultValue?: T): Context<T> {
  const context = createContext1<T>(defaultValue as T);
  const Provider = (props: ProviderProps<T>) =>
    createComponent(context.Provider, props);
  return Object.assign(Provider, context);
}

export function useContext<T>(context: Context<T>): T {
  return useContext1(context);
}

export function Errored(props: {
  fallback:
    | JSX.Element
    | ((err: () => unknown, reset: () => void) => JSX.Element);
  children: JSX.Element;
}): JSX.Element {
  return createComponent(ErrorBoundary, {
    get fallback() {
      const fallback = props.fallback;
      return typeof fallback === "function"
        ? (err: unknown, reset: () => void) => fallback(() => err, reset)
        : fallback;
    },
    get children() {
      return props.children;
    },
  });
}
