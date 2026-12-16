import { createMemo, type ParentComponent } from "solid-js";
import { reconcileSlotAssignments, SLOT_COUNT } from "~/lib/panafall-layout";
import { createProjection } from "~/lib/solid2";
import useFlexRadio from "./flexradio";
import { PanafallLayoutContext } from "./panafall-layout";

export const PanafallLayoutProvider: ParentComponent = (props) => {
  const { state } = useFlexRadio();

  const panStreams = createMemo(() =>
    Object.values(state.status.panadapter)
      .filter(
        (p) =>
          p.clientHandle === state.clientHandleInt &&
          state.status.waterfall[p.waterfallStreamId]?.clientHandle ===
            state.clientHandleInt,
      )
      .map((p) => p.id)
      .toSorted(),
  );

  const assignments = createProjection<(string | null)[]>(
    (draft) => {
      const next = reconcileSlotAssignments(draft, panStreams());
      for (let i = 0; i < SLOT_COUNT; i++) {
        if (draft[i] !== next[i]) draft[i] = next[i];
      }
    },
    Array.from({ length: SLOT_COUNT }, () => null),
  );

  return (
    <PanafallLayoutContext
      value={{
        slotAssignments: assignments,
        streamForSlot: (slot) => assignments[slot] ?? null,
        panCount: () => panStreams().length,
      }}
    >
      {props.children}
    </PanafallLayoutContext>
  );
};
