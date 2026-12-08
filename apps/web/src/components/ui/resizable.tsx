import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as ResizablePrimitive from "@kobalte/core/resizable";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { omit } from "~/lib/solid2";

import { cn } from "~/lib/utils";

type ResizableProps = Omit<
  PolymorphicProps<"div", ResizablePrimitive.RootProps<"div">>,
  "class"
> & {
  class?: string;
};

// Kobalte's Root and Panel read `children` twice (a typeof check, then the
// render), which creates our children twice; the first copy is never mounted
// or disposed. Passing a function child makes both reads return the same
// function, so our children are created once.
const Resizable = (props: ResizableProps) => {
  const rest = omit(props, "class", "children");
  return (
    <ResizablePrimitive.Root
      {...rest}
      class={cn(
        "flex size-full data-[orientation=vertical]:flex-col",
        props.class,
      )}
    >
      {() => props.children as JSX.Element}
    </ResizablePrimitive.Root>
  );
};

const ResizablePanel = (
  props: ComponentProps<typeof ResizablePrimitive.Panel>,
) => {
  const rest = omit(props, "children");
  return (
    <ResizablePrimitive.Panel {...rest}>
      {() => props.children as JSX.Element}
    </ResizablePrimitive.Panel>
  );
};

type ResizableHandleProps = Omit<
  ComponentProps<typeof ResizablePrimitive.Handle>,
  "class"
> & {
  class?: string;
  withHandle?: boolean;
};

const ResizableHandle = (props: ResizableHandleProps) => {
  const rest = omit(props, "class", "withHandle");
  return (
    <ResizablePrimitive.Handle
      {...rest}
      class={cn(
        "relative flex w-px shrink-0 items-center justify-center bg-border after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 data-[orientation=vertical]:h-px data-[orientation=vertical]:w-full data-[orientation=vertical]:after:left-0 data-[orientation=vertical]:after:h-1 data-[orientation=vertical]:after:w-full data-[orientation=vertical]:after:-translate-y-1/2 data-[orientation=vertical]:after:translate-x-0 [&[data-orientation=vertical]>div]:rotate-90",
        props.class,
      )}
    >
      <Show when={props.withHandle}>
        <div class="z-10 flex h-4 w-3 items-center justify-center rounded-sm border bg-border">
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="size-2.5"
          >
            <path d="M9 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
            <path d="M9 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
            <path d="M9 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
            <path d="M15 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
            <path d="M15 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
            <path d="M15 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
          </svg>
        </div>
      </Show>
    </ResizablePrimitive.Handle>
  );
};

export { Resizable, ResizableHandle, ResizablePanel };
