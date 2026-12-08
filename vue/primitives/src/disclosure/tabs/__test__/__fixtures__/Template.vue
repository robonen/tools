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
  <TabsRoot v-slot="{ props: root }" v-model="selected" :default-value="defaultValue" :orientation="orientation" :activation-mode="activationMode" :disabled="disabled" :unmount-on-hide="unmountOnHide" :dir="dir" as="template">
    <section v-bind="root">
      <TabsList v-slot="{ props: list }" as="template">
        <nav v-bind="list" :ref="list.ref" aria-label="Settings">
          <TabsTrigger v-for="s in sections" v-slot="{ props }" :key="s.value" :value="s.value" :disabled="lockPassword && s.value === 'password'" as="template">
            <button v-bind="props" :ref="props.ref" class="mine">
              {{ s.label }}
            </button>
          </TabsTrigger>
          <TabsIndicator class="indicator" />
        </nav>
      </TabsList>
      <TabsContent v-for="s in sections" :key="s.value" :value="s.value">
        {{ s.label }} settings
      </TabsContent>
    </section>
  </TabsRoot>
  <output>{{ selected }}</output>
</template>
