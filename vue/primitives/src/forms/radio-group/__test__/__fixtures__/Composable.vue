<script setup lang="ts">
import { useRadioGroup } from '../../composables/useRadioGroup';
import Item from './parts/Item.vue';

const { defaultValue = 'starter', disabled = false, required = false, name, lockPro = false, orientation } = defineProps<{ defaultValue?: string; disabled?: boolean; required?: boolean; name?: string; lockPro?: boolean; orientation?: 'horizontal' | 'vertical' }>();
const plans = ['starter', 'pro', 'team'];

const group = useRadioGroup<string>({
  defaultValue: defaultValue || undefined,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
  orientation: () => orientation,
});
const { root } = group.parts;
</script>

<template>
  <form aria-label="Billing">
    <div v-bind="root" :ref="root.ref" aria-label="Plan">
      <Item v-for="plan in plans" :key="plan" :group="group" :value="plan" :disabled="lockPro && plan === 'pro'" />
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
</template>
