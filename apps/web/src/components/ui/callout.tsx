import type { ComponentProps } from "@solidjs/web";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type { Component } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

const calloutVariants = cva("rounded-md border-l-4 p-2 pl-4", {
  variants: {
    variant: {
      default: "border-info-foreground bg-info text-info-foreground",
      success: "border-success-foreground bg-success text-success-foreground",
      warning: "border-warning-foreground bg-warning text-warning-foreground",
      error: "border-error-foreground bg-error text-error-foreground",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

type CalloutProps = ComponentProps<"div"> &
  VariantProps<typeof calloutVariants>;

const Callout: Component<CalloutProps> = (props) => {
  const others = omit(props, "class", "variant");
  return (
    <div
      class={cn(calloutVariants({ variant: props.variant }), props.class)}
      {...others}
    />
  );
};

const CalloutTitle: Component<ComponentProps<"h3">> = (props) => {
  const others = omit(props, "class");
  return <h3 class={cn("font-semibold", props.class)} {...others} />;
};

const CalloutContent: Component<ComponentProps<"div">> = (props) => {
  const others = omit(props, "class");
  return <div class={cn("mt-2", props.class)} {...others} />;
};

export { Callout, CalloutContent, CalloutTitle };
