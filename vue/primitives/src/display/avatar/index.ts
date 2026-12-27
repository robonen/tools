export { default as AvatarFallback } from './components/AvatarFallback.vue';
export type { AvatarFallbackProps } from './components/AvatarFallback.vue';
export { default as AvatarImage } from './components/AvatarImage.vue';
export type { AvatarImageEmits, AvatarImageProps } from './components/AvatarImage.vue';
export { default as AvatarRoot } from './components/AvatarRoot.vue';
export type { AvatarRootProps } from './components/AvatarRoot.vue';
export {
  injectAvatarContext,
  provideAvatarContext,
  useAvatarContext,
  type AvatarContext,
  type AvatarImageLoadingStatus,
} from './composables/context';
export {
  useAvatar,
  type UseAvatarOptions,
  type UseAvatarReturn,
} from './composables/useAvatar';
export {
  useAvatarFallback,
  useAvatarImage,
  type AvatarMembership,
  type UseAvatarFallbackOptions,
  type UseAvatarFallbackReturn,
  type UseAvatarImageOptions,
  type UseAvatarImageReturn,
} from './composables/useAvatarParts';
