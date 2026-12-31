<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { SplitterDirection } from '../../composables/useSplitter';
import { ref } from 'vue';
import { useSplitterGroup, useSplitterPanel, useSplitterResizeHandle } from '../../index';

const props = withDefaults(defineProps<{
  direction?: SplitterDirection;
  dir?: Direction;
  disabled?: boolean;
  collapsible?: boolean;
  keyboardResizeBy?: number;
}>(), {
  direction: 'horizontal',
  dir: 'ltr',
  disabled: false,
  collapsible: true,
  keyboardResizeBy: 10,
});

const layout = ref<number[]>([40, 60]);

const splitter = useSplitterGroup({
  layout,
  direction: () => props.direction,
  dir: () => props.dir,
  keyboardResizeBy: () => props.keyboardResizeBy,
  onChange: (next) => {
    layout.value = next;
  },
});

const panelA = useSplitterPanel({
  group: splitter,
  defaultSize: 40,
  minSize: 15,
  maxSize: 80,
  collapsible: () => props.collapsible,
  collapsedSize: 0,
});

const handleApi = useSplitterResizeHandle({
  group: splitter,
  disabled: () => props.disabled,
});

const panelB = useSplitterPanel({
  group: splitter,
  defaultSize: 60,
  minSize: 20,
  maxSize: 100,
});

const { group } = splitter.parts;
const { panel: partA } = panelA.parts;
const { handle } = handleApi.parts;
const { panel: partB } = panelB.parts;
</script>

<template>
  <div style="width: 400px; height: 200px;">
    <div v-bind="group" :ref="group.ref" aria-label="Workspace panels" class="group">
      <div v-bind="partA" :ref="partA.ref" class="panel-a">
        Panel A
      </div>
      <div
        v-bind="handle"
        :ref="handle.ref"
        aria-label="Resize panels"
        class="handle"
        style="width: 8px; height: 8px; flex-shrink: 0;"
      />
      <div v-bind="partB" :ref="partB.ref" class="panel-b">
        Panel B
      </div>
    </div>
    <output>{{ layout.map(n => Math.round(n)).join(',') }}</output>
  </div>
</template>
