import * as NumberFieldPrimitive from "@kobalte/core/number-field";
import * as SelectPrimitive from "@kobalte/core/select";
import * as TextFieldPrimitive from "@kobalte/core/text-field";
import type { Radio } from "@repo/flexlib";
import type { MemoryController } from "@repo/flexlib/flex/memory";
import { Key } from "@solid-primitives/keyed";
import { ReactiveSet } from "@solid-primitives/set";
import type { JSX } from "@solidjs/web";
import { createMemo, For, type Setter, Show } from "solid-js";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import useFlexRadio, { type MemoryState } from "~/context/flexradio";
import { toneValues } from "~/lib/fm-tones";
import { createEffect, omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";
import IcBaselinePlayCircleOutline from "~icons/ic/baseline-play-circle-outline";
import { ConfirmButton } from "../ui/confirm-button";
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { SelectContent, SelectItem } from "../ui/select";

const columnHeaders = [
  "Group",
  "Owner",
  "Frequency",
  "Name",
  "Mode",
  "Step",
  "FM TX Offset Direction",
  "Repeater Offset",
  "Tone Mode",
  "Tone Value",
  "Squelch",
  "Squelch Level",
  "RX Filter Low",
  "RX Filter High",
  "RTTY Mark",
  "RTTY Shift",
  "DIGL Offset",
  "DIGU Offset",
];

const TextFieldCell = (
  props: TextFieldPrimitive.TextFieldRootProps & {
    class?: JSX.ElementClass | undefined;
  },
) => {
  const others = omit(props, "class");
  return (
    <TextFieldPrimitive.Root class={cn("flex", props.class)} {...others}>
      <TextFieldPrimitive.Input class="field-sizing-content min-w-full px-1" />
    </TextFieldPrimitive.Root>
  );
};

const NumberFieldCell = (
  props: NumberFieldPrimitive.NumberFieldRootProps & {
    class?: JSX.ElementClass | undefined;
  },
) => {
  const others = omit(props, "class", "onRawValueChange");
  return (
    <NumberFieldPrimitive.Root
      class={cn("flex", props.class)}
      format={false}
      changeOnWheel={false}
      {...others}
      // Kobalte fires onRawValueChange on mount and when it syncs an external
      // rawValue change; only forward values that differ from the prop.
      onRawValueChange={(value) => {
        if (Number.isNaN(value) || value === props.rawValue) return;
        props.onRawValueChange?.(value);
      }}
    >
      <NumberFieldPrimitive.Input
        class="field-sizing-content min-w-full px-1"
        style={{
          "touch-action": "auto",
        }}
      />
    </NumberFieldPrimitive.Root>
  );
};

function MemoryRow(props: {
  memory: MemoryState;
  isSelected?: boolean;
  setIsSelected: Setter<boolean>;
  controller: MemoryController;
  modeList: string[];
}) {
  return (
    <TableRow>
      <TableCell>
        <Checkbox
          checked={props.isSelected}
          onChange={props.setIsSelected}
          aria-label="Select row"
        />
      </TableCell>
      <TableCell>
        <Button class="size-6 p-0" onClick={() => props.controller.apply()}>
          <IcBaselinePlayCircleOutline />
        </Button>
      </TableCell>
      <TableCell>
        <TextFieldCell
          value={props.memory.group}
          onChange={(value) => props.controller.setGroup(value)}
        />
      </TableCell>
      <TableCell>
        <TextFieldCell
          value={props.memory.owner}
          onChange={(value) => props.controller.setOwner(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.frequencyMHz}
          onRawValueChange={(value) => props.controller.setFrequency(value)}
        />
      </TableCell>
      <TableCell>
        <TextFieldCell
          value={props.memory.name}
          onChange={(value) => props.controller.setName(value)}
        />
      </TableCell>
      <TableCell>
        <SelectPrimitive.Root
          options={props.modeList}
          value={props.memory.mode?.trim()}
          onChange={(value) => {
            if (!value || value === props.memory.mode) return;
            props.controller.setMode(value);
          }}
          itemComponent={(itemProps) => (
            <SelectItem item={itemProps.item}>
              {itemProps.item.rawValue}
            </SelectItem>
          )}
        >
          <SelectPrimitive.Trigger class="w-full text-left">
            <SelectPrimitive.Value<string>>
              {(state) =>
                state.selectedOption() ?? (
                  <>
                    {props.memory.mode}
                    <span class="text-warning-foreground">⚠</span>
                  </>
                )
              }
            </SelectPrimitive.Value>
          </SelectPrimitive.Trigger>
          <SelectContent />
        </SelectPrimitive.Root>
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.stepHz}
          onRawValueChange={(value) => props.controller.setStep(value)}
        />
      </TableCell>
      <TableCell>
        <SelectPrimitive.Root
          options={["DOWN", "SIMPLEX", "UP"]}
          value={props.memory.repeaterOffsetDirection}
          onChange={(value) => {
            if (!value || value === props.memory.repeaterOffsetDirection)
              return;
            props.controller.setRepeaterOffsetDirection(value);
          }}
          itemComponent={(itemProps) => (
            <SelectItem item={itemProps.item}>
              {itemProps.item.rawValue}
            </SelectItem>
          )}
        >
          <SelectPrimitive.Trigger>
            <SelectPrimitive.Value<string>>
              {(state) => state.selectedOption()}
            </SelectPrimitive.Value>
          </SelectPrimitive.Trigger>
          <SelectContent />
        </SelectPrimitive.Root>
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.repeaterOffsetMHz}
          onRawValueChange={(value) =>
            props.controller.setRepeaterOffset(value)
          }
        />
      </TableCell>
      <TableCell>
        <SelectPrimitive.Root
          options={["OFF", "CTCSS_TX"]}
          value={props.memory.fmToneMode}
          onChange={(value) => {
            if (!value || value === props.memory.fmToneMode) return;
            props.controller.setFmToneMode(value);
          }}
          itemComponent={(itemProps) => (
            <SelectItem item={itemProps.item}>
              {itemProps.item.rawValue}
            </SelectItem>
          )}
        >
          <SelectPrimitive.Trigger>
            <SelectPrimitive.Value<string>>
              {(state) => state.selectedOption()}
            </SelectPrimitive.Value>
          </SelectPrimitive.Trigger>
          <SelectContent />
        </SelectPrimitive.Root>
      </TableCell>
      <TableCell>
        <SelectPrimitive.Root
          options={toneValues.map((v) => v.hz)}
          value={props.memory.fmToneValue}
          onChange={(value) => {
            if (!value || value === props.memory.fmToneValue) return;
            props.controller.setFmToneValue(value);
          }}
          itemComponent={(itemProps) => (
            <SelectItem item={itemProps.item} class="font-mono">
              {toneValues
                .find((v) => v.hz === itemProps.item.rawValue)
                ?.name.replaceAll(" ", "\xA0") || "None"}
            </SelectItem>
          )}
        >
          <SelectPrimitive.Trigger aria-label="FM Tone Value">
            <SelectPrimitive.Value<string>>
              {(state) => state.selectedOption()}
            </SelectPrimitive.Value>
          </SelectPrimitive.Trigger>
          <SelectContent />
        </SelectPrimitive.Root>
      </TableCell>
      <TableCell>
        <Checkbox
          checked={props.memory.squelchEnabled}
          onChange={(enabled) => props.controller.setSquelchEnabled(enabled)}
          aria-label="Squelch"
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.squelchLevel}
          onRawValueChange={(value) => props.controller.setSquelchLevel(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.filterLowHz}
          onRawValueChange={(value) => props.controller.setFilterLow(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.filterHighHz}
          onRawValueChange={(value) => props.controller.setFilterHigh(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.rttyMarkHz}
          onRawValueChange={(value) => props.controller.setRttyMark(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.rttyShiftHz}
          onRawValueChange={(value) => props.controller.setRttyShift(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.diglOffsetHz}
          onRawValueChange={(value) => props.controller.setDiglOffset(value)}
        />
      </TableCell>
      <TableCell>
        <NumberFieldCell
          rawValue={props.memory.diguOffsetHz}
          onRawValueChange={(value) => props.controller.setDiguOffset(value)}
        />
      </TableCell>
    </TableRow>
  );
}

function MemorySettingsInner(componentProps: { radio: Radio }) {
  const { state } = useFlexRadio();
  const connectedRadio = () => componentProps.radio;
  const selected = new ReactiveSet<string>([]);

  const modeList = createMemo(() => {
    return Array.from(
      Object.values(state.status.slice)[0]?.modeList ?? [
        "LSB",
        "USB",
        "AM",
        "CW",
        "DIGL",
        "DIGU",
        "SAM",
        "FM",
        "NFM",
        "DFM",
        "RTTY",
      ],
    );
  });

  const data = createMemo(() => Object.values(state.status.memory));

  createEffect(
    () => new Set(Object.keys(state.status.memory)),
    (existing) => {
      for (const id of selected.difference(existing)) selected.delete(id);
    },
  );

  return (
    <>
      <Table>
        <TableHeader sticky class="z-10">
          <TableRow>
            <TableHead>
              <Checkbox
                checked={selected.size > 0 && selected.size === data().length}
                indeterminate={
                  selected.size > 0 && selected.size < data().length
                }
                onChange={(value) => {
                  if (value) {
                    Object.keys(state.status.memory).forEach(
                      selected.add,
                      selected,
                    );
                  } else {
                    selected.clear();
                  }
                }}
                aria-label="Select all"
              />
            </TableHead>
            <TableHead />
            <For each={columnHeaders}>
              {(header) => <TableHead>{header}</TableHead>}
            </For>
          </TableRow>
        </TableHeader>
        <TableBody>
          <Show
            when={data().length > 0}
            fallback={
              <TableRow>
                <TableCell
                  colspan={columnHeaders.length + 2}
                  class="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            }
          >
            <Key each={data()} by="id">
              {(memory) => (
                <Show when={connectedRadio().memory(memory().id)}>
                  {(ctrl) => (
                    <MemoryRow
                      memory={memory()}
                      isSelected={selected.has(memory().id)}
                      setIsSelected={(value) =>
                        value
                          ? selected.add(memory().id)
                          : selected.delete(memory().id)
                      }
                      controller={ctrl()}
                      modeList={modeList()}
                    />
                  )}
                </Show>
              )}
            </Key>
          </Show>
        </TableBody>
      </Table>
      <DialogFooter>
        <ConfirmButton
          variant="destructive"
          disabled={selected.size === 0}
          onConfirm={() =>
            Promise.all(
              Array.from(selected).map((id) =>
                connectedRadio().memory(id)?.remove(),
              ),
            )
          }
        >
          Delete Selected
        </ConfirmButton>
        <Button
          onClick={() => connectedRadio().createMemory().catch(console.error)}
        >
          Add New
        </Button>
      </DialogFooter>
    </>
  );
}

export function MemorySettings() {
  const { state, radio } = useFlexRadio();
  return (
    <DialogContent class="data-dialog:fixed data-dialog:top-1/12 data-dialog:max-h-10/12 data-dialog:max-w-10/12 data-dialog:min-w-md data-dialog:w-auto">
      <DialogHeader>
        <DialogTitle>Memory Settings</DialogTitle>
      </DialogHeader>
      <Show
        when={state.clientHandle ? radio() : null}
        fallback={<div class="text-sm w-sm">Not Connected</div>}
      >
        {(radio) => <MemorySettingsInner radio={radio()} />}
      </Show>
    </DialogContent>
  );
}
