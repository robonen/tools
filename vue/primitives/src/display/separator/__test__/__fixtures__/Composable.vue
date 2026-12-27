<script setup lang="ts">
import type { SeparatorOrientation } from '../../index';
import { shallowRef } from 'vue';
import { useSeparator } from '../../index';

const props = withDefaults(defineProps<{
  orientation?: SeparatorOrientation;
  decorative?: boolean;
}>(), {
  orientation: 'horizontal',
  decorative: false,
});

const orient = shallowRef<SeparatorOrientation>(props.orientation);
const deco = shallowRef<boolean>(props.decorative);

const { parts: { root } } = useSeparator({
  orientation: orient,
  decorative: deco,
});
</script>

<template>
  <div class="sep-host">
    <button type="button" data-flip-orient @click="orient = orient === 'horizontal' ? 'vertical' : 'horizontal'">
      Flip orientation
    </button>
    <button type="button" data-flip-deco @click="deco = !deco">
      Flip decorative
    </button>

    <div v-bind="root" :ref="root.ref" class="sep-line" style="height: 2px; width: 40px;" />
  </div>
</template>
