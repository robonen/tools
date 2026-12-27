<script setup lang="ts">
import type { Align, Side } from '../../composables/placement';
import { shallowRef } from 'vue';
import PopperAnchor from '../../components/PopperAnchor.vue';
import PopperArrow from '../../components/PopperArrow.vue';
import PopperContent from '../../components/PopperContent.vue';
import PopperRoot from '../../components/PopperRoot.vue';

const { side, align, sideOffset = 0, atBottom = false } = defineProps<{ side?: Side; align?: Align; sideOffset?: number; atBottom?: boolean }>();
const placed = shallowRef(0);
</script>

<template>
  <PopperRoot>
    <PopperAnchor v-slot="{ props }" as="template">
      <button v-bind="props" :ref="props.ref" type="button" class="mine" :style="atBottom ? 'position: fixed; bottom: 0; left: 200px' : 'margin: 120px 200px'">
        Anchor
      </button>
    </PopperAnchor>
    <PopperContent :side="side" :align="align" :side-offset="sideOffset" class="content" style="width: 80px; height: 40px" @placed="placed++">
      Floating
      <PopperArrow v-slot="{ props }" as="template">
        <svg v-bind="props" :ref="props.ref" viewBox="0 0 12 6" preserveAspectRatio="none"><path d="M0 0L6 6L12 0" /></svg>
      </PopperArrow>
    </PopperContent>
  </PopperRoot>
  <output data-placed>{{ placed }}</output>
</template>
