// Replaces unplugin-icons/types/solid, which still imports JSX from solid-js 1.x.
declare module "~icons/*" {
  import type { ComponentProps, JSX } from "@solidjs/web";

  const component: (props: ComponentProps<"svg">) => JSX.Element;
  export default component;
}
