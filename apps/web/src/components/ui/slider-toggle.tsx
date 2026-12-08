import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Show } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "../../lib/utils";
import {
  Slider,
  SliderFill,
  SliderLabel,
  SliderThumb,
  SliderTrack,
  SliderValueLabel,
} from "./slider";
import { Switch, SwitchControl, SwitchThumb } from "./switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

type SliderToggleProps = ComponentProps<typeof Slider> & {
  label: JSX.Element;
  tooltip?: JSX.Element;
  switchChecked: boolean;
  onSwitchChange: (checked: boolean) => void;
  switchClass?: string;
  switchContainerClass?: string;
  switchDisabled?: boolean;
};

export const SliderToggle: Component<SliderToggleProps> = (props) => {
  const sliderProps = omit(
    props,
    "class",
    "disabled",
    "label",
    "switchChecked",
    "onSwitchChange",
    "switchClass",
    "switchContainerClass",
    "switchDisabled",
    "tooltip",
  );

  return (
    <Slider
      class={cn("space-y-0", props.class)}
      disabled={props.disabled ?? !props.switchChecked}
      {...sliderProps}
    >
      <Tooltip placement="top">
        <TooltipTrigger as="div" class="flex w-full justify-between gap-2">
          <SliderLabel>{props.label}</SliderLabel>
          <SliderValueLabel />
        </TooltipTrigger>
        <Show when={props.tooltip}>
          <TooltipContent>{props.tooltip}</TooltipContent>
        </Show>
      </Tooltip>
      <div
        class={cn(
          "flex w-full items-center justify-between gap-2",
          props.switchContainerClass,
        )}
      >
        <SliderTrack>
          <SliderFill />
          <SliderThumb />
        </SliderTrack>
        <Switch
          class={cn(
            "h-auto flex items-center origin-right scale-75",
            props.switchClass,
          )}
          checked={props.switchChecked}
          disabled={props.switchDisabled}
          onChange={props.onSwitchChange}
        >
          <SwitchControl>
            <SwitchThumb />
          </SwitchControl>
        </Switch>
      </div>
    </Slider>
  );
};
