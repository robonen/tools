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
      as="template"
      :direction="props.direction"
      :dir="props.dir"
      :keyboard-resize-by="props.keyboardResizeBy"
      v-slot="{ props: groupProps }"
    >
      <section v-bind="groupProps" :ref="groupProps.ref" aria-label="Workspace panels" class="group">
        <SplitterPanel
          as="template"
          :default-size="40"
          :min-size="15"
          :max-size="80"
          :collapsible="props.collapsible"
          :collapsed-size="0"
          v-slot="{ props: panelAProps }"
        >
          <div v-bind="panelAProps" :ref="panelAProps.ref" class="panel-a">
            Panel A
          </div>
        </SplitterPanel>
        <SplitterResizeHandle
          as="template"
          :disabled="props.disabled"
          v-slot="{ props: handleProps }"
        >
          <div
            v-bind="handleProps"
            :ref="handleProps.ref"
            aria-label="Resize panels"
            class="handle"
            style="width: 8px; height: 8px; flex-shrink: 0;"
          />
        </SplitterResizeHandle>
        <SplitterPanel
          as="template"
          :default-size="60"
          :min-size="20"
          :max-size="100"
          v-slot="{ props: panelBProps }"
        >
          <div v-bind="panelBProps" :ref="panelBProps.ref" class="panel-b">
            Panel B
          </div>
        </SplitterPanel>
      </section>
    </SplitterGroup>
    <output>{{ layout.map(n => Math.round(n)).join(',') }}</output>
  </div>
</template>
