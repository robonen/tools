<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { SelectPosition } from '../../composables/useSelectContent';
import type { SelectItemSelectEvent } from '../../composables/useSelectItem';
import { ref } from 'vue';
import { usePopperArrow } from '../../../../overlays/popper/composables/usePopperArrow';
import { useSelect } from '../../composables/useSelect';
import { useSelectContent, useSelectViewport } from '../../composables/useSelectContent';
import {
  useSelectGroup,
  useSelectItem,
  useSelectItemIndicator,
  useSelectItemText,
  useSelectLabel,
  useSelectSeparator,
} from '../../composables/useSelectItem';
import { useSelectIcon, useSelectTrigger, useSelectValue } from '../../composables/useSelectTrigger';

const props = withDefaults(defineProps<{
  defaultValue?: string | string[];
  defaultOpen?: boolean;
  multiple?: boolean;
  loop?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  dir?: Direction;
  position?: SelectPosition;
  vetoSelect?: boolean;
}>(), {
  defaultOpen: false,
  multiple: false,
  loop: false,
  disabled: false,
  required: false,
  dir: 'ltr',
  position: 'item-aligned',
  vetoSelect: false,
});

const catalog = [
  {
    label: 'Berries',
    items: [
      { value: 'cherry', label: 'Cherry' },
      { value: 'cloudberry', label: 'Cloudberry' },
    ],
  },
  {
    label: 'Orchard',
    items: [
      { value: 'apple', label: 'Apple' },
      { value: 'apricot', label: 'Apricot', disabled: true },
      { value: 'banana', label: 'Banana' },
    ],
  },
];

const chosen = ref<string | string[] | undefined>(props.defaultValue);

function onItemSelect(event: SelectItemSelectEvent<string>) {
  if (props.vetoSelect)
    event.preventDefault();
}

const sel = useSelect<string>({
  modelValue: () => chosen.value,
  defaultValue: props.defaultValue,
  defaultOpen: () => props.defaultOpen,
  multiple: () => props.multiple,
  items: catalog,
  dir: () => props.dir,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  onChange: (val) => {
    chosen.value = val;
  },
});

const trig = useSelectTrigger({ select: sel });
const val = useSelectValue({ select: sel, placeholder: 'Pick a fruit…' });
const icon = useSelectIcon();

const content = useSelectContent({
  select: sel,
  position: () => props.position,
  loop: () => props.loop,
});
const vp = useSelectViewport({ content });
const arrow = usePopperArrow({ content: content.popper });

const berriesGrp = useSelectGroup();
const berriesLbl = useSelectLabel({ group: berriesGrp });

const cherryItem = useSelectItem({ select: sel, content, value: 'cherry', onSelect: onItemSelect });
const cherryTxt = useSelectItemText({ item: cherryItem });
const cherryInd = useSelectItemIndicator({ item: cherryItem });

const cloudItem = useSelectItem({ select: sel, content, value: 'cloudberry', onSelect: onItemSelect });
const cloudTxt = useSelectItemText({ item: cloudItem });
const cloudInd = useSelectItemIndicator({ item: cloudItem });

const sep = useSelectSeparator();

const orchardGrp = useSelectGroup();
const orchardLbl = useSelectLabel({ group: orchardGrp });

const appleItem = useSelectItem({ select: sel, content, value: 'apple', onSelect: onItemSelect });
const appleTxt = useSelectItemText({ item: appleItem });
const appleInd = useSelectItemIndicator({ item: appleItem });

const apricotItem = useSelectItem({ select: sel, content, value: 'apricot', disabled: true, onSelect: onItemSelect });
const apricotTxt = useSelectItemText({ item: apricotItem });
const apricotInd = useSelectItemIndicator({ item: apricotItem });

const bananaItem = useSelectItem({ select: sel, content, value: 'banana', onSelect: onItemSelect });
const bananaTxt = useSelectItemText({ item: bananaItem });
const bananaInd = useSelectItemIndicator({ item: bananaItem });

const { hasFormControl, formOptions, rendered: portalRendered, value: committed } = sel;
const { nativeSelect } = sel.parts;
const { trigger: trigPart } = trig.parts;
const { value: valPart } = val.parts;
const { displayText } = val;
const { icon: iconPart } = icon.parts;
const { rendered: contentRendered, isPopper } = content;
const { wrapper: wrapPart, content: contentPart } = content.parts;
const { viewport: vpPart } = vp.parts;
const { wrapper: arrowWrap, svg: arrowSvg } = arrow.parts;
const { path: arrowPath } = arrow;

const { group: berriesGroupPart } = berriesGrp.parts;
const { label: berriesLabelPart } = berriesLbl.parts;
const { item: cherryPart } = cherryItem.parts;
const { text: cherryTextPart } = cherryTxt.parts;
const { indicator: cherryIndPart } = cherryInd.parts;
const { rendered: cherryIndRendered } = cherryInd;

const { item: cloudPart } = cloudItem.parts;
const { text: cloudTextPart } = cloudTxt.parts;
const { indicator: cloudIndPart } = cloudInd.parts;
const { rendered: cloudIndRendered } = cloudInd;

const { separator: sepPart } = sep.parts;
const { group: orchardGroupPart } = orchardGrp.parts;
const { label: orchardLabelPart } = orchardLbl.parts;

const { item: applePart } = appleItem.parts;
const { text: appleTextPart } = appleTxt.parts;
const { indicator: appleIndPart } = appleInd.parts;
const { rendered: appleIndRendered } = appleInd;

const { item: apricotPart } = apricotItem.parts;
const { text: apricotTextPart } = apricotTxt.parts;
const { indicator: apricotIndPart } = apricotInd.parts;
const { rendered: apricotIndRendered } = apricotInd;

const { item: bananaPart } = bananaItem.parts;
const { text: bananaTextPart } = bananaTxt.parts;
const { indicator: bananaIndPart } = bananaInd.parts;
const { rendered: bananaIndRendered } = bananaInd;
</script>

<template>
  <form aria-label="Order" class="sel-form">
    <button v-bind="trigPart" :ref="trigPart.ref" aria-label="Fruit" class="sel-trigger">
      <span v-bind="valPart" :ref="valPart.ref" class="sel-value">{{ displayText }}</span>
      <span v-bind="iconPart" class="sel-icon">▼</span>
    </button>

    <select v-if="hasFormControl" v-bind="nativeSelect" :ref="nativeSelect.ref">
      <option v-if="!props.multiple" value="" :selected="formOptions.every(o => !o.selected)" />
      <option
        v-for="opt in formOptions"
        :key="opt.serialized"
        :value="opt.serialized"
        :selected="opt.selected"
        :disabled="opt.disabled || undefined"
      >
        {{ opt.label }}
      </option>
    </select>

    <Teleport v-if="portalRendered" to="body">
      <div v-if="contentRendered" v-bind="wrapPart" :ref="wrapPart.ref">
        <div v-bind="contentPart" :ref="contentPart.ref" class="sel-content">
          <div v-bind="vpPart" :ref="vpPart.ref" class="sel-viewport">
            <div v-bind="berriesGroupPart" class="sel-group-berries">
              <div v-bind="berriesLabelPart" class="sel-label-berries">
                Berries
              </div>
              <div v-bind="cherryPart" :ref="cherryPart.ref" class="item-cherry">
                <span v-bind="cherryTextPart" :ref="cherryTextPart.ref" class="txt-cherry">Cherry</span>
                <span v-if="cherryIndRendered" v-bind="cherryIndPart" class="sel-ind">✓</span>
              </div>
              <div v-bind="cloudPart" :ref="cloudPart.ref" class="item-cloudberry">
                <span v-bind="cloudTextPart" :ref="cloudTextPart.ref" class="txt-cloudberry">Cloudberry</span>
                <span v-if="cloudIndRendered" v-bind="cloudIndPart" class="sel-ind">✓</span>
              </div>
            </div>

            <div v-bind="sepPart" class="sel-sep" />

            <div v-bind="orchardGroupPart" class="sel-group-orchard">
              <div v-bind="orchardLabelPart" class="sel-label-orchard">
                Orchard
              </div>
              <div v-bind="applePart" :ref="applePart.ref" class="item-apple">
                <span v-bind="appleTextPart" :ref="appleTextPart.ref" class="txt-apple">Apple</span>
                <span v-if="appleIndRendered" v-bind="appleIndPart" class="sel-ind">✓</span>
              </div>
              <div v-bind="apricotPart" :ref="apricotPart.ref" class="item-apricot">
                <span v-bind="apricotTextPart" :ref="apricotTextPart.ref" class="txt-apricot">Apricot</span>
                <span v-if="apricotIndRendered" v-bind="apricotIndPart" class="sel-ind">✓</span>
              </div>
              <div v-bind="bananaPart" :ref="bananaPart.ref" class="item-banana">
                <span v-bind="bananaTextPart" :ref="bananaTextPart.ref" class="txt-banana">Banana</span>
                <span v-if="bananaIndRendered" v-bind="bananaIndPart" class="sel-ind">✓</span>
              </div>
            </div>
          </div>

          <span v-if="isPopper" v-bind="arrowWrap" :ref="arrowWrap.ref">
            <svg v-bind="arrowSvg" :ref="arrowSvg.ref" class="sel-arrow">
              <path :d="arrowPath" />
            </svg>
          </span>
        </div>
      </div>
    </Teleport>
  </form>

  <button type="button" class="outside" :style="{ marginLeft: '360px' }">
    Outside
  </button>

  <output data-value>{{ Array.isArray(committed) ? (committed.join(',') || 'empty') : (committed ?? 'none') }}</output>
</template>
