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
import { useDropdownMenu } from '../../composables/useDropdownMenu';
import { useDropdownMenuContent } from '../../composables/useDropdownMenuContent';
import { useDropdownMenuTrigger } from '../../composables/useDropdownMenuTrigger';

const {
  defaultOpen = false,
  modal = true,
  disabled = false,
  dir = 'ltr',
  keepOpen = false,
} = defineProps<{
  defaultOpen?: boolean;
  modal?: boolean;
  disabled?: boolean;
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

const dropdown = useDropdownMenu({
  defaultOpen,
  modal: () => modal,
  dir: () => dir,
});
const { open, rendered } = dropdown;
const { parts: { trigger } } = useDropdownMenuTrigger({
  menu: dropdown,
  disabled: () => disabled,
});

const contentApi = useDropdownMenuContent({ menu: dropdown });
const { rendered: contentRendered, parts: { wrapper, content } } = contentApi;
const { path, parts: { wrapper: arrowWrapper, svg } } = usePopperArrow({ content: contentApi.popper });

const editGroup = useMenuGroup();
const { group: editGroupPart, label: editLabelPart } = editGroup.parts;
const { parts: { item: profileItem } } = useMenuItem({ content: contentApi, onSelect: e => choose('profile', e) });
const { parts: { item: settingsItem } } = useMenuItem({ content: contentApi, onSelect: e => choose('settings', e) });
const { parts: { item: billingItem } } = useMenuItem({ content: contentApi, disabled: true, onSelect: e => choose('billing', e) });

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

const sub = useMenu({ parent: dropdown });
const { open: subOpen, rendered: subRendered } = sub;
const { parts: { trigger: subTrigger } } = useMenuSubTrigger({ menu: sub, content: contentApi });
const subContentApi = useDropdownMenuContent({ menu: sub });
const { rendered: subContentRendered, parts: { wrapper: subWrapper, content: subContent } } = subContentApi;
const { parts: { item: inviteItem } } = useMenuItem({ content: subContentApi, onSelect: e => choose('invite', e) });
</script>

<template>
  <button v-bind="trigger" :ref="trigger.ref" class="trigger">
    Options
  </button>

  <button type="button" class="outside">
    Outside
  </button>

  <Teleport v-if="rendered" to="body">
    <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
      <div v-bind="content" :ref="content.ref" class="content">
        <div v-bind="editGroupPart">
          <div v-bind="editLabelPart" :ref="editLabelPart.ref" class="group-label">
            Account
          </div>
          <div v-bind="profileItem" :ref="profileItem.ref">
            Profile
          </div>
          <div v-bind="settingsItem" :ref="settingsItem.ref">
            Settings
          </div>
          <div v-bind="billingItem" :ref="billingItem.ref">
            Billing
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
          Invite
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
        <div v-bind="inviteItem" :ref="inviteItem.ref">
          Email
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
