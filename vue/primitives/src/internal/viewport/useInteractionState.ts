import type { Ref, WatchSource } from 'vue';
import { useTimeoutFn } from '@robonen/vue';
import { shallowRef, watch } from 'vue';

/**
 * True while a watched viewport/camera state is actively changing, flipped back
 * to `false` `idleDelay` ms after the last change. Used to gate
 * `will-change: transform` so high-zoom layers re-rasterise crisply at rest.
 */
export function useInteractionState<T>(
  source: WatchSource<T>,
  idleDelay = 200,
): Readonly<Ref<boolean>> {
  const interacting = shallowRef(false);
  const settleTimer = useTimeoutFn(() => {
    interacting.value = false;
  }, idleDelay, { immediate: false });

  watch(source, () => {
    interacting.value = true;
    settleTimer.start();
  });

  return interacting;
}
