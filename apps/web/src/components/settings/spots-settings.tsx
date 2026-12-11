import type { Radio, SpotController } from "@repo/flexlib";
import { For, Show } from "solid-js";
import { Button } from "~/components/ui/button";
import useFlexRadio, { type SpotState } from "~/context/flexradio";
import { usePreferences } from "~/context/preferences";
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { SimpleSlider } from "../ui/simple-slider";
import { SimpleSwitch } from "../ui/simple-switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { InfoItem } from "./common";

const FONT_SIZES = [
  "Extra Small",
  "Small",
  "Medium",
  "Large",
  "X Large",
  "2X Large",
  "3X Large",
  "4X Large",
  "5X Large",
  "6X Large",
  "7X Large",
  "8X Large",
  "9X Large",
];

const freqDisplay = (freqMHz: number) => (freqMHz ? freqMHz.toFixed(6) : "");
const timeDisplay = (timestampSec?: number | undefined) => {
  if (timestampSec === undefined) return "";
  const date = new Date(timestampSec * 1000);
  const now = new Date();
  return date.toDateString() === now.toDateString()
    ? date.toLocaleTimeString()
    : date.toLocaleString();
};

const SpotRow = (props: { spot: SpotState; ctrl?: SpotController }) => (
  <TableRow>
    <TableCell>{props.spot.id}</TableCell>
    <TableCell>{props.spot.callsign}</TableCell>
    <TableCell>{freqDisplay(props.spot.rxFreqMHz)}</TableCell>
    <TableCell>{freqDisplay(props.spot.txFreqMHz)}</TableCell>
    <TableCell>{props.spot.mode}</TableCell>
    <TableCell>{props.spot.color}</TableCell>
    <TableCell>{props.spot.backgroundColor}</TableCell>
    <TableCell>{props.spot.source}</TableCell>
    <TableCell>{props.spot.spotterCallsign}</TableCell>
    <TableCell>{props.spot.priority}</TableCell>
    <TableCell>{timeDisplay(props.spot.timestampSec)}</TableCell>
    <TableCell>{props.spot.lifetimeSeconds}</TableCell>
    <TableCell>{props.spot.comment}</TableCell>
    <TableCell>{props.spot.triggerAction}</TableCell>
  </TableRow>
);

function SpotsSettingsInner(props: { radio: Radio }) {
  const { state } = useFlexRadio();
  const { preferences, setPreferences } = usePreferences();

  return (
    <>
      <SimpleSwitch
        checked={preferences.spots.enabled}
        onChange={(isChecked) =>
          setPreferences((draft) => {
            draft.spots.enabled = isChecked;
          })
        }
        label="Enable Spots"
      />
      <SimpleSlider
        minValue={1}
        maxValue={10}
        value={[preferences.spots.levels]}
        onChange={([value]) =>
          setPreferences((draft) => {
            draft.spots.levels = value;
          })
        }
        getValueLabel={({ values }) => values[0].toString()}
        label="Levels"
      />
      <SimpleSlider
        minValue={0}
        maxValue={100}
        value={[preferences.spots.position]}
        onChange={([value]) =>
          setPreferences((draft) => {
            draft.spots.position = value;
          })
        }
        getValueLabel={({ values }) => `${values[0]}%`}
        label="Position"
      />
      <SimpleSlider
        minValue={0}
        maxValue={100}
        value={[preferences.spots.verticalSpacing]}
        onChange={([value]) =>
          setPreferences((draft) => {
            draft.spots.verticalSpacing = value;
          })
        }
        getValueLabel={({ values }) => `${values[0]}%`}
        label="Vertical Spacing"
      />
      <SimpleSlider
        minValue={0}
        maxValue={FONT_SIZES.length - 1}
        value={[preferences.spots.fontSize]}
        onChange={([value]) =>
          setPreferences((draft) => {
            draft.spots.fontSize = value;
          })
        }
        getValueLabel={({ values }) => FONT_SIZES[values[0]]}
        label="Font Size"
      />
      <InfoItem
        label="Total Spots"
        value={Object.keys(state.status.spot).length}
      />
      <Table class="whitespace-nowrap">
        <TableHeader class="z-10" sticky>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Callsign</TableHead>
            <TableHead>RX Freq</TableHead>
            <TableHead>TX Freq</TableHead>
            <TableHead>Mode</TableHead>
            <TableHead>Color</TableHead>
            <TableHead>BG Color</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Spotter</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Timestamp</TableHead>
            <TableHead>Lifetime</TableHead>
            <TableHead>Comment</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <For
            each={Object.values(state.status.spot)}
            keyed={(spot) => spot.id}
          >
            {(spot) => (
              <SpotRow spot={spot()} ctrl={props.radio.spot(spot().id)} />
            )}
          </For>
        </TableBody>
      </Table>
      <DialogFooter sticky>
        <Button variant="destructive" onClick={() => props.radio.clearSpots()}>
          Clear All Spots
        </Button>
      </DialogFooter>
    </>
  );
}

export function SpotsSettings() {
  const { state, radio } = useFlexRadio();
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Spots</DialogTitle>
      </DialogHeader>
      <Show
        when={state.clientHandle ? radio() : null}
        fallback={<div class="text-sm w-sm">Not Connected</div>}
      >
        {(radio) => <SpotsSettingsInner radio={radio()} />}
      </Show>
    </DialogContent>
  );
}
