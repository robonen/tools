<script setup lang="ts">
import type { CheckedState } from '../../../menu';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import {
  useMenu,
  useMenuCheckboxItem,
  useMenuGroup,
  useMenuItem,
  useMenuItemIndicator,
  useMenuRadioGroup,
  useMenuRadioItem,
  useMenuSeparator,
  useMenuSubTrigger,
} from '../../../menu';
import { useContextMenu } from '../../composables/useContextMenu';
import { useContextMenuContent } from '../../composables/useContextMenuContent';
import { useContextMenuTrigger } from '../../composables/useContextMenuTrigger';

const {
  defaultOpen = false,
  modal = true,
  disabled = false,
  dir = 'ltr',
  pressOpenDelay = 700,
  keepOpen = false,
} = defineProps<{
  defaultOpen?: boolean;
  modal?: boolean;
  disabled?: boolean;
  dir?: Direction;
  pressOpenDelay?: number;
  keepOpen?: boolean;
}>();

const last = ref('none');
const gridState = ref<CheckedState>(false);
const zoomState = ref('100%');

function choose(name: string, event: Event) {
  last.value = name;
  if (keepOpen)
    event.preventDefault();
}

const contextMenu = useContextMenu({
  defaultOpen,
  modal: () => modal,
  dir: () => dir,
  pressOpenDelay: () => pressOpenDelay,
});
const { open, rendered } = contextMenu;
const { parts: { trigger } } = useContextMenuTrigger({
  menu: contextMenu,
  disabled: () => disabled,
});

const contentApi = useContextMenuContent({ menu: contextMenu });
const { rendered: contentRendered, parts: { wrapper, content } } = contentApi;

const editGroup = useMenuGroup();
const { group: editGroupPart, label: editLabelPart } = editGroup.parts;
const { parts: { item: cutItem } } = useMenuItem({ content: contentApi, onSelect: e => choose('cut', e) });
const { parts: { item: copyItem } } = useMenuItem({ content: contentApi, onSelect: e => choose('copy', e) });
const { parts: { item: pasteItem } } = useMenuItem({ content: contentApi, disabled: true, onSelect: e => choose('paste', e) });

const { parts: { separator: sep1 } } = useMenuSeparator();
const { parts: { separator: sep2 } } = useMenuSeparator();

const gridApi = useMenuCheckboxItem({
  content: contentApi,
  checked: gridState,
  onSelect: (e) => {
    if (keepOpen)
      e.preventDefault();
  },
});
const { parts: { item: gridItem } } = gridApi;
const { rendered: gridIndRendered, parts: { indicator: gridInd } } = useMenuItemIndicator({ checked: gridApi.checked });

const radioGroup = useMenuRadioGroup<string>({ modelValue: zoomState });
const { group: radioGroupPart, label: radioLabelPart } = radioGroup.parts;
const zoom100 = useMenuRadioItem({
  content: contentApi,
  group: radioGroup,
  value: '100%',
  onSelect: (e) => {
    if (keepOpen)
      e.preventDefault();
  },
});
const { parts: { item: zoom100Item } } = zoom100;
const { rendered: zoom100IndRendered, parts: { indicator: zoom100Ind } } = useMenuItemIndicator({ checked: zoom100.checked });

const zoom200 = useMenuRadioItem({
  content: contentApi,
  group: radioGroup,
  value: '200%',
  onSelect: (e) => {
    if (keepOpen)
      e.preventDefault();
  },
});
const { parts: { item: zoom200Item } } = zoom200;
const { rendered: zoom200IndRendered, parts: { indicator: zoom200Ind } } = useMenuItemIndicator({ checked: zoom200.checked });

const sub = useMenu({ parent: contextMenu });
const { open: subOpen, rendered: subRendered } = sub;
const { parts: { trigger: subTrigger } } = useMenuSubTrigger({ menu: sub, content: contentApi });
const subContentApi = useContextMenuContent({ menu: sub });
const { rendered: subContentRendered, parts: { wrapper: subWrapper, content: subContent } } = subContentApi;
const { parts: { item: shareItem } } = useMenuItem({ content: subContentApi, onSelect: e => choose('share', e) });
</script>

<template>
  <div
    v-bind="trigger"
    :ref="trigger.ref"
    class="trigger"
    aria-label="Canvas"
    style="display: inline-flex; width: 160px; height: 90px; align-items: center; justify-content: center"
  >
    Right-click area
  </div>

  <button type="button" class="outside">
    Outside
  </button>

  <Teleport v-if="rendered" to="body">
    <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
      <div v-bind="content" :ref="content.ref" class="content" aria-label="Canvas">
        <div v-bind="editGroupPart">
          <div v-bind="editLabelPart" :ref="editLabelPart.ref" class="group-label">
            Edit
          </div>
          <div v-bind="cutItem" :ref="cutItem.ref">
            Cut
          </div>
          <div v-bind="copyItem" :ref="copyItem.ref">
            Copy
          </div>
          <div v-bind="pasteItem" :ref="pasteItem.ref">
            Paste
          </div>
        </div>

        <div v-bind="sep1" />

        <div v-bind="gridItem" :ref="gridItem.ref">
          <span v-if="gridIndRendered" v-bind="gridInd" :ref="gridInd.ref" class="check-ind">✓</span>
          Show grid
        </div>

        <div v-bind="radioGroupPart">
          <div v-bind="radioLabelPart" :ref="radioLabelPart.ref" class="radio-label">
            Zoom
          </div>
          <div v-bind="zoom100Item" :ref="zoom100Item.ref">
            <span v-if="zoom100IndRendered" v-bind="zoom100Ind" :ref="zoom100Ind.ref" class="radio-ind">•</span>
            100%
          </div>
          <div v-bind="zoom200Item" :ref="zoom200Item.ref">
            <span v-if="zoom200IndRendered" v-bind="zoom200Ind" :ref="zoom200Ind.ref" class="radio-ind">•</span>
            200%
          </div>
        </div>

        <div v-bind="sep2" />

        <div v-bind="subTrigger" :ref="subTrigger.ref" class="sub-trigger">
          Share
        </div>
      </div>
    </div>
  </Teleport>

  <Teleport v-if="subRendered" to="body">
    <div v-if="subContentRendered" v-bind="subWrapper" :ref="subWrapper.ref">
      <div v-bind="subContent" :ref="subContent.ref" class="sub-content">
        <div v-bind="shareItem" :ref="shareItem.ref">
          Copy link
        </div>
      </div>
    </div>
  </Teleport>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ gridState }}</output>
  <output data-zoom>{{ zoomState }}</output>
</template>
