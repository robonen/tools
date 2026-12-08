import { computed, shallowRef } from 'vue';

export function useSwitch() {
  const on = shallowRef(false);
  return { on, state: computed(() => (on.value ? 'checked' : 'unchecked')), toggle: () => { on.value = !on.value; } };
}

export type SwitchApi = ReturnType<typeof useSwitch>;
