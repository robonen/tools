<script setup lang="ts">
import type { CheckedState } from '../../index';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import { usePopperAnchor } from '../../../../overlays/popper/composables/usePopperAnchor';
import { usePopperArrow } from '../../../../overlays/popper/composables/usePopperArrow';
import { useIsUsingKeyboard } from '../../composables/keyboard';
import { useMenu } from '../../composables/useMenu';
import { useMenuCheckboxItem } from '../../composables/useMenuCheckboxItem';
import { useMenuContent } from '../../composables/useMenuContent';
import { useMenuGroup } from '../../composables/useMenuGroup';
import { useMenuItem } from '../../composables/useMenuItem';
import { useMenuItemIndicator } from '../../composables/useMenuItemIndicator';
import { useMenuRadioGroup, useMenuRadioItem } from '../../composables/useMenuRadioGroup';
import { useMenuSeparator } from '../../composables/useMenuSeparator';
import { useMenuSubTrigger } from '../../composables/useMenuSubTrigger';

const {
  defaultOpen = false,
  modal = true,
  loop = false,
  dir = 'ltr',
  disableOutsideScroll,
  keepOpen = false,
} = defineProps<{
  defaultOpen?: boolean;
  modal?: boolean;
  loop?: boolean;
  dir?: Direction;
  disableOutsideScroll?: boolean;
  keepOpen?: boolean;
}>();

const last = ref('none');
const gridState = ref<CheckedState>(false);
const zoomState = ref('100%');
const isUsingKeyboard = useIsUsingKeyboard();

function choose(name: string, event: Event) {
  last.value = name;
  if (keepOpen)
    event.preventDefault();
}

const menu = useMenu({
  defaultOpen,
  modal: () => modal,
  dir: () => dir,
});
const { open, rendered } = menu;
const { parts: { anchor } } = usePopperAnchor({ popper: menu.popper });

const contentApi = useMenuContent({
  menu,
  loop: () => loop,
  disableOutsideScroll: () => disableOutsideScroll,
  onCloseAutoFocus: e => e.preventDefault(),
});
const { rendered: contentRendered, parts: { wrapper, content } } = contentApi;
const { path, parts: { wrapper: arrowWrapper, svg } } = usePopperArrow({ content: contentApi.popper });

const editGroup = useMenuGroup();
const { group: editGroupPart, label: editLabelPart } = editGroup.parts;
const { parts: { item: cutItem } } = useMenuItem({ content: contentApi, textValue: 'Cut', onSelect: e => choose('cut', e) });
const { parts: { item: copyItem } } = useMenuItem({ content: contentApi, textValue: 'Copy details', onSelect: e => choose('copy', e) });
const { parts: { item: pasteItem } } = useMenuItem({ content: contentApi, disabled: true, onSelect: e => choose('paste', e) });

const { parts: { separator: sep1 } } = useMenuSeparator();
const { parts: { separator: sep2 } } = useMenuSeparator();
const { parts: { separator: sep3 } } = useMenuSeparator();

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

const sub = useMenu({ parent: menu });
const { open: subOpen, rendered: subRendered } = sub;
const { parts: { trigger: subTrigger } } = useMenuSubTrigger({ menu: sub, content: contentApi });
const subContentApi = useMenuContent({ menu: sub });
const { rendered: subContentRendered, parts: { wrapper: subWrapper, content: subContent } } = subContentApi;
const { parts: { item: exportItem } } = useMenuItem({ content: subContentApi, onSelect: e => choose('export', e) });

function toggleFromTrigger() {
  menu.setOpen(!open.value, { reason: 'trigger', source: 'user' });
}

function openFromKeyboard(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault();
    isUsingKeyboard.value = true;
    menu.setOpen(true, { reason: 'trigger', source: 'user', event });
  }
}
</script>

<template>
  <button
    id="menu-anchor"
    v-bind="anchor"
    :ref="anchor.ref"
    type="button"
    class="trigger"
    aria-haspopup="menu"
    :aria-expanded="open"
    @click="toggleFromTrigger"
    @keydown="openFromKeyboard"
  >
    Actions
  </button>

  <button type="button" class="outside">
    Outside
  </button>

  <Teleport v-if="rendered" to="body">
    <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
      <div v-bind="content" :ref="content.ref" class="content" aria-labelledby="menu-anchor">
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

        <div v-bind="sep2" />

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

        <div v-bind="sep3" />

        <div v-bind="subTrigger" :ref="subTrigger.ref" class="sub-trigger">
          More
        </div>

        <span v-bind="arrowWrapper" :ref="arrowWrapper.ref">
          <svg v-bind="svg" :ref="svg.ref"><path :d="path" /></svg>
        </span>
      </div>
    </div>
  </Teleport>

  <Teleport v-if="subRendered" to="body">
    <div v-if="subContentRendered" v-bind="subWrapper" :ref="subWrapper.ref">
      <div v-bind="subContent" :ref="subContent.ref" class="sub-content">
        <div v-bind="exportItem" :ref="exportItem.ref">
          Export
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
