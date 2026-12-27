<script setup lang="ts">
import type { Align, Side } from '../../composables/placement';
import { shallowRef } from 'vue';
import { usePopper } from '../../composables/usePopper';
import { usePopperAnchor } from '../../composables/usePopperAnchor';
import { usePopperArrow } from '../../composables/usePopperArrow';
import { usePopperContent } from '../../composables/usePopperContent';

const { side, align, sideOffset = 0, atBottom = false } = defineProps<{ side?: Side; align?: Align; sideOffset?: number; atBottom?: boolean }>();
const placed = shallowRef(0);

const popper = usePopper();
const { parts: { anchor } } = usePopperAnchor({ popper });
const content = usePopperContent({ popper, side: () => side, align: () => align, sideOffset: () => sideOffset, onPlaced: () => placed.value++ });
const { wrapper, content: inner } = content.parts;
const { path, parts: { wrapper: arrowWrapper, svg } } = usePopperArrow({ content });
</script>

<template>
  <button v-bind="anchor" :ref="anchor.ref" type="button" :style="atBottom ? 'position: fixed; bottom: 0; left: 200px' : 'margin: 120px 200px'">
    Anchor
  </button>
  <div v-bind="wrapper" :ref="wrapper.ref">
    <div v-bind="inner" :ref="inner.ref" class="content" style="width: 80px; height: 40px">
      Floating
      <span v-bind="arrowWrapper" :ref="arrowWrapper.ref">
        <svg v-bind="svg" :ref="svg.ref"><path :d="path" /></svg>
      </span>
    </div>
  </div>
  <output data-placed>{{ placed }}</output>
</template>
