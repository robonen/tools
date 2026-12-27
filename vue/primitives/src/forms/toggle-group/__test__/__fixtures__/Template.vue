<script setup lang="ts">
import { ref } from 'vue';
import ToggleGroupItem from '../../components/ToggleGroupItem.vue';
import ToggleGroupRoot from '../../components/ToggleGroupRoot.vue';

const { multiple = false, defaultValue, disabled = false, required = false, name, lockItalic = false, roving = true } = defineProps<{ multiple?: boolean; defaultValue?: string | string[]; disabled?: boolean; required?: boolean; name?: string; lockItalic?: boolean; roving?: boolean }>();
const marks = ['bold', 'italic', 'underline'];
const initial = defaultValue ?? (multiple ? ['bold'] : 'bold');
const model = ref<string | string[] | undefined>(initial);
</script>

<template>
  <form aria-label="Editor">
    <ToggleGroupRoot v-slot="{ props: group }" v-model="model" :multiple="multiple" :default-value="initial" :disabled="disabled" :required="required" :name="name" :roving-focus="roving" as="template">
      <div v-bind="group" :ref="group.ref" class="mine" aria-label="Formatting">
        <ToggleGroupItem v-for="mark in marks" v-slot="{ props }" :key="mark" :value="mark" :disabled="lockItalic && mark === 'italic'" as="template">
          <button v-bind="props" :ref="props.ref" :aria-label="mark">
            {{ mark[0] }}
          </button>
        </ToggleGroupItem>
      </div>
    </ToggleGroupRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ [model].flat().filter(Boolean).join(',') }}</output>
</template>
