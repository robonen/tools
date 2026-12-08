<script setup lang="ts">
import { useTabs } from '../../composables/useTabs';
import { useTabsIndicator } from '../../composables/useTabsIndicator';
import Panel from './parts/Panel.vue';
import Tab from './parts/Tab.vue';

const { defaultValue = 'account', orientation, activationMode, disabled = false, lockPassword = false, unmountOnHide = true, dir } = defineProps<{ defaultValue?: string; orientation?: 'horizontal' | 'vertical'; activationMode?: 'automatic' | 'manual'; disabled?: boolean; lockPassword?: boolean; unmountOnHide?: boolean; dir?: 'ltr' | 'rtl' }>();
const sections = [{ value: 'account', label: 'Account' }, { value: 'password', label: 'Password' }, { value: 'billing', label: 'Billing' }];

const tabs = useTabs<string>({
  defaultValue,
  orientation: () => orientation,
  activationMode: () => activationMode,
  disabled: () => disabled,
  unmountOnHide: () => unmountOnHide,
  dir: () => dir,
});
const { root, list } = tabs.parts;
const { measured, parts: { indicator } } = useTabsIndicator({ tabs });
</script>

<template>
  <div v-bind="root">
    <div v-bind="list" :ref="list.ref" aria-label="Settings">
      <Tab v-for="s in sections" :key="s.value" :tabs="tabs" :value="s.value" :disabled="lockPassword && s.value === 'password'">
        {{ s.label }}
      </Tab>
      <span v-if="measured" v-bind="indicator" class="indicator" />
    </div>
    <Panel v-for="s in sections" :key="s.value" :tabs="tabs" :value="s.value">
      {{ s.label }} settings
    </Panel>
  </div>
</template>
