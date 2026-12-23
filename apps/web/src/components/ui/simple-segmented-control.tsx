import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { omit } from "~/lib/solid2";
import { Field, FieldLabel } from "./field";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
  type SegmentedControlProps,
} from "./segmented-control";

type SimpleSegmentedControlOption<TValue extends string> =
  | TValue
  | { value: TValue; label: JSX.Element; disabled?: boolean };

type SimpleSegmentedControlProps<TValue extends string> = Omit<
  SegmentedControlProps<TValue>,
  "children" | "onValueChange"
> & {
  label?: JSX.Element;
  // NoInfer keeps a plain string[] literal from widening TValue past `value`.
  options: readonly NoInfer<SimpleSegmentedControlOption<TValue>>[];
  onValueChange?: (value: TValue) => void;
};

export const SimpleSegmentedControl = <TValue extends string = string>(
  props: SimpleSegmentedControlProps<TValue>,
) => {
  const controlProps = omit(
    props,
    "class",
    "label",
    "options",
    "disabled",
    "onValueChange",
  );

  const options = () =>
    props.options.map((option) =>
      typeof option === "string" ? { value: option, label: option } : option,
    );

  return (
    <Field class={props.class} disabled={props.disabled}>
      <Show when={props.label}>
        <FieldLabel>{props.label}</FieldLabel>
      </Show>
      <SegmentedControl<TValue>
        onValueChange={(value) => {
          if (value !== null) props.onValueChange?.(value);
        }}
        {...controlProps}
      >
        <SegmentedControlIndicator />
        <For each={options()}>
          {(option) => (
            <SegmentedControlItem
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </SegmentedControlItem>
          )}
        </For>
      </SegmentedControl>
    </Field>
  );
};
