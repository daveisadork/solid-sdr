import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as SwitchPrimitive from "@kobalte/core/switch";
import type { JSX, ValidComponent } from "@solidjs/web";

import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

const Switch = SwitchPrimitive.Root;
const SwitchErrorMessage = SwitchPrimitive.ErrorMessage;

type SwitchDescriptionProps = SwitchPrimitive.SwitchDescriptionProps & {
  class?: string | undefined;
};

const SwitchDescription = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, SwitchDescriptionProps>,
) => {
  const others = omit(props as SwitchDescriptionProps, "class");
  return (
    <SwitchPrimitive.Description
      class={cn("text-muted-foreground text-xs", props.class)}
      {...others}
    />
  );
};

type SwitchControlProps = SwitchPrimitive.SwitchControlProps & {
  class?: string | undefined;
  children?: JSX.Element;
};

const SwitchControl = <T extends ValidComponent = "input">(
  props: PolymorphicProps<T, SwitchControlProps>,
) => {
  const others = omit(props as SwitchControlProps, "class", "children");
  return (
    <>
      <SwitchPrimitive.Input
        class={cn(
          "[&:focus-visible+div]:outline-none [&:focus-visible+div]:ring-2 [&:focus-visible+div]:ring-ring [&:focus-visible+div]:ring-offset-2 [&:focus-visible+div]:ring-offset-background",
          props.class,
        )}
      />
      <SwitchPrimitive.Control
        class={cn(
          "inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-input transition-[color,background-color,box-shadow] data-disabled:cursor-not-allowed data-checked:bg-primary data-disabled:opacity-50",
          props.class,
        )}
        {...others}
      >
        {props.children}
      </SwitchPrimitive.Control>
    </>
  );
};

type SwitchThumbProps = SwitchPrimitive.SwitchThumbProps & {
  class?: string | undefined;
};

const SwitchThumb = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, SwitchThumbProps>,
) => {
  const others = omit(props as SwitchThumbProps, "class");
  return (
    <SwitchPrimitive.Thumb
      class={cn(
        "pointer-events-none block size-5 translate-x-0 rounded-full bg-background shadow-lg ring-0 transition-transform data-checked:translate-x-5",
        props.class,
      )}
      {...others}
    />
  );
};

type SwitchLabelProps = SwitchPrimitive.SwitchLabelProps & {
  class?: string | undefined;
};

const SwitchLabel = <T extends ValidComponent = "label">(
  props: PolymorphicProps<T, SwitchLabelProps>,
) => {
  const others = omit(props as SwitchLabelProps, "class");
  return (
    <SwitchPrimitive.Label
      class={cn(
        "font-medium leading-none data-disabled:cursor-not-allowed data-disabled:opacity-70",
        props.class,
      )}
      {...others}
    />
  );
};

export {
  Switch,
  SwitchControl,
  SwitchDescription,
  SwitchErrorMessage,
  SwitchLabel,
  SwitchThumb,
};
