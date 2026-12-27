<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { ToolbarOrientation } from '../../composables/useToolbar';
import { ref } from 'vue';
import { useToolbar } from '../../composables/useToolbar';
import { useToolbarButton } from '../../composables/useToolbarButton';
import { useToolbarLink } from '../../composables/useToolbarLink';
import { useToolbarSeparator } from '../../composables/useToolbarSeparator';
import { useToolbarToggleGroup, useToolbarToggleItem } from '../../composables/useToolbarToggleGroup';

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

const toolbar = useToolbar({
  orientation: () => orientation,
  dir: () => dir,
  loop: () => loop,
  disabled: () => disabled,
});
const { currentTabStopId, parts: { root } } = toolbar;

const { parts: { button: cutBtn } } = useToolbarButton({ toolbar, id: 'tb-cut' });
const { parts: { button: pasteBtn } } = useToolbarButton({ toolbar, id: 'tb-paste', disabled: true });
const { parts: { button: saveBtn } } = useToolbarButton({ toolbar, id: 'tb-save', disabled: () => saved.value });
const { parts: { separator: sep1 } } = useToolbarSeparator({ toolbar, decorative: () => decorativeSeparator });
const { parts: { separator: sep2 } } = useToolbarSeparator({ toolbar, decorative: () => decorativeSeparator });

const styleGroup = useToolbarToggleGroup<string>({
  toolbar,
  modelValue: marks,
  multiple: true,
});
const { parts: { root: styleGroupRoot } } = styleGroup;
const { parts: { item: boldItem } } = useToolbarToggleItem({ toolbar, group: styleGroup, value: 'bold', id: 'tb-bold' });
const { parts: { item: italicItem } } = useToolbarToggleItem({ toolbar, group: styleGroup, value: 'italic', id: 'tb-italic' });

const alignGroup = useToolbarToggleGroup<string>({
  toolbar,
  modelValue: align,
});
const { parts: { root: alignGroupRoot } } = alignGroup;
const { parts: { item: leftItem } } = useToolbarToggleItem({ toolbar, group: alignGroup, value: 'left', id: 'tb-left' });
const { parts: { item: centerItem } } = useToolbarToggleItem({ toolbar, group: alignGroup, value: 'center', id: 'tb-center' });

const { parts: { link: helpLink } } = useToolbarLink({ toolbar, id: 'tb-help' });
</script>

<template>
  <button type="button" class="before">
    Before
  </button>

  <div v-bind="root" :ref="root.ref" aria-label="Text formatting" class="toolbar">
    <button v-bind="cutBtn" :ref="cutBtn.ref" class="btn-cut" @click="last = 'cut'">
      Cut
    </button>
    <button v-bind="pasteBtn" :ref="pasteBtn.ref" class="btn-paste" @click="last = 'paste'">
      Paste
    </button>
    <button v-if="!saved" v-bind="saveBtn" :ref="saveBtn.ref" class="btn-save" @click="saved = true; last = 'save'">
      Save
    </button>

    <span v-bind="sep1" :ref="sep1.ref" class="sep-1" />

    <div v-bind="styleGroupRoot" :ref="styleGroupRoot.ref" aria-label="Text style" class="style-group">
      <button v-bind="boldItem" :ref="boldItem.ref" class="tog-bold">
        Bold
      </button>
      <button v-bind="italicItem" :ref="italicItem.ref" class="tog-italic">
        Italic
      </button>
    </div>

    <span v-bind="sep2" :ref="sep2.ref" class="sep-2" />

    <div v-bind="alignGroupRoot" :ref="alignGroupRoot.ref" aria-label="Alignment" class="align-group">
      <button v-bind="leftItem" :ref="leftItem.ref" class="tog-left">
        Left
      </button>
      <button v-bind="centerItem" :ref="centerItem.ref" class="tog-center">
        Center
      </button>
    </div>

    <a v-bind="helpLink" :ref="helpLink.ref" href="#help" class="link-help" @click.prevent="last = 'help'">
      Help
    </a>
  </div>

  <button type="button" class="after">
    After
  </button>

  <output data-last>{{ last }}</output>
  <output data-saved>{{ saved }}</output>
  <output data-marks>{{ marks.join(',') }}</output>
  <output data-align>{{ align ?? 'none' }}</output>
  <output data-stop>{{ currentTabStopId ?? 'none' }}</output>
</template>
