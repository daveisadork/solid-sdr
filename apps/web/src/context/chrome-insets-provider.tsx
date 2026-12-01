import { createMemo, type ParentComponent } from "solid-js";
import { SIDEBAR_WIDTH_PX, useIsMobile } from "~/components/ui/sidebar";
import { createEffect } from "~/lib/solid2";
import { ChromeInsetsContext } from "./chrome-insets";
import { usePreferences } from "./preferences";

export const ChromeInsetsProvider: ParentComponent = (props) => {
  const { preferences } = usePreferences();
  const isMobile = useIsMobile();

  // On mobile the sidebars are Sheet overlays and never squeeze content.
  // Without transparency effects a sidebar squeezes the whole panafall via
  // its gap spacer instead of floating over it, so no inset is needed.
  const left = createMemo(() =>
    !isMobile() &&
    preferences.toolsPanelOpen &&
    preferences.enableTransparencyEffects
      ? SIDEBAR_WIDTH_PX
      : 0,
  );
  const right = createMemo(() =>
    !isMobile() &&
    preferences.radioPanelOpen &&
    preferences.enableTransparencyEffects
      ? SIDEBAR_WIDTH_PX
      : 0,
  );

  const root = document.documentElement.style;
  createEffect(left, (px) => {
    root.setProperty("--inset-left", `${px}px`);
  });
  createEffect(right, (px) => {
    root.setProperty("--inset-right", `${px}px`);
  });

  return (
    <ChromeInsetsContext value={{ left, right }}>
      {props.children}
    </ChromeInsetsContext>
  );
};
