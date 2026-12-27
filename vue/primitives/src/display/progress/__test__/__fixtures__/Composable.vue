<script setup lang="ts">
import { shallowRef } from 'vue';
import { useProgress } from '../../index';

const props = withDefaults(defineProps<{
  initialValue?: number | null;
  max?: number;
}>(), {
  initialValue: 40,
  max: 100,
});

const current = shallowRef<number | null>(props.initialValue);

const bar = useProgress({
  modelValue: current,
  max: () => props.max,
  accessibleLabel: 'Upload progress',
});

const { state, percentage } = bar;
const { root, indicator } = bar.parts;
</script>

<template>
  <div class="pr-host">
    <button type="button" data-finish @click="current = props.max">
      Complete
    </button>
    <button type="button" data-indet @click="current = null">
      Indeterminate
    </button>

    <div v-bind="root" :ref="root.ref" class="pr-root">
      <div v-bind="indicator" :ref="indicator.ref" class="pr-ind">
        <span data-summary>{{ state }}|{{ percentage ?? 'null' }}</span>
      </div>
    </div>
  </div>
</template>
