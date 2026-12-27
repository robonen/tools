<script setup lang="ts">
import { ref } from 'vue';
import PinInputInput from '../../components/PinInputInput.vue';
import PinInputRoot from '../../components/PinInputRoot.vue';

const { defaultValue = [], length = 4, type = 'text', mask = false, otp = false, disabled = false, required = false, name, placeholder = '○', dir, cellDisabled } = defineProps<{ defaultValue?: string[]; length?: number; type?: 'text' | 'number'; mask?: boolean; otp?: boolean; disabled?: boolean; required?: boolean; name?: string; placeholder?: string; dir?: 'ltr' | 'rtl'; cellDisabled?: number }>();
const done = ref('');
const model = ref<string[]>(defaultValue);
</script>

<template>
  <form aria-label="Verify" @submit.prevent>
    <PinInputRoot v-slot="{ props: root }" v-model="model" :default-value="defaultValue" :length="length" :type="type" :mask="mask" :otp="otp" :disabled="disabled" :required="required" :name="name" :placeholder="placeholder" :dir="dir" as="template" @complete="done = $event">
      <div v-bind="root" :ref="root.ref" class="mine" aria-label="Code">
        <PinInputInput v-for="i in length" :key="i" v-slot="{ props }" :index="i - 1" :disabled="cellDisabled === i - 1" as="template">
          <input v-bind="props" :ref="props.ref">
        </PinInputInput>
      </div>
    </PinInputRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output data-code>{{ model.join('') }}</output>
  <output data-done>{{ done }}</output>
</template>
