<script setup lang="ts">
import { ref } from 'vue';
import SwitchRoot from '../../components/SwitchRoot.vue';
import SwitchThumb from '../../components/SwitchThumb.vue';

const { defaultChecked = false, disabled = false, required = false, name, label = 'Wi-Fi' } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; required?: boolean; name?: string; label?: string }>();
const on = ref(defaultChecked);
</script>

<template>
  <form aria-label="Settings">
    <SwitchRoot v-slot="{ props }" v-model="on" :default-value="defaultChecked" :disabled="disabled" :required="required" :name="name" as="template">
      <button v-bind="props" :ref="props.ref" class="mine" :aria-label="label">
        <SwitchThumb />
      </button>
    </SwitchRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ on }}</output>
</template>
