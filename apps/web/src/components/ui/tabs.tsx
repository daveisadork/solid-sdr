import type { ComponentProps } from "@solidjs/web";
import * as TabsPrimitive from "@ui-sdk/solid/tabs";
import type { Component } from "solid-js";

import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

export const Tabs = TabsPrimitive.Tabs;

type TabsListProps = Omit<
  ComponentProps<typeof TabsPrimitive.TabsList>,
  "class"
> & {
  class?: string | undefined;
};

export const TabsList: Component<TabsListProps> = (props) => {
  const others = omit(props, "class");
  return (
    <TabsPrimitive.TabsList
      class={cn(
        "relative isolate inline-flex h-10 items-center justify-center rounded-md bg-input p-1 text-muted-foreground",
        props.class,
      )}
      {...others}
    />
  );
};

type TabsTabProps = Omit<
  ComponentProps<typeof TabsPrimitive.TabsTab>,
  "class"
> & {
  class?: string | undefined;
};

export const TabsTab: Component<TabsTabProps> = (props) => {
  const others = omit(props, "class");
  return (
    <TabsPrimitive.TabsTab
      class={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:text-primary-foreground data-selected:shadow-sm",
        props.class,
      )}
      {...others}
    />
  );
};

type TabsPanelProps = Omit<
  ComponentProps<typeof TabsPrimitive.TabsPanel>,
  "class"
> & {
  class?: string | undefined;
};

export const TabsPanel: Component<TabsPanelProps> = (props) => {
  const others = omit(props, "class");
  return (
    <TabsPrimitive.TabsPanel
      class={cn(
        "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        props.class,
      )}
      {...others}
    />
  );
};

type TabsIndicatorProps = Omit<
  ComponentProps<typeof TabsPrimitive.TabsIndicator>,
  "class"
> & {
  class?: string | undefined;
};

export const TabsIndicator: Component<TabsIndicatorProps> = (props) => {
  const others = omit(props, "class");
  return (
    <TabsPrimitive.TabsIndicator
      class={cn(
        "absolute -z-1 top-(--active-tab-top) left-(--active-tab-left) w-(--active-tab-width) h-(--active-tab-height) rounded-sm bg-primary transition-all not-data-visible:hidden data-[activation-direction=none]:transition-none",
        props.class,
      )}
      {...others}
    />
  );
};

