import type * as DialogPrimitive from "@kobalte/core/dialog";
import { createDisclosureState } from "@kobalte/core/primitives/create-disclosure-state";
import { RadioGroup } from "@kobalte/core/radio-group";
import type { Radio } from "@repo/flexlib";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import useFlexRadio from "~/context/flexradio";
import { createEffect, omit } from "~/lib/solid2";
import MaterialSymbolsDelete from "~icons/material-symbols/delete";
import MaterialSymbolsDeviceReset from "~icons/material-symbols/device-reset";
import MaterialSymbolsSave from "~icons/material-symbols/save";
import { Button } from "../ui/button";
import { ConfirmButton } from "../ui/confirm-button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { SimpleSwitch } from "../ui/simple-switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "../ui/tabs";
import { TextField, TextFieldInput, TextFieldLabel } from "../ui/text-field";

type ProfileKind = "global" | "mic" | "tx" | "cw";

const TABS: Record<ProfileKind, string> = {
  global: "Global",
  mic: "Mic",
  tx: "TX",
  cw: "CW",
};

export function CreateProfileDialog(
  props: DialogPrimitive.DialogRootProps & {
    radio: Radio;
    kind: ProfileKind;
    children?: JSX.Element;
  },
) {
  const rest = omit(
    props,
    "children",
    "defaultOpen",
    "kind",
    "onOpenChange",
    "open",
    "radio",
  );
  const [name, setName] = createSignal("");
  const disclosureState = createDisclosureState({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    onOpenChange: (isOpen) => props.onOpenChange?.(isOpen),
  });

  createEffect(
    () => disclosureState.isOpen(),
    (isOpen) => {
      if (!isOpen) setName("");
    },
  );

  return (
    <Dialog
      open={disclosureState.isOpen()}
      onOpenChange={disclosureState.setIsOpen}
      {...rest}
    >
      {props.children}
      <DialogContent
        as="form"
        onSubmit={(event) => {
          event.preventDefault();
          const profileName = name();
          if (!profileName.length) return;
          const method = (
            {
              global: "saveGlobalProfile",
              tx: "createTxProfile",
              mic: "createMicProfile",
              cw: "createCwProfile",
            } as const
          )[props.kind];

          props.radio[method](profileName)
            .then(() => {
              disclosureState.setIsOpen(false);
            })
            .catch(console.error);
        }}
      >
        <DialogHeader>
          <DialogTitle>Create {TABS[props.kind]} Profile</DialogTitle>
        </DialogHeader>
        <TextField
          value={name()}
          onChange={setName}
          class="flex flex-col gap-2"
        >
          <TextFieldLabel for="profile-name">Profile Name</TextFieldLabel>
          <TextFieldInput id="profile-name" placeholder="New Profile Name" />
        </TextField>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => disclosureState.setIsOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={name().length === 0}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GlobalProfiles(props: { radio: Radio }) {
  const { state } = useFlexRadio();

  return (
    <Table class="whitespace-nowrap">
      <TableHeader sticky>
        <TableRow>
          <TableHead />
          <TableHead class="w-full">Name</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <RadioGroup
        as={TableBody}
        value={state.status.radio.profileGlobalSelection}
        onChange={(value) => props.radio.loadGlobalProfile(value)}
      >
        <For each={Array.from(state.status.radio.profileGlobalList)}>
          {(profile) => {
            return (
              <RadioGroup.Item as={TableRow} value={profile}>
                <TableCell>
                  <RadioGroup.ItemInput />
                  <RadioGroup.ItemControl class="aspect-square size-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                    <RadioGroup.ItemIndicator class="flex h-full items-center justify-center ">
                      <svg
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="size-2.5 fill-current text-current"
                      >
                        <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                      </svg>
                    </RadioGroup.ItemIndicator>
                  </RadioGroup.ItemControl>
                </TableCell>
                <TableCell>{profile}</TableCell>
                <TableCell class="flex justify-end gap-1">
                  <ConfirmButton
                    size="icon"
                    title="Save"
                    message={`Update global profile "${profile}" with the current settings?`}
                    onConfirm={() => props.radio.saveGlobalProfile(profile)}
                  >
                    <MaterialSymbolsSave />
                  </ConfirmButton>
                  <ConfirmButton
                    size="icon"
                    variant="destructive"
                    title="Delete"
                    message={`Delete global profile "${profile}"?`}
                    onConfirm={() => props.radio.deleteGlobalProfile(profile)}
                  >
                    <MaterialSymbolsDelete />
                  </ConfirmButton>
                </TableCell>
              </RadioGroup.Item>
            );
          }}
        </For>
      </RadioGroup>
    </Table>
  );
}

function TxProfiles(props: { radio: Radio }) {
  const { state } = useFlexRadio();

  return (
    <Table class="whitespace-nowrap">
      <TableHeader sticky>
        <TableRow>
          <TableHead />
          <TableHead class="w-full">Name</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <RadioGroup
        as={TableBody}
        value={state.status.radio.profileTxSelection}
        onChange={(value) => props.radio.loadTxProfile(value)}
      >
        <For each={Array.from(state.status.radio.profileTxList)}>
          {(profile) => {
            return (
              <RadioGroup.Item as={TableRow} value={profile}>
                <TableCell>
                  <RadioGroup.ItemInput />
                  <RadioGroup.ItemControl class="aspect-square size-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                    <RadioGroup.ItemIndicator class="flex h-full items-center justify-center ">
                      <svg
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="size-2.5 fill-current text-current"
                      >
                        <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                      </svg>
                    </RadioGroup.ItemIndicator>
                  </RadioGroup.ItemControl>
                </TableCell>
                <TableCell>{profile}</TableCell>
                <TableCell class="flex justify-end gap-1">
                  <ConfirmButton
                    size="icon"
                    title="Reset"
                    message={`Reset transmit profile "${profile}" to default settings?`}
                    onConfirm={() => props.radio.resetTxProfile(profile)}
                  >
                    <MaterialSymbolsDeviceReset />
                  </ConfirmButton>
                  <ConfirmButton
                    disabled={
                      profile === state.status.radio.profileTxSelection &&
                      !state.status.radio.profileUnsavedChangesTx
                    }
                    size="icon"
                    title="Save"
                    message={`Update transmit profile "${profile}" with the current settings?`}
                    onConfirm={() => props.radio.createTxProfile(profile)}
                  >
                    <MaterialSymbolsSave />
                  </ConfirmButton>
                  <ConfirmButton
                    size="icon"
                    variant="destructive"
                    title="Delete"
                    message={`Delete transmit profile "${profile}"?`}
                    onConfirm={() => props.radio.deleteTxProfile(profile)}
                  >
                    <MaterialSymbolsDelete />
                  </ConfirmButton>
                </TableCell>
              </RadioGroup.Item>
            );
          }}
        </For>
      </RadioGroup>
    </Table>
  );
}

function MicProfiles(props: { radio: Radio }) {
  const { state } = useFlexRadio();

  return (
    <Table class="whitespace-nowrap">
      <TableHeader sticky>
        <TableRow>
          <TableHead />
          <TableHead class="w-full">Name</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <RadioGroup
        as={TableBody}
        value={state.status.radio.profileMicSelection}
        onChange={(value) => props.radio.loadMicProfile(value)}
      >
        <For each={Array.from(state.status.radio.profileMicList)}>
          {(profile) => {
            return (
              <RadioGroup.Item as={TableRow} value={profile}>
                <TableCell>
                  <RadioGroup.ItemInput />
                  <RadioGroup.ItemControl class="aspect-square size-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                    <RadioGroup.ItemIndicator class="flex h-full items-center justify-center ">
                      <svg
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="size-2.5 fill-current text-current"
                      >
                        <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                      </svg>
                    </RadioGroup.ItemIndicator>
                  </RadioGroup.ItemControl>
                </TableCell>
                <TableCell>{profile}</TableCell>
                <TableCell class="flex justify-end gap-1">
                  <ConfirmButton
                    size="icon"
                    title="Reset"
                    message={`Reset microphone profile "${profile}" to default settings?`}
                    onConfirm={() => props.radio.resetMicProfile(profile)}
                  >
                    <MaterialSymbolsDeviceReset />
                  </ConfirmButton>
                  <ConfirmButton
                    disabled={
                      profile === state.status.radio.profileMicSelection &&
                      !state.status.radio.profileUnsavedChangesMic
                    }
                    size="icon"
                    title="Save"
                    message={`Update microphone profile "${profile}" with the current settings?`}
                    onConfirm={() => props.radio.createMicProfile(profile)}
                  >
                    <MaterialSymbolsSave />
                  </ConfirmButton>
                  <ConfirmButton
                    size="icon"
                    variant="destructive"
                    title="Delete"
                    message={`Delete microphone profile "${profile}"?`}
                    onConfirm={() => props.radio.deleteMicProfile(profile)}
                  >
                    <MaterialSymbolsDelete />
                  </ConfirmButton>
                </TableCell>
              </RadioGroup.Item>
            );
          }}
        </For>
      </RadioGroup>
    </Table>
  );
}

function CwProfiles(props: { radio: Radio }) {
  const { state } = useFlexRadio();

  return (
    <Table class="whitespace-nowrap">
      <TableHeader sticky>
        <TableRow>
          <TableHead />
          <TableHead class="w-full">Name</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <RadioGroup
        as={TableBody}
        value={state.status.radio.profileCwSelection}
        onChange={(value) => props.radio.loadCwProfile(value)}
      >
        <For each={Array.from(state.status.radio.profileCwList)}>
          {(profile) => {
            return (
              <RadioGroup.Item as={TableRow} value={profile}>
                <TableCell>
                  <RadioGroup.ItemInput />
                  <RadioGroup.ItemControl class="aspect-square size-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                    <RadioGroup.ItemIndicator class="flex h-full items-center justify-center ">
                      <svg
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="size-2.5 fill-current text-current"
                      >
                        <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                      </svg>
                    </RadioGroup.ItemIndicator>
                  </RadioGroup.ItemControl>
                </TableCell>
                <TableCell>{profile}</TableCell>
                <TableCell class="flex justify-end gap-1">
                  <ConfirmButton
                    size="icon"
                    title="Reset"
                    message={`Reset CW profile "${profile}" to default settings?`}
                    onConfirm={() => props.radio.resetCwProfile(profile)}
                  >
                    <MaterialSymbolsDeviceReset />
                  </ConfirmButton>
                  <ConfirmButton
                    disabled={
                      profile === state.status.radio.profileCwSelection &&
                      !state.status.radio.profileUnsavedChangesCw
                    }
                    size="icon"
                    title="Save"
                    message={`Update CW profile "${profile}" with the current settings?`}
                    onConfirm={() => props.radio.createCwProfile(profile)}
                  >
                    <MaterialSymbolsSave />
                  </ConfirmButton>
                  <ConfirmButton
                    size="icon"
                    variant="destructive"
                    title="Delete"
                    message={`Delete CW profile "${profile}"?`}
                    onConfirm={() => props.radio.deleteCwProfile(profile)}
                  >
                    <MaterialSymbolsDelete />
                  </ConfirmButton>
                </TableCell>
              </RadioGroup.Item>
            );
          }}
        </For>
      </RadioGroup>
    </Table>
  );
}

function ProfileSettingsInner(props: { radio: Radio }) {
  const { state } = useFlexRadio();
  const [activeTab, setActiveTab] = createSignal<ProfileKind>("global");

  return (
    <>
      <SimpleSwitch
        label="Enable Profile Auto-Save"
        checked={state.status.radio.profileAutoSave}
        onChange={(checked) => props.radio.setProfileAutoSave(checked)}
      />
      <Tabs
        value={activeTab()}
        onValueChange={(value) => value !== null && setActiveTab(value)}
        class="flex flex-col overflow-hidden gap-2 grow"
      >
        <TabsList aria-label="Profile type" class="grid grid-cols-4">
          <For each={Object.entries(TABS)}>
            {([value, label]) => <TabsTab value={value}>{label}</TabsTab>}
          </For>
          <TabsIndicator />
        </TabsList>
        <TabsPanel value="global" class="mt-0 flex min-h-0 flex-col">
          <GlobalProfiles radio={props.radio} />
        </TabsPanel>
        <TabsPanel value="tx" class="mt-0 flex min-h-0 flex-col">
          <TxProfiles radio={props.radio} />
        </TabsPanel>
        <TabsPanel value="mic" class="mt-0 flex min-h-0 flex-col">
          <MicProfiles radio={props.radio} />
        </TabsPanel>
        <TabsPanel value="cw" class="mt-0 flex min-h-0 flex-col">
          <CwProfiles radio={props.radio} />
        </TabsPanel>
      </Tabs>
      <DialogFooter sticky>
        <CreateProfileDialog radio={props.radio} kind={activeTab()}>
          <DialogTrigger as={Button}>Create Profile</DialogTrigger>
        </CreateProfileDialog>
      </DialogFooter>
    </>
  );
}

export function ProfileSettings() {
  const { radio } = useFlexRadio();
  return (
    <DialogContent class="data-dialog:fixed data-dialog:top-1/12 data-dialog:max-h-10/12 data-dialog:max-w-10/12 data-dialog:min-w-md data-dialog:w-auto data-sheet:h-full">
      <DialogHeader>
        <DialogTitle>Profile Manager</DialogTitle>
      </DialogHeader>
      <Show when={radio()} fallback={<div class="text-sm">Not Connected</div>}>
        {(radio) => <ProfileSettingsInner radio={radio()} />}
      </Show>
    </DialogContent>
  );
}
