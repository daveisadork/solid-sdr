import type { ComponentProps } from "@solidjs/web";
import * as SegmentedControlPrimitive from "@ui-sdk/solid/segmented-control";
import type { Component } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

type SegmentedControlProps<TValue extends string = string> = Omit<
  Parameters<typeof SegmentedControlPrimitive.SegmentedControl<TValue>>[0],
  "class"
> & {
  class?: string | undefined;
};

const SegmentedControl = <TValue extends string = string>(
  props: SegmentedControlProps<TValue>,
) => {
  const others = omit(props, "class");
  return (
    <SegmentedControlPrimitive.SegmentedControl<TValue>
      class={cn(
        "relative isolate flex w-full select-none items-center justify-between rounded-md bg-input p-1 text-muted-foreground data-[orientation=vertical]:flex-col data-disabled:opacity-50 data-disabled:cursor-not-allowed",
        props.class,
      )}
      {...others}
    />
  );
};

type SegmentedControlIndicatorProps = Omit<
  ComponentProps<typeof SegmentedControlPrimitive.SegmentedControlIndicator>,
  "class"
> & {
  class?: string | undefined;
};

const SegmentedControlIndicator: Component<SegmentedControlIndicatorProps> = (
  props,
) => {
  const others = omit(props, "class");
  return (
    <SegmentedControlPrimitive.SegmentedControlIndicator
      class={cn(
        "absolute -z-1 top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) w-(--segmented-control-indicator-width) h-(--segmented-control-indicator-height) rounded-sm bg-primary transition-all not-data-visible:hidden data-[activation-direction=none]:transition-none",
        props.class,
      )}
      {...others}
    />
  );
};

type SegmentedControlItemProps = Omit<
  ComponentProps<typeof SegmentedControlPrimitive.SegmentedControlItem>,
  "class"
> & {
  class?: string | undefined;
};

const SegmentedControlItem: Component<SegmentedControlItemProps> = (props) => {
  const others = omit(props, "class");
  return (
    <SegmentedControlPrimitive.SegmentedControlItem
      class={cn(
        "relative inline-flex w-full items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium leading-none ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-disabled:pointer-events-none data-checked:text-primary-foreground data-checked:shadow-sm",
        props.class,
      )}
      {...others}
    />
  );
};

export {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
  type SegmentedControlProps,
};
