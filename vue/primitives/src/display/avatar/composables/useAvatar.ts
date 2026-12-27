import type { AvatarImageLoadingStatus } from './context';
import { computed, shallowRef } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseAvatarOptions {
  /** Initial loading status before an `AvatarImage` attaches. @default 'idle' */
  initialStatus?: AvatarImageLoadingStatus;
}

/**
 * Coordinates image loading status (`'idle' | 'loading' | 'loaded' | 'error'`)
 * between `useAvatarImage` and `useAvatarFallback`, exposing `data-status` on
 * `parts.root` for styling.
 */
export function useAvatar(options: UseAvatarOptions = {}) {
  const element = useElement<HTMLElement>();
  const statusRef = shallowRef<AvatarImageLoadingStatus>(options.initialStatus ?? 'idle');

  const status = computed<AvatarImageLoadingStatus>(() => statusRef.value);

  function setStatus(next: AvatarImageLoadingStatus): void {
    statusRef.value = next;
  }

  const root = definePart(() => ({
    'data-status': statusRef.value,
    'data-primitives-avatar-root': '',
  }), element.setRef);

  return {
    status,
    imageLoadingStatus: status,
    setStatus,
    onImageLoadingStatusChange: setStatus,
    element: element.el,
    parts: {
      root,
    },
  };
}

export type UseAvatarReturn = ReturnType<typeof useAvatar>;
