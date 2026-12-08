// Replaces `../index.ts` in the Vapor builds (`VAPOR_OVERRIDES` in `vapor.config.ts`).
export type {
  ExtractPrimitiveElement,
  ExtractPrimitiveEmit,
  ExtractPrimitiveProps,
  ExtractPrimitiveSlots,
  PrimitiveAs,
  PrimitiveAttributes,
  PrimitiveComponent,
  PrimitiveElementProps,
  PrimitiveInstance,
  PrimitiveProps,
} from '../Primitive';
export { default as Primitive } from './Primitive.vue';
export { default as Slot } from './Slot.vue';
