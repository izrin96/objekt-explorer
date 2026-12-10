let opener: string | null = null;
let armed = false;

export function rememberOpener(key: string) {
  opener = key;
  armed = false;
}

export function armReturn() {
  armed = true;
}

export function disarmReturn() {
  armed = false;
}

export function forgetOpener() {
  opener = null;
  armed = false;
}

export function takeReturn(key: string) {
  if (!armed || opener !== key) return false;
  forgetOpener();
  return true;
}
