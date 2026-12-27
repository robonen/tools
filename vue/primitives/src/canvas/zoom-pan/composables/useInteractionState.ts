import type { Ref, WatchSource } from 'vue';
import type { Viewport } from './types';
import { onScopeDispose, shallowRef, watch } from 'vue';

/**
 * True while the viewport is actively panning/zooming, flipped back to `false`
 * `idleDelay` ms after the last change. Used to gate `will-change: transform`.
 */
export function useInteractionState(
  source: WatchSource<Viewport>,
  idleDelay = 200,
): Readonly<Ref<boolean>> {
  const interacting = shallowRef(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(source, () => {
    interacting.value = true;
    if (timer !== undefined)
      clearTimeout(timer);
    timer = setTimeout(() => {
      interacting.value = false;
      timer = undefined;
    }, idleDelay);
  });

  onScopeDispose(() => {
    if (timer !== undefined)
      clearTimeout(timer);
  });

  return interacting;
}
