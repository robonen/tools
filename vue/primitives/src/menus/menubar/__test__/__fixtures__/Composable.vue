<script setup lang="ts">
import type { CheckedState } from '../../../menu';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import { usePopperArrow } from '../../../../overlays/popper/composables/usePopperArrow';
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
import { useMenubar } from '../../composables/useMenubar';
import { useMenubarContent } from '../../composables/useMenubarContent';
import { useMenubarMenu } from '../../composables/useMenubarMenu';
import { useMenubarTrigger } from '../../composables/useMenubarTrigger';

const {
  defaultValue,
  disabled = false,
  editDisabled = false,
  loop = true,
  dir = 'ltr',
  keepOpen = false,
} = defineProps<{
  defaultValue?: string;
  disabled?: boolean;
  editDisabled?: boolean;
  loop?: boolean;
  dir?: Direction;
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

const menubar = useMenubar({
  defaultValue,
  disabled: () => disabled,
  loop: () => loop,
  dir: () => dir,
});
const { value: activeMenu, parts: { root } } = menubar;

// ── File menu ───────────────────────────────────────────────────────────────
const fileMenu = useMenubarMenu({ menubar, value: 'file' });
const { rendered: fileRendered } = fileMenu;
const { parts: { trigger: fileTrigger } } = useMenubarTrigger({ menu: fileMenu });
const fileContentApi = useMenubarContent({ menu: fileMenu });
const { rendered: fileContentRendered, parts: { wrapper: fileWrapper, content: fileContent } } = fileContentApi;
const { path: fileArrowPath, parts: { wrapper: fileArrowWrapper, svg: fileArrowSvg } } = usePopperArrow({ content: fileContentApi.popper });

const fileGroup = useMenuGroup();
const { group: fileGroupPart, label: fileLabelPart } = fileGroup.parts;
const { parts: { item: newItem } } = useMenuItem({ content: fileContentApi, onSelect: e => choose('new', e) });
const { parts: { item: saveItem } } = useMenuItem({ content: fileContentApi, onSelect: e => choose('save', e) });
const { parts: { item: printItem } } = useMenuItem({ content: fileContentApi, disabled: true, onSelect: e => choose('print', e) });
const { parts: { separator: fileSep } } = useMenuSeparator();

const shareSub = useMenu({ parent: fileMenu });
const { open: subOpen, rendered: subRendered } = shareSub;
const { parts: { trigger: subTrigger } } = useMenuSubTrigger({ menu: shareSub, content: fileContentApi });
const subContentApi = useMenubarContent({ menu: shareSub });
const { rendered: subContentRendered, parts: { wrapper: subWrapper, content: subContent } } = subContentApi;
const { parts: { item: emailItem } } = useMenuItem({ content: subContentApi, onSelect: e => choose('email', e) });

// ── Edit menu ───────────────────────────────────────────────────────────────
const editMenu = useMenubarMenu({ menubar, value: 'edit' });
const { rendered: editRendered } = editMenu;
const { parts: { trigger: editTrigger } } = useMenubarTrigger({
  menu: editMenu,
  disabled: () => editDisabled,
});
const editContentApi = useMenubarContent({ menu: editMenu });
const { rendered: editContentRendered, parts: { wrapper: editWrapper, content: editContent } } = editContentApi;
const { parts: { item: undoItem } } = useMenuItem({ content: editContentApi, onSelect: e => choose('undo', e) });
const { parts: { item: cutItem } } = useMenuItem({ content: editContentApi, onSelect: e => choose('cut', e) });

// ── View menu ───────────────────────────────────────────────────────────────
const viewMenu = useMenubarMenu({ menubar, value: 'view' });
const { rendered: viewRendered } = viewMenu;
const { parts: { trigger: viewTrigger } } = useMenubarTrigger({ menu: viewMenu });
const viewContentApi = useMenubarContent({ menu: viewMenu });
const { rendered: viewContentRendered, parts: { wrapper: viewWrapper, content: viewContent } } = viewContentApi;

const gridApi = useMenuCheckboxItem({
  content: viewContentApi,
  checked: gridState,
  onSelect: (e) => {
    if (keepOpen)
      e.preventDefault();
  },
});
const { parts: { item: gridItem } } = gridApi;
const { rendered: gridIndRendered, parts: { indicator: gridInd } } = useMenuItemIndicator({ checked: gridApi.checked });
const { parts: { separator: viewSep } } = useMenuSeparator();

const radioGroup = useMenuRadioGroup<string>({ modelValue: zoomState });
const { group: radioGroupPart, label: radioLabelPart } = radioGroup.parts;
const zoom100 = useMenuRadioItem({
  content: viewContentApi,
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
  content: viewContentApi,
  group: radioGroup,
  value: '200%',
  onSelect: (e) => {
    if (keepOpen)
      e.preventDefault();
  },
});
const { parts: { item: zoom200Item } } = zoom200;
const { rendered: zoom200IndRendered, parts: { indicator: zoom200Ind } } = useMenuItemIndicator({ checked: zoom200.checked });
</script>

<template>
  <div v-bind="root" :ref="root.ref" aria-label="Application" class="bar">
    <button v-bind="fileTrigger" :ref="fileTrigger.ref" class="trigger trigger-file">
      File
    </button>
    <button v-bind="editTrigger" :ref="editTrigger.ref" class="trigger trigger-edit">
      Edit
    </button>
    <button v-bind="viewTrigger" :ref="viewTrigger.ref" class="trigger trigger-view">
      View
    </button>
  </div>

  <button type="button" class="outside" :style="{ marginLeft: '320px' }">
    Outside
  </button>

  <Teleport v-if="fileRendered" to="body">
    <div v-if="fileContentRendered" v-bind="fileWrapper" :ref="fileWrapper.ref">
      <div v-bind="fileContent" :ref="fileContent.ref" class="content content-file">
        <div v-bind="fileGroupPart">
          <div v-bind="fileLabelPart" :ref="fileLabelPart.ref" class="group-label">
            Document
          </div>
          <div v-bind="newItem" :ref="newItem.ref">
            New file
          </div>
          <div v-bind="saveItem" :ref="saveItem.ref">
            Save
          </div>
          <div v-bind="printItem" :ref="printItem.ref">
            Print
          </div>
        </div>

        <div v-bind="fileSep" />

        <div v-bind="subTrigger" :ref="subTrigger.ref" class="sub-trigger">
          Share
        </div>

        <span v-bind="fileArrowWrapper" :ref="fileArrowWrapper.ref">
          <svg v-bind="fileArrowSvg" :ref="fileArrowSvg.ref"><path :d="fileArrowPath" /></svg>
        </span>
      </div>
    </div>
  </Teleport>

  <Teleport v-if="subRendered" to="body">
    <div v-if="subContentRendered" v-bind="subWrapper" :ref="subWrapper.ref">
      <div v-bind="subContent" :ref="subContent.ref" class="sub-content">
        <div v-bind="emailItem" :ref="emailItem.ref">
          Email
        </div>
      </div>
    </div>
  </Teleport>

  <Teleport v-if="editRendered" to="body">
    <div v-if="editContentRendered" v-bind="editWrapper" :ref="editWrapper.ref">
      <div v-bind="editContent" :ref="editContent.ref" class="content content-edit">
        <div v-bind="undoItem" :ref="undoItem.ref">
          Undo
        </div>
        <div v-bind="cutItem" :ref="cutItem.ref">
          Cut
        </div>
      </div>
    </div>
  </Teleport>

  <Teleport v-if="viewRendered" to="body">
    <div v-if="viewContentRendered" v-bind="viewWrapper" :ref="viewWrapper.ref">
      <div v-bind="viewContent" :ref="viewContent.ref" class="content content-view">
        <div v-bind="gridItem" :ref="gridItem.ref">
          <span v-if="gridIndRendered" v-bind="gridInd" :ref="gridInd.ref" class="check-ind">✓</span>
          Show grid
        </div>

        <div v-bind="viewSep" />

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
      </div>
    </div>
  </Teleport>

  <output data-active>{{ activeMenu ?? 'none' }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ gridState }}</output>
  <output data-zoom>{{ zoomState }}</output>
</template>
