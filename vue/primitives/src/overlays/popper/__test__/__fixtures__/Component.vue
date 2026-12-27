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
    <PopperAnchor as="button" :style="atBottom ? 'position: fixed; bottom: 0; left: 200px' : 'margin: 120px 200px'">
      Anchor
    </PopperAnchor>
    <PopperContent :side="side" :align="align" :side-offset="sideOffset" class="content" style="width: 80px; height: 40px" @placed="placed++">
      Floating
      <PopperArrow />
    </PopperContent>
  </PopperRoot>
  <output data-placed>{{ placed }}</output>
</template>
