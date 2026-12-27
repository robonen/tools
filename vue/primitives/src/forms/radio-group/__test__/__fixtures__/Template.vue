<script setup lang="ts">
import { ref } from 'vue';
import RadioGroupIndicator from '../../components/RadioGroupIndicator.vue';
import RadioGroupItem from '../../components/RadioGroupItem.vue';
import RadioGroupRoot from '../../components/RadioGroupRoot.vue';

const { defaultValue = 'starter', disabled = false, required = false, name, lockPro = false, orientation } = defineProps<{ defaultValue?: string; disabled?: boolean; required?: boolean; name?: string; lockPro?: boolean; orientation?: 'horizontal' | 'vertical' }>();
const plans = ['starter', 'pro', 'team'];
const model = ref<string | undefined>(defaultValue || undefined);
</script>

<template>
  <form aria-label="Billing">
    <RadioGroupRoot v-slot="{ props: group }" v-model="model" :default-value="defaultValue || undefined" :disabled="disabled" :required="required" :name="name" :orientation="orientation" as="template">
      <div v-bind="group" :ref="group.ref" class="mine" aria-label="Plan">
        <RadioGroupItem v-for="plan in plans" v-slot="{ props }" :key="plan" :value="plan" :disabled="lockPro && plan === 'pro'" as="template">
          <button v-bind="props" :ref="props.ref" :aria-label="plan">
            <RadioGroupIndicator class="dot" />
          </button>
        </RadioGroupItem>
      </div>
    </RadioGroupRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ model }}</output>
</template>
