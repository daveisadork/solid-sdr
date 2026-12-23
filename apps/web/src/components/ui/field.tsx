import type { ComponentProps } from "@solidjs/web";
import * as FieldPrimitive from "@ui-sdk/solid/field";
import type { Component } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

type FieldProps = Omit<ComponentProps<typeof FieldPrimitive.Field>, "class"> & {
  class?: string | undefined;
};

const Field: Component<FieldProps> = (props) => {
  const others = omit(props, "class");
  return (
    <FieldPrimitive.Field
      class={cn("flex w-full flex-col gap-2", props.class)}
      {...others}
    />
  );
};

type FieldLabelProps = Omit<
  ComponentProps<typeof FieldPrimitive.FieldLabel>,
  "class"
> & {
  class?: string | undefined;
};

const FieldLabel: Component<FieldLabelProps> = (props) => {
  const others = omit(props, "class");
  return (
    <FieldPrimitive.FieldLabel
      class={cn(
        "text-sm font-medium leading-none data-disabled:opacity-50",
        props.class,
      )}
      {...others}
    />
  );
};

export { Field, FieldLabel };
