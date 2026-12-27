import type { UseAvatarReturn } from './useAvatar';
import { useContextFactory } from '@robonen/vue';

export type AvatarImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type AvatarContext = UseAvatarReturn;

const AvatarCtx = useContextFactory<UseAvatarReturn>('avatar');

export const provideAvatarContext = AvatarCtx.provide;
export const injectAvatarContext = AvatarCtx.inject;
export const useAvatarContext = AvatarCtx.inject;
