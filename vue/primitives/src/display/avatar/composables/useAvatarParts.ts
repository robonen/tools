import type { ImgHTMLAttributes, MaybeRefOrGetter } from 'vue';
import type { AvatarImageLoadingStatus } from './context';
import type { UseAvatarReturn } from './useAvatar';
import { computed, getCurrentScope, onMounted, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export type AvatarMembership = Pick<
  UseAvatarReturn,
  'imageLoadingStatus' | 'onImageLoadingStatusChange'
>;

export interface UseAvatarImageOptions {
  /** Parent avatar state (`useAvatar`). */
  avatar: AvatarMembership;
  /** Image source URL — preloaded out of band and checked synchronously for cached images. */
  src?: MaybeRefOrGetter<string | undefined>;
  /** Accessible alternative text describing the image. */
  alt?: MaybeRefOrGetter<string | undefined>;
  /** Referrer policy mirrored onto both the preload `Image` and the rendered element. */
  referrerPolicy?: MaybeRefOrGetter<ImgHTMLAttributes['referrerpolicy'] | undefined>;
  /** CORS mode mirrored onto both the preload `Image` and the rendered element. */
  crossOrigin?: MaybeRefOrGetter<ImgHTMLAttributes['crossorigin'] | undefined>;
  /** Hint for the rendered tag before the DOM ref attaches. @default 'img' */
  asTag?: MaybeRefOrGetter<string | undefined>;
  /** Invoked whenever the loading status transitions (`idle` / `loading` / `loaded` / `error`). */
  onLoadingStatusChange?: (status: AvatarImageLoadingStatus) => void;
}

function isDecoded(image: HTMLImageElement): boolean {
  return image.complete && image.naturalWidth > 0;
}

/**
 * Out-of-band avatar image loader: mirrors `referrerPolicy` and `crossOrigin`
 * onto `new Image()` so the displayed element reuses the cache entry, detects
 * cached images synchronously with zero fallback flash, rejects degenerate
 * `0×0` responses, cancels stale in-flight loads on `src` swaps, and keeps the
 * element mounted (`display: none` while not `'loaded'`) so the browser image
 * pipeline never tears down on status transitions.
 */
export function useAvatarImage(options: UseAvatarImageOptions) {
  const { avatar } = options;
  const element = useElement<HTMLElement>();
  const statusRef = shallowRef<AvatarImageLoadingStatus>('idle');
  const liveTag = shallowRef<string | null>(null);

  const setRef = (node: Element | null) => {
    element.setRef(node);
    liveTag.value = node ? node.tagName.toUpperCase() : null;
  };

  const isImgTag = computed(() => {
    if (liveTag.value !== null)
      return liveTag.value === 'IMG';
    const hint = toValue(options.asTag);
    return hint === undefined || hint.toLowerCase() === 'img';
  });

  function applyStatus(next: AvatarImageLoadingStatus): void {
    statusRef.value = next;
    avatar.onImageLoadingStatusChange(next);
    options.onLoadingStatusChange?.(next);
  }

  let currentImage: HTMLImageElement | null = null;

  function detachCurrent(): void {
    if (currentImage) {
      currentImage.onload = null;
      currentImage.onerror = null;
      currentImage = null;
    }
  }

  function load(
    nextSrc: string | undefined,
    policy: ImgHTMLAttributes['referrerpolicy'] | undefined,
    cors: ImgHTMLAttributes['crossorigin'] | undefined,
  ): void {
    detachCurrent();
    if (!nextSrc) {
      applyStatus('error');
      return;
    }
    if (globalThis.window === undefined || globalThis.Image === undefined) {
      applyStatus('loading');
      return;
    }
    const img = new globalThis.Image();
    currentImage = img;
    if (policy !== undefined)
      img.referrerPolicy = policy;
    if (typeof cors === 'string')
      img.crossOrigin = cors;
    img.onload = () => {
      if (currentImage === img)
        applyStatus(isDecoded(img) ? 'loaded' : 'error');
    };
    img.onerror = () => {
      if (currentImage === img)
        applyStatus('error');
    };
    img.src = nextSrc;
    if (isDecoded(img)) {
      applyStatus('loaded');
      return;
    }
    applyStatus('loading');
  }

  const mounted = shallowRef(!getCurrentScope());
  if (!mounted.value) {
    onMounted(() => {
      mounted.value = true;
    });
  }

  watch(
    [
      mounted,
      () => toValue(options.src),
      () => toValue(options.referrerPolicy),
      () => toValue(options.crossOrigin),
    ],
    ([isMounted, nextSrc, policy, cors]) => {
      if (!isMounted) {
        // Keep server HTML and the client's first hydration pass identical even when `nextSrc` is cached.
        const initial: AvatarImageLoadingStatus = nextSrc ? 'loading' : 'error';
        statusRef.value = initial;
        avatar.onImageLoadingStatusChange(initial);
        return;
      }
      load(nextSrc, policy, cors);
    },
    { immediate: true, flush: 'sync' },
  );

  onScopeDispose(detachCurrent);

  const status = computed<AvatarImageLoadingStatus>(() => statusRef.value);
  const visible = computed<boolean>(() => statusRef.value === 'loaded');

  const image = definePart(() => {
    const isVisible = visible.value;
    const isImg = isImgTag.value;
    const resolvedSrc = toValue(options.src);
    const resolvedAlt = toValue(options.alt);
    const resolvedPolicy = toValue(options.referrerPolicy);
    const resolvedCors = toValue(options.crossOrigin);

    return {
      role: 'img' as const,
      ...(isImg
        ? {
            src: resolvedSrc || undefined,
            alt: resolvedAlt,
            referrerpolicy: resolvedPolicy,
            crossorigin: resolvedCors,
          }
        : {}),
      style: isVisible ? undefined : { display: 'none' },
      'data-status': statusRef.value,
      'data-primitives-avatar-image': '',
    };
  }, setRef);

  return {
    status,
    visible,
    element: element.el,
    parts: {
      image,
    },
  };
}

export type UseAvatarImageReturn = ReturnType<typeof useAvatarImage>;

export interface UseAvatarFallbackOptions {
  /** Parent avatar state (`useAvatar`). */
  avatar: Pick<UseAvatarReturn, 'imageLoadingStatus'>;
  /** Delay in milliseconds before showing the fallback to avoid flicker on fast networks. @default 0 */
  delayMs?: MaybeRefOrGetter<number | undefined>;
}

/**
 * Fallback placeholder for `useAvatar`: stays hidden while the image is
 * `'loaded'`, self-resets and re-arms whenever `status` leaves `'loaded'`, and
 * optionally waits `delayMs` before rendering on the client.
 */
export function useAvatarFallback(options: UseAvatarFallbackOptions) {
  const { avatar } = options;
  const element = useElement<HTMLElement>();

  const delayMs = computed<number>(() => {
    const raw = toValue(options.delayMs);
    return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 0;
  });

  const canShow = shallowRef<boolean>(delayMs.value === 0);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function clearTimer(): void {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  watch(
    [() => avatar.imageLoadingStatus.value, delayMs],
    ([currentStatus, ms]) => {
      clearTimer();
      if (currentStatus === 'loaded') {
        canShow.value = false;
        return;
      }
      if (ms === 0) {
        canShow.value = true;
        return;
      }
      canShow.value = false;
      if (globalThis.window === undefined)
        return;
      timer = setTimeout(() => {
        timer = undefined;
        if (avatar.imageLoadingStatus.value !== 'loaded')
          canShow.value = true;
      }, ms);
    },
    { immediate: true },
  );

  onScopeDispose(clearTimer);

  const visible = computed<boolean>(() =>
    canShow.value && avatar.imageLoadingStatus.value !== 'loaded');

  const fallback = definePart(() => ({
    'data-status': avatar.imageLoadingStatus.value,
    'data-primitives-avatar-fallback': '',
  }), element.setRef);

  return {
    visible,
    element: element.el,
    parts: {
      fallback,
    },
  };
}

export type UseAvatarFallbackReturn = ReturnType<typeof useAvatarFallback>;
