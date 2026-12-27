<script setup lang="ts">
import type { CheckedState } from '../../../menu';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import MenubarContent from '../../components/MenubarContent.vue';
import MenubarMenu from '../../components/MenubarMenu.vue';
import MenubarRoot from '../../components/MenubarRoot.vue';
import MenubarSubContent from '../../components/MenubarSubContent.vue';
import MenubarTrigger from '../../components/MenubarTrigger.vue';
import {
  MenubarArrow,
  MenubarCheckboxItem,
  MenubarGroup,
  MenubarItem,
  MenubarItemIndicator,
  MenubarLabel,
  MenubarPortal,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarSub,
  MenubarSubTrigger,
} from '../../index';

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

const active = ref<string | undefined>(defaultValue);
const subOpen = ref(false);
const last = ref('none');
const grid = ref<CheckedState>(false);
const zoom = ref('100%');

function choose(name: string, event: Event) {
  last.value = name;
  if (keepOpen)
    event.preventDefault();
}
</script>

<template>
  <MenubarRoot
    v-model="active"
    :default-value="defaultValue"
    :disabled="disabled"
    :loop="loop"
    :dir="dir"
    aria-label="Application"
    class="bar"
  >
    <MenubarMenu value="file">
      <MenubarTrigger class="trigger trigger-file">
        File
      </MenubarTrigger>
      <MenubarPortal>
        <MenubarContent class="content content-file">
          <MenubarGroup>
            <MenubarLabel class="group-label">
              Document
            </MenubarLabel>
            <MenubarItem @select="e => choose('new', e)">
              New file
            </MenubarItem>
            <MenubarItem @select="e => choose('save', e)">
              Save
            </MenubarItem>
            <MenubarItem disabled @select="e => choose('print', e)">
              Print
            </MenubarItem>
          </MenubarGroup>

          <MenubarSeparator />

          <MenubarSub v-model:open="subOpen">
            <MenubarSubTrigger class="sub-trigger">
              Share
            </MenubarSubTrigger>
            <MenubarPortal>
              <MenubarSubContent class="sub-content">
                <MenubarItem @select="e => choose('email', e)">
                  Email
                </MenubarItem>
              </MenubarSubContent>
            </MenubarPortal>
          </MenubarSub>

          <MenubarArrow />
        </MenubarContent>
      </MenubarPortal>
    </MenubarMenu>

    <MenubarMenu value="edit">
      <MenubarTrigger :disabled="editDisabled" class="trigger trigger-edit">
        Edit
      </MenubarTrigger>
      <MenubarPortal>
        <MenubarContent class="content content-edit">
          <MenubarItem @select="e => choose('undo', e)">
            Undo
          </MenubarItem>
          <MenubarItem @select="e => choose('cut', e)">
            Cut
          </MenubarItem>
        </MenubarContent>
      </MenubarPortal>
    </MenubarMenu>

    <MenubarMenu value="view">
      <MenubarTrigger class="trigger trigger-view">
        View
      </MenubarTrigger>
      <MenubarPortal>
        <MenubarContent class="content content-view">
          <MenubarCheckboxItem v-model:checked="grid" @select="e => { if (keepOpen) e.preventDefault(); }">
            <MenubarItemIndicator class="check-ind">
              ✓
            </MenubarItemIndicator>
            Show grid
          </MenubarCheckboxItem>

          <MenubarSeparator />

          <MenubarRadioGroup v-model="zoom">
            <MenubarLabel class="radio-label">
              Zoom
            </MenubarLabel>
            <MenubarRadioItem value="100%" @select="e => { if (keepOpen) e.preventDefault(); }">
              <MenubarItemIndicator class="radio-ind">
                •
              </MenubarItemIndicator>
              100%
            </MenubarRadioItem>
            <MenubarRadioItem value="200%" @select="e => { if (keepOpen) e.preventDefault(); }">
              <MenubarItemIndicator class="radio-ind">
                •
              </MenubarItemIndicator>
              200%
            </MenubarRadioItem>
          </MenubarRadioGroup>
        </MenubarContent>
      </MenubarPortal>
    </MenubarMenu>
  </MenubarRoot>

  <button type="button" class="outside" :style="{ marginLeft: '320px' }">
    Outside
  </button>

  <output data-active>{{ active ?? 'none' }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
