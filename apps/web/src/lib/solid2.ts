import {
  type Accessor,
  type Context as Context1,
  createComponent,
  createComputed,
  createContext as createContext1,
  createEffect as createEffect1,
  createMemo as createMemo1,
  createSignal as createSignal1,
  ErrorBoundary,
  type JSX,
  type MemoOptions,
  mergeProps,
  on,
  onCleanup,
  onMount,
  type Signal,
  type SignalOptions,
  splitProps,
  untrack,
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

// biome-ignore lint/suspicious/noConfusingVoidType: matches the 2.0 signature
type DeriveFn<T> = (draft: T) => T | void;
type DeriveOptions = { key?: string | null };

// Function form (2.0's seeded derive): `derive` runs against a draft of the
// store, starting from `seed`, and re-runs whenever something it reads
// changes. It can mutate the draft, or return a replacement that is
// reconciled in by `key` (default "id"). Writes through the setter stick
// until the next re-run, as with createSignal(fn).
export function createStore<T extends object>(
  initialValue: T,
): [get: Store<T>, set: StoreSetter<T>];
export function createStore<T extends object>(
  derive: DeriveFn<T>,
  seed: T,
  options?: DeriveOptions,
): [get: Store<T>, set: StoreSetter<T>];
export function createStore<T extends object>(
  init: T | DeriveFn<T>,
  seed?: T,
  options?: DeriveOptions,
): [get: Store<T>, set: StoreSetter<T>] {
  const derive = typeof init === "function" ? (init as DeriveFn<T>) : null;
  const [store, setStore] = createStore1<T>(derive ? (seed as T) : (init as T));
  // biome-ignore lint/suspicious/noExplicitAny: 1.x setter overloads
  const set: StoreSetter<T> = (fn) => (setStore as any)(produce(fn));
  if (derive) {
    const key = options?.key === undefined ? "id" : options.key;
    // produce's draft reads are untracked, so only what `derive` reads from
    // elsewhere makes this re-run.
    createComputed(() => {
      let replacement: T | undefined;
      set((draft) => {
        const result = derive(draft);
        if (result !== undefined) replacement = result as T;
      });
      if (replacement !== undefined) {
        // biome-ignore lint/suspicious/noExplicitAny: 1.x setter overloads
        (setStore as any)(reconcile1(replacement, { key }));
      }
    });
  }
  return [store, set];
}

// Read-only derived store: createStore(fn, seed) without the setter.
export function createProjection<T extends object>(
  derive: DeriveFn<T>,
  seed: T,
  options?: DeriveOptions,
): Store<T> {
  return createStore(derive, seed, options)[0];
}

export function reconcile<T>(value: T, key: string | null = "id") {
  return (draft: T) => reconcile1(value, { key })(unwrap(draft));
}

export const snapshot = unwrap;

// A function argument always means a writable derived signal, as in 2.0: a
// write overrides the value until something `fn` reads changes, then `fn`
// re-runs (receiving the current value, written or derived, as `prev`).
export function createSignal<T>(): Signal<T | undefined>;
export function createSignal<T>(
  value: Exclude<T, (...args: never) => unknown>,
  options?: SignalOptions<T>,
): Signal<T>;
export function createSignal<T>(
  fn: (prev: T | undefined) => T,
  options?: SignalOptions<T>,
): Signal<T>;
export function createSignal<T>(
  init?: unknown,
  options?: SignalOptions<T>,
): Signal<T> {
  if (typeof init !== "function") return createSignal1(init as T, options);
  const fn = init as (prev: T | undefined) => T;
  // Placeholder only: createComputed below runs synchronously and sets it.
  const [get, set] = createSignal1<T>(undefined as T, options);
  createComputed(() => {
    const next = fn(untrack(get));
    set(() => next);
  });
  return [get, set];
}

// 2.0 drops the initial-value argument: options come second, and `prev`
// starts as undefined (seed it with a default parameter if needed).
export function createMemo<T>(
  compute: (prev: T | undefined) => T,
  options?: MemoOptions<T>,
): Accessor<T> {
  return createMemo1<T, T | undefined>(compute, undefined, options);
}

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

// 2.0 applies writes on a microtask; flush() applies them (and the DOM
// updates) immediately. 1.x already applies writes synchronously outside a
// batch, so there is nothing to do here.
export function flush(): void {}

// 2.0 runs `callback` once pending writes have been applied. 1.x has already
// applied them by the time this is called, so it runs right away.
export function onFlush(callback: () => void): void {
  callback();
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
