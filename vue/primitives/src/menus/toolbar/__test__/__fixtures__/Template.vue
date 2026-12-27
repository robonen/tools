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
    v-slot="{ props: rootProps }"
    v-model:current-tab-stop-id="stop"
    as="template"
    :orientation="orientation"
    :dir="dir"
    :loop="loop"
    :disabled="disabled"
  >
    <div v-bind="rootProps" :ref="rootProps.ref" aria-label="Text formatting" class="toolbar custom-toolbar">
      <ToolbarButton id="tb-cut" v-slot="{ props }" as="template">
        <button v-bind="props" :ref="props.ref" class="btn-cut custom-btn" @click="last = 'cut'">
          Cut
        </button>
      </ToolbarButton>
      <ToolbarButton id="tb-paste" v-slot="{ props }" as="template" disabled>
        <button v-bind="props" :ref="props.ref" class="btn-paste" @click="last = 'paste'">
          Paste
        </button>
      </ToolbarButton>
      <ToolbarButton v-if="!saved" id="tb-save" v-slot="{ props }" as="template">
        <button v-bind="props" :ref="props.ref" class="btn-save" @click="saved = true; last = 'save'">
          Save
        </button>
      </ToolbarButton>

      <ToolbarSeparator v-slot="{ props }" as="template" :decorative="decorativeSeparator">
        <span v-bind="props" :ref="props.ref" class="sep-1 custom-sep" />
      </ToolbarSeparator>

      <ToolbarToggleGroup v-slot="{ props: tgProps }" v-model="marks" as="template" multiple>
        <div v-bind="tgProps" :ref="tgProps.ref" aria-label="Text style" class="style-group custom-group">
          <ToolbarToggleItem id="tb-bold" v-slot="{ props }" as="template" value="bold">
            <button v-bind="props" :ref="props.ref" class="tog-bold custom-toggle">
              Bold
            </button>
          </ToolbarToggleItem>
          <ToolbarToggleItem id="tb-italic" value="italic" class="tog-italic">
            Italic
          </ToolbarToggleItem>
        </div>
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

      <ToolbarLink id="tb-help" v-slot="{ props }" as="template">
        <a v-bind="props" :ref="props.ref" href="#help" class="link-help custom-link" @click.prevent="last = 'help'">
          Help
        </a>
      </ToolbarLink>
    </div>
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
