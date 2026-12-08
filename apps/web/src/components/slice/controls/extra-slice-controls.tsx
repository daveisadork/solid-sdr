import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { ToggleButton } from "@kobalte/core/toggle-button";
import type { SliceController } from "@repo/flexlib";
import type { ValidComponent } from "@solidjs/web";
import { Dynamic } from "@solidjs/web";

import type { SliceState } from "~/context/flexradio";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";
import MdiLock from "~icons/material-symbols/lock-open-circle-outline";
import MdiClose from "~icons/mdi/close-circle-outline";
import MdiPlay from "~icons/mdi/play-circle-outline";
import MdiRecord from "~icons/mdi/record-circle-outline";
import MdiStop from "~icons/mdi/stop-circle-outline";

export const ExtraSliceControls = <T extends ValidComponent = "div">(
  props: PolymorphicProps<
    T,
    {
      slice: SliceState;
      controller: SliceController;
      class?: string | undefined;
    }
  >,
) => {
  const others = omit(props, "slice", "controller", "class");

  return (
    <div
      class={cn(
        "grid grid-rows-4 py-1 gap-1 opacity-75 [&_svg]:pointer-events-none [&_svg]:h-full *:aspect-square",
        props.class,
      )}
      {...others}
    >
      <ToggleButton onChange={() => props.controller.close()}>
        <MdiClose />
      </ToggleButton>
      <ToggleButton
        class="data-pressed:text-yellow-500"
        pressed={props.slice.isLocked}
        onChange={(pressed) => props.controller.setLocked(pressed)}
      >
        <MdiLock />
      </ToggleButton>
      <ToggleButton
        class="data-pressed:text-red-500"
        pressed={props.slice.recordingEnabled}
        onChange={(pressed) => props.controller.setRecordingEnabled(pressed)}
      >
        <Dynamic
          component={props.slice.recordingEnabled ? MdiStop : MdiRecord}
        />
      </ToggleButton>
      <ToggleButton
        class="data-pressed:text-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
        pressed={props.slice.playbackEnabled}
        disabled={!props.slice.playbackAvailable}
        onChange={(pressed) => props.controller.setPlaybackEnabled(pressed)}
      >
        <Dynamic component={props.slice.playbackEnabled ? MdiStop : MdiPlay} />
      </ToggleButton>
    </div>
  );
};
