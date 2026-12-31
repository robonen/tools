import type { MaybeRefOrGetter } from 'vue';
import { computed, shallowReactive, toValue } from 'vue';

// Tracks child part presences so a portal stays mounted while open or animating out.
export function usePresenceRegistry(open: MaybeRefOrGetter<boolean>) {
  const presences = shallowReactive(new Set<() => boolean>());
  const rendered = computed(() => toValue(open) || [...presences].some(present => present()));

  function registerPresence(present: () => boolean): () => void {
    presences.add(present);
    return () => presences.delete(present);
  }

  return { rendered, registerPresence };
}
