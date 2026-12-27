export {
  default as ColorAreaRoot,
  type ColorAreaRootEmits,
  type ColorAreaRootProps,
} from './components/ColorAreaRoot.vue';
export {
  default as ColorAreaThumb,
  type ColorAreaThumbProps,
} from './components/ColorAreaThumb.vue';
export {
  type ColorAreaContext,
  injectColorAreaContext,
  provideColorAreaContext,
  useColorAreaContext,
} from './composables/context';
export {
  type ColorAreaAction,
  type ColorAreaDirection,
  useColorArea,
  type UseColorAreaOptions,
  type UseColorAreaReturn,
  useColorAreaThumb,
  type UseColorAreaThumbOptions,
  type UseColorAreaThumbReturn,
} from './composables/useColorArea';
