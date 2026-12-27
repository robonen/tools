<script setup lang="ts">
import type { CheckedState } from '../../index';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import MenuCheckboxItem from '../../components/MenuCheckboxItem.vue';
import MenuContent from '../../components/MenuContent.vue';
import MenuGroup from '../../components/MenuGroup.vue';
import MenuItem from '../../components/MenuItem.vue';
import MenuItemIndicator from '../../components/MenuItemIndicator.vue';
import MenuLabel from '../../components/MenuLabel.vue';
import MenuPortal from '../../components/MenuPortal.vue';
import MenuRadioGroup from '../../components/MenuRadioGroup.vue';
import MenuRadioItem from '../../components/MenuRadioItem.vue';
import MenuRoot from '../../components/MenuRoot.vue';
import MenuSeparator from '../../components/MenuSeparator.vue';
import MenuSub from '../../components/MenuSub.vue';
import MenuSubContent from '../../components/MenuSubContent.vue';
import MenuSubTrigger from '../../components/MenuSubTrigger.vue';
import { MenuAnchor, MenuArrow, useIsUsingKeyboard } from '../../index';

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

const open = ref(defaultOpen);
const subOpen = ref(false);
const last = ref('none');
const grid = ref<CheckedState>(false);
const zoom = ref('100%');
const isUsingKeyboard = useIsUsingKeyboard();

function toggleFromTrigger() {
  open.value = !open.value;
}

function openFromKeyboard(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault();
    isUsingKeyboard.value = true;
    open.value = true;
  }
}

function choose(name: string, event: Event) {
  last.value = name;
  if (keepOpen)
    event.preventDefault();
}
</script>

<template>
  <MenuRoot v-model:open="open" :default-open="defaultOpen" :modal="modal" :dir="dir">
    <MenuAnchor v-slot="{ props }" as="template">
      <button
        id="menu-anchor"
        v-bind="props"
        :ref="props.ref"
        type="button"
        class="trigger mine"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="toggleFromTrigger"
        @keydown="openFromKeyboard"
      >
        Actions
      </button>
    </MenuAnchor>

    <button type="button" class="outside">
      Outside
    </button>

    <MenuPortal>
      <MenuContent
        v-slot="{ props }"
        as="template"
        aria-labelledby="menu-anchor"
        :loop="loop"
        :disable-outside-scroll="disableOutsideScroll"
        @close-auto-focus="(e) => { e.preventDefault(); }"
      >
        <div v-bind="props" :ref="props.ref" class="content custom-menu">
          <MenuGroup v-slot="{ props: gProps }" as="template">
            <div v-bind="gProps">
              <MenuLabel v-slot="{ props: lProps }" as="template">
                <div v-bind="lProps" :ref="lProps.ref" class="group-label">
                  Edit
                </div>
              </MenuLabel>
              <MenuItem v-slot="{ props: iProps }" as="template" text-value="Cut" @select="e => choose('cut', e)">
                <div v-bind="iProps" :ref="iProps.ref" class="custom-item">
                  Cut
                </div>
              </MenuItem>
              <MenuItem v-slot="{ props: iProps }" as="template" text-value="Copy details" @select="e => choose('copy', e)">
                <div v-bind="iProps" :ref="iProps.ref">
                  Copy
                </div>
              </MenuItem>
              <MenuItem v-slot="{ props: iProps }" as="template" disabled @select="e => choose('paste', e)">
                <div v-bind="iProps" :ref="iProps.ref">
                  Paste
                </div>
              </MenuItem>
            </div>
          </MenuGroup>

          <MenuSeparator v-slot="{ props: sProps }" as="template">
            <div v-bind="sProps" class="custom-sep" />
          </MenuSeparator>

          <MenuCheckboxItem v-slot="{ props: cProps }" v-model:checked="grid" as="template" @select="e => { if (keepOpen) e.preventDefault(); }">
            <div v-bind="cProps" :ref="cProps.ref">
              <MenuItemIndicator v-slot="{ props: indProps }" as="template">
                <em v-bind="indProps" :ref="indProps.ref" class="check-ind">✓</em>
              </MenuItemIndicator>
              Show grid
            </div>
          </MenuCheckboxItem>

          <MenuSeparator />

          <MenuRadioGroup v-slot="{ props: rgProps }" v-model="zoom" as="template">
            <div v-bind="rgProps">
              <MenuLabel class="radio-label">
                Zoom
              </MenuLabel>
              <MenuRadioItem v-slot="{ props: rProps }" as="template" value="100%" @select="e => { if (keepOpen) e.preventDefault(); }">
                <div v-bind="rProps" :ref="rProps.ref">
                  <MenuItemIndicator class="radio-ind">
                    •
                  </MenuItemIndicator>
                  100%
                </div>
              </MenuRadioItem>
              <MenuRadioItem v-slot="{ props: rProps }" as="template" value="200%" @select="e => { if (keepOpen) e.preventDefault(); }">
                <div v-bind="rProps" :ref="rProps.ref">
                  <MenuItemIndicator class="radio-ind">
                    •
                  </MenuItemIndicator>
                  200%
                </div>
              </MenuRadioItem>
            </div>
          </MenuRadioGroup>

          <MenuSeparator />

          <MenuSub v-model:open="subOpen">
            <MenuSubTrigger v-slot="{ props: stProps }" as="template">
              <div v-bind="stProps" :ref="stProps.ref" class="sub-trigger">
                More
              </div>
            </MenuSubTrigger>
            <MenuPortal>
              <MenuSubContent v-slot="{ props: scProps }" as="template">
                <div v-bind="scProps" :ref="scProps.ref" class="sub-content">
                  <MenuItem @select="e => choose('export', e)">
                    Export
                  </MenuItem>
                </div>
              </MenuSubContent>
            </MenuPortal>
          </MenuSub>

          <MenuArrow />
        </div>
      </MenuContent>
    </MenuPortal>
  </MenuRoot>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
