import type { ComponentProps } from "@solidjs/web";
import type { Component } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

const Label: Component<ComponentProps<"label">> = (props) => {
  const others = omit(props, "class");
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: generic wrapper component; consumers provide for= or nest the control
    <label
      class={cn(
        "font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        props.class,
      )}
      {...others}
    />
  );
};

export { Label };
