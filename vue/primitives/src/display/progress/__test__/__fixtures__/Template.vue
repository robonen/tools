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
      v-slot="{ props: rootProps }"
      as="template"
      :model-value="current"
      :max="props.max"
      accessible-label="Upload progress"
    >
      <div v-bind="rootProps" :ref="rootProps.ref" class="pr-root custom-pr-root">
        <ProgressIndicator v-slot="{ props: indProps, state, percentage }" as="template">
          <div v-bind="indProps" :ref="indProps.ref" class="pr-ind custom-pr-ind">
            <span data-summary>{{ state }}|{{ percentage ?? 'null' }}</span>
          </div>
        </ProgressIndicator>
      </div>
    </ProgressRoot>
  </div>
</template>
