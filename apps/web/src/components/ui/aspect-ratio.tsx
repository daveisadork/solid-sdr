import type { ComponentProps } from "@solidjs/web";
import type { Component } from "solid-js";
import { merge, omit } from "~/lib/solid2";

type AspectRatioProps = ComponentProps<"div"> & { ratio?: number };

const AspectRatio: Component<AspectRatioProps> = (rawProps) => {
  const props = merge({ ratio: 1 / 1 }, rawProps);
  const others = omit(props, "ratio");
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        "padding-bottom": `${100 / props.ratio}%`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
        }}
        {...others}
      />
    </div>
  );
};

export { AspectRatio };
