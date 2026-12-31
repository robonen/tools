<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { SplitterDirection } from '../../composables/useSplitter';
import { ref } from 'vue';
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from '../../index';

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
</script>

<template>
  <div style="width: 400px; height: 200px;">
    <SplitterGroup
      v-model:layout="layout"
      aria-label="Workspace panels"
      :direction="props.direction"
      :dir="props.dir"
      :keyboard-resize-by="props.keyboardResizeBy"
      class="group"
    >
      <SplitterPanel
        :default-size="40"
        :min-size="15"
        :max-size="80"
        :collapsible="props.collapsible"
        :collapsed-size="0"
        class="panel-a"
      >
        Panel A
      </SplitterPanel>
      <SplitterResizeHandle
        aria-label="Resize panels"
        :disabled="props.disabled"
        class="handle"
        style="width: 8px; height: 8px; flex-shrink: 0;"
      />
      <SplitterPanel
        :default-size="60"
        :min-size="20"
        :max-size="100"
        class="panel-b"
      >
        Panel B
      </SplitterPanel>
    </SplitterGroup>
    <output>{{ layout.map(n => Math.round(n)).join(',') }}</output>
  </div>
</template>
