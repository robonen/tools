<script setup lang="ts">
import { ref } from 'vue';
import TabsContent from '../../components/TabsContent.vue';
import TabsIndicator from '../../components/TabsIndicator.vue';
import TabsList from '../../components/TabsList.vue';
import TabsRoot from '../../components/TabsRoot.vue';
import TabsTrigger from '../../components/TabsTrigger.vue';

const { defaultValue = 'account', orientation, activationMode, disabled = false, lockPassword = false, unmountOnHide = true, dir } = defineProps<{ defaultValue?: string; orientation?: 'horizontal' | 'vertical'; activationMode?: 'automatic' | 'manual'; disabled?: boolean; lockPassword?: boolean; unmountOnHide?: boolean; dir?: 'ltr' | 'rtl' }>();
const sections = [{ value: 'account', label: 'Account' }, { value: 'password', label: 'Password' }, { value: 'billing', label: 'Billing' }];
const selected = ref(defaultValue);
</script>

<template>
  <TabsRoot v-model="selected" :default-value="defaultValue" :orientation="orientation" :activation-mode="activationMode" :disabled="disabled" :unmount-on-hide="unmountOnHide" :dir="dir">
    <TabsList aria-label="Settings">
      <TabsTrigger v-for="s in sections" :key="s.value" :value="s.value" :disabled="lockPassword && s.value === 'password'">
        {{ s.label }}
      </TabsTrigger>
      <TabsIndicator class="indicator" />
    </TabsList>
    <TabsContent v-for="s in sections" :key="s.value" :value="s.value">
      {{ s.label }} settings
    </TabsContent>
  </TabsRoot>
  <output>{{ selected }}</output>
</template>
