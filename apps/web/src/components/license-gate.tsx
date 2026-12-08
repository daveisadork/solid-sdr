import type { ComponentProps } from "@solidjs/web";
import type { Component } from "solid-js";
import { Show } from "solid-js";
import useFlexRadio from "~/context/flexradio";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

const REASON_DESCRIPTIONS: Record<string, string> = {
  ea: "SmartSDR+ Early Access",
  plus: "SmartSDR+",
};

export const LicenseGate: Component<
  ComponentProps<"div"> & { feature: string }
> = (props) => {
  const { state } = useFlexRadio();
  const feature = () => state.status.featureLicense.features?.[props.feature];
  const others = omit(props, "class");
  return (
    <Show
      when={!feature()?.enabled}
      fallback={<div class={props.class} {...others} />}
    >
      <Tooltip disabled={!(feature()?.reason in REASON_DESCRIPTIONS)}>
        <TooltipTrigger as="div">
          <div inert class={cn("inert:opacity-50", props.class)} {...others} />
          <Show when={REASON_DESCRIPTIONS[feature()?.reason]}>
            {(reason) => (
              <TooltipContent>
                Get {reason()} to use this feature!
              </TooltipContent>
            )}
          </Show>
        </TooltipTrigger>
      </Tooltip>
    </Show>
  );
};
