<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { QrCellDescriptor, QrCellPattern } from '../composables/utils';

/**
 * Renders the dark data modules of a QR code as a single `<path>` (default) or
 * as slotted custom shapes via `#cell`.
 */
export interface QrCodeCellsProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Module shape (`'square' | 'dot' | 'rounded' | 'fluid'`). @default 'square' */
  pattern?: QrCellPattern;
  /** Corner roundness in `[0, 1]` for `'rounded'`/`'fluid'`. @default 0.5 */
  radius?: number;
  /** Gap between modules in `[0, 1)`. @default 0 */
  gap?: number;
  /** Include finder-pattern modules in the cells path. @default false */
  includeMarkers?: boolean;
  /** @default 'path' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { useSlots } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectQrCodeContext } from '../composables/context';
import { useQrCodeCells } from '../composables/useQrCodeParts';

const props = withDefaults(defineProps<QrCodeCellsProps>(), {
  includeMarkers: undefined,
  as: 'path',
});

const slots = useSlots();

const api = useQrCodeCells({
  qrCode: injectQrCodeContext(),
  pattern: () => props.pattern,
  radius: () => props.radius,
  gap: () => props.gap,
  includeMarkers: () => props.includeMarkers,
});

defineExpose({
  $el: api.element,
  element: api.element,
  d: api.d,
  cells: api.cells,
});

const { cells } = api;
const { path, group } = api.parts;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
  cell?: (props: QrCellDescriptor) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="slots.cell ? group : path">
    <slot :props="slots.cell ? group : path" />
  </TemplateMerge>
  <g v-else-if="slots.cell && (as === 'path' || as === 'g')" v-bind="group" :ref="group.ref">
    <slot
      v-for="cell in cells"
      :key="`${cell.x}-${cell.y}`"
      name="cell"
      v-bind="cell"
    />
  </g>
  <component :is="as" v-else-if="slots.cell" v-bind="group" :ref="group.ref">
    <slot
      v-for="cell in cells"
      :key="`${cell.x}-${cell.y}`"
      name="cell"
      v-bind="cell"
    />
  </component>
  <path v-else-if="as === 'path'" v-bind="path" :ref="path.ref" />
  <component :is="as" v-else v-bind="path" :ref="path.ref">
    <slot :props="path" />
  </component>
</template>
