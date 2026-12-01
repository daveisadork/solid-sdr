import { createSignal, onCleanup } from "solid-js";
import { onSettled } from "~/lib/solid2";

const [dateNow, setDateNow] = createSignal(new Date());

let subscribers = 0;
let callback: number | null = null;

function updateDateNow() {
  setDateNow(new Date());
  callback = subscribers ? window.requestAnimationFrame(updateDateNow) : null;
}

function subscribe() {
  subscribers += 1;
  if (callback === null) {
    updateDateNow();
  }
}

function unsubscribe() {
  subscribers -= 1;
}

export function createDateNow() {
  onSettled(subscribe);
  onCleanup(unsubscribe);
  return dateNow;
}
