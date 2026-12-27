import { shallowRef } from 'vue';

const usingKeyboard = shallowRef(false);
let installed = false;

/**
 * Whether the last input on the page was the keyboard: a popup opened by keys
 * moves focus to its first/selected item, whereas one opened by a pointer can
 * preserve pointer interaction. One set of passive capture listeners is
 * installed on first use in the browser and shared for the page's lifetime.
 */
export function useIsUsingKeyboard() {
  const doc = globalThis.document;

  if (!installed && doc) {
    installed = true;
    const options = { capture: true, passive: true };
    doc.addEventListener('keydown', () => {
      usingKeyboard.value = true;
    }, options);

    const pointer = () => {
      usingKeyboard.value = false;
    };

    doc.addEventListener('pointerdown', pointer, options);
    doc.addEventListener('pointermove', pointer, options);
  }

  return usingKeyboard;
}
