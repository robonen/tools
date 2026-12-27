<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { ToolbarOrientation } from '../../composables/useToolbar';
import { ref } from 'vue';
import ToolbarButton from '../../components/ToolbarButton.vue';
import ToolbarLink from '../../components/ToolbarLink.vue';
import ToolbarRoot from '../../components/ToolbarRoot.vue';
import ToolbarSeparator from '../../components/ToolbarSeparator.vue';
import ToolbarToggleGroup from '../../components/ToolbarToggleGroup.vue';
import ToolbarToggleItem from '../../components/ToolbarToggleItem.vue';

const {
  orientation = 'horizontal',
  dir = 'ltr',
  loop = true,
  disabled = false,
  decorativeSeparator = false,
} = defineProps<{
  orientation?: ToolbarOrientation;
  dir?: Direction;
  loop?: boolean;
  disabled?: boolean;
  decorativeSeparator?: boolean;
}>();

const last = ref('none');
const saved = ref(false);
const marks = ref<string[]>(['bold']);
const align = ref<string | undefined>('left');
const stop = ref<string | null>(null);
</script>

<template>
  <button type="button" class="before">
    Before
  </button>

  <ToolbarRoot
    v-model:current-tab-stop-id="stop"
    :orientation="orientation"
    :dir="dir"
    :loop="loop"
    :disabled="disabled"
    aria-label="Text formatting"
    class="toolbar"
  >
    <ToolbarButton id="tb-cut" class="btn-cut" @click="last = 'cut'">
      Cut
    </ToolbarButton>
    <ToolbarButton id="tb-paste" disabled class="btn-paste" @click="last = 'paste'">
      Paste
    </ToolbarButton>
    <ToolbarButton v-if="!saved" id="tb-save" class="btn-save" @click="saved = true; last = 'save'">
      Save
    </ToolbarButton>

    <ToolbarSeparator :decorative="decorativeSeparator" class="sep-1" />

    <ToolbarToggleGroup v-model="marks" multiple aria-label="Text style" class="style-group">
      <ToolbarToggleItem id="tb-bold" value="bold" class="tog-bold">
        Bold
      </ToolbarToggleItem>
      <ToolbarToggleItem id="tb-italic" value="italic" class="tog-italic">
        Italic
      </ToolbarToggleItem>
    </ToolbarToggleGroup>

    <ToolbarSeparator :decorative="decorativeSeparator" class="sep-2" />

    <ToolbarToggleGroup v-model="align" aria-label="Alignment" class="align-group">
      <ToolbarToggleItem id="tb-left" value="left" class="tog-left">
        Left
      </ToolbarToggleItem>
      <ToolbarToggleItem id="tb-center" value="center" class="tog-center">
        Center
      </ToolbarToggleItem>
    </ToolbarToggleGroup>

    <ToolbarLink id="tb-help" href="#help" class="link-help" @click.prevent="last = 'help'">
      Help
    </ToolbarLink>
  </ToolbarRoot>

  <button type="button" class="after">
    After
  </button>

  <output data-last>{{ last }}</output>
  <output data-saved>{{ saved }}</output>
  <output data-marks>{{ marks.join(',') }}</output>
  <output data-align>{{ align ?? 'none' }}</output>
  <output data-stop>{{ stop ?? 'none' }}</output>
</template>
