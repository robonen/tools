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
    v-slot="{ props: rootProps }"
    v-model="active"
    as="template"
    :default-value="defaultValue"
    :disabled="disabled"
    :loop="loop"
    :dir="dir"
  >
    <div v-bind="rootProps" :ref="rootProps.ref" aria-label="Application" class="bar custom-bar">
      <MenubarMenu value="file">
        <MenubarTrigger v-slot="{ props }" as="template">
          <button v-bind="props" :ref="props.ref" class="trigger trigger-file mine">
            File
          </button>
        </MenubarTrigger>
        <MenubarPortal>
          <MenubarContent v-slot="{ props }" as="template">
            <div v-bind="props" :ref="props.ref" class="content content-file custom-menu">
              <MenubarGroup v-slot="{ props: gProps }" as="template">
                <div v-bind="gProps">
                  <MenubarLabel v-slot="{ props: lProps }" as="template">
                    <div v-bind="lProps" :ref="lProps.ref" class="group-label">
                      Document
                    </div>
                  </MenubarLabel>
                  <MenubarItem v-slot="{ props: iProps }" as="template" @select="e => choose('new', e)">
                    <div v-bind="iProps" :ref="iProps.ref" class="custom-item">
                      New file
                    </div>
                  </MenubarItem>
                  <MenubarItem v-slot="{ props: iProps }" as="template" @select="e => choose('save', e)">
                    <div v-bind="iProps" :ref="iProps.ref">
                      Save
                    </div>
                  </MenubarItem>
                  <MenubarItem v-slot="{ props: iProps }" as="template" disabled @select="e => choose('print', e)">
                    <div v-bind="iProps" :ref="iProps.ref">
                      Print
                    </div>
                  </MenubarItem>
                </div>
              </MenubarGroup>

              <MenubarSeparator />

              <MenubarSub v-model:open="subOpen">
                <MenubarSubTrigger v-slot="{ props: stProps }" as="template">
                  <div v-bind="stProps" :ref="stProps.ref" class="sub-trigger">
                    Share
                  </div>
                </MenubarSubTrigger>
                <MenubarPortal>
                  <MenubarSubContent v-slot="{ props: scProps }" as="template">
                    <div v-bind="scProps" :ref="scProps.ref" class="sub-content custom-sub">
                      <MenubarItem @select="e => choose('email', e)">
                        Email
                      </MenubarItem>
                    </div>
                  </MenubarSubContent>
                </MenubarPortal>
              </MenubarSub>

              <MenubarArrow />
            </div>
          </MenubarContent>
        </MenubarPortal>
      </MenubarMenu>

      <MenubarMenu value="edit">
        <MenubarTrigger v-slot="{ props }" as="template" :disabled="editDisabled">
          <button v-bind="props" :ref="props.ref" class="trigger trigger-edit">
            Edit
          </button>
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
        <MenubarTrigger v-slot="{ props }" as="template">
          <button v-bind="props" :ref="props.ref" class="trigger trigger-view">
            View
          </button>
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
    </div>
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
