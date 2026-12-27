<script setup lang="ts">
import { shallowRef } from 'vue';
import { ProgressIndicator, ProgressRoot } from '../../index';

const props = withDefaults(defineProps<{
  initialValue?: number | null;
  max?: number;
}>(), {
  initialValue: 40,
  max: 100,
});

const current = shallowRef<number | null>(props.initialValue);
</script>

<template>
  <div class="pr-host">
    <button type="button" data-finish @click="current = props.max">
      Complete
    </button>
    <button type="button" data-indet @click="current = null">
      Indeterminate
    </button>

    <ProgressRoot
      :model-value="current"
      :max="props.max"
      accessible-label="Upload progress"
      class="pr-root"
    >
      <ProgressIndicator v-slot="{ state, percentage }" class="pr-ind">
        <span data-summary>{{ state }}|{{ percentage ?? 'null' }}</span>
      </ProgressIndicator>
    </ProgressRoot>
  </div>
</template>
