<script setup lang="ts">
import type { SeparatorOrientation } from '../../index';
import { shallowRef } from 'vue';
import { Separator } from '../../index';

const props = withDefaults(defineProps<{
  orientation?: SeparatorOrientation;
  decorative?: boolean;
}>(), {
  orientation: 'horizontal',
  decorative: false,
});

const orient = shallowRef<SeparatorOrientation>(props.orientation);
const deco = shallowRef<boolean>(props.decorative);
</script>

<template>
  <div class="sep-host">
    <button type="button" data-flip-orient @click="orient = orient === 'horizontal' ? 'vertical' : 'horizontal'">
      Flip orientation
    </button>
    <button type="button" data-flip-deco @click="deco = !deco">
      Flip decorative
    </button>

    <Separator v-slot="{ props: sepProps }" as="template" :orientation="orient" :decorative="deco">
      <div v-bind="sepProps" :ref="sepProps.ref" class="sep-line custom-sep-line" style="height: 2px; width: 40px;" />
    </Separator>
  </div>
</template>
