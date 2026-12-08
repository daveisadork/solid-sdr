import type { ComponentProps, JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "../../lib/utils";
import {
  Switch,
  SwitchControl,
  SwitchDescription,
  SwitchLabel,
  SwitchThumb,
} from "./switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

type TooltipProps = ComponentProps<typeof Tooltip>;

type SimpleSwitchProps = ComponentProps<typeof Switch> & {
  class?: string;
  label?: JSX.Element;
  description?: JSX.Element;
  tooltip?: JSX.Element;
  tooltipProps?: TooltipProps;
};

export const SimpleSwitch = (props: SimpleSwitchProps) => {
  const switchProps = omit(
    props,
    "class",
    "description",
    "label",
    "tooltip",
    "tooltipProps",
  );

  return (
    <Tooltip {...props.tooltipProps}>
      <TooltipTrigger
        as={Switch}
        class={cn("flex flex-col", props.class)}
        {...switchProps}
      >
        <div class="flex items-center justify-between gap-2">
          <SwitchLabel class="grow">{props.label}</SwitchLabel>
          <SwitchControl class="origin-right scale-75">
            <SwitchThumb />
          </SwitchControl>
        </div>
        <Show when={props.description}>
          <SwitchDescription>{props.description}</SwitchDescription>
        </Show>
      </TooltipTrigger>
      <Show when={props.tooltip}>
        <TooltipContent>{props.tooltip}</TooltipContent>
      </Show>
    </Tooltip>
  );
};
