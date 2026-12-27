import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mountFixture, unmountAll } from '../../../../test/kit/mount';
import { dismissableLayerStack } from '../../../core/behaviors/dismissableStack';
import {
  ToastAnnounce,
  ToastClose,
  ToastPortal,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
  VIEWPORT_PAUSE,
  VIEWPORT_RESUME,
  useToastProviderContext,
} from '../index';

describe('toast API contracts & edge cases', () => {
  afterEach(() => {
    vi.useRealTimers();
    unmountAll();
  });

  it('teleports ToastRoot with toViewport=true into ToastViewport and preserves fallthrough class', async () => {
    const Harness = defineComponent({
      setup() {
        return () =>
          h(ToastProvider, { duration: Infinity }, {
            default: () => [
              h('div', { class: 'author-site' }, [
                h(ToastRoot, { toViewport: true, class: 'teleported-toast' }, {
                  default: () => h(ToastTitle, {}, { default: () => 'Teleported' }),
                }),
              ]),
              h(ToastViewport, { class: 'vp-target' }),
            ],
          });
      },
    });

    const { el } = await mountFixture(Harness);
    await nextTick();
    await nextTick();

    const viewport = el.querySelector<HTMLElement>('.vp-target')!;
    const toast = viewport.querySelector<HTMLElement>('[data-primitives-toast-root]')!;
    expect(toast).not.toBeNull();
    expect(toast.classList.contains('teleported-toast')).toBe(true);
    expect(el.querySelector('.author-site [data-primitives-toast-root]')).toBeNull();
  });

  it('teleports ToastViewport via ToastPortal into a custom container and registers as a dismissable branch', async () => {
    const portalHost = document.createElement('div');
    portalHost.id = 'toast-portal-host';
    document.body.append(portalHost);

    try {
      const Harness = defineComponent({
        setup() {
          return () =>
            h(ToastProvider, { duration: Infinity }, {
              default: () =>
                h(ToastPortal, { to: '#toast-portal-host' }, {
                  default: () => h(ToastViewport),
                }),
            });
        },
      });

      await mountFixture(Harness);
      await nextTick();

      const viewport = portalHost.querySelector<HTMLElement>('[data-primitives-toast-viewport]')!;
      expect(viewport).not.toBeNull();
      expect(dismissableLayerStack.isInBranch(viewport)).toBe(true);
    }
    finally {
      unmountAll();
      portalHost.remove();
    }
  });

  it('ignores empty hotkey=[] without focusing viewport on arbitrary keystrokes, and flags isFocusedToastEscapeKeyDownRef on Escape', async () => {
    let providerCtx: ReturnType<typeof useToastProviderContext> | null = null;
    const Probe = defineComponent({
      setup() {
        providerCtx = useToastProviderContext();
        return () => null;
      },
    });

    const Harness = defineComponent({
      setup() {
        return () =>
          h(ToastProvider, { duration: Infinity }, {
            default: () => [
              h(Probe),
              h(ToastViewport, { hotkey: [] }),
              h(ToastRoot, {}, {
                default: () => h(ToastClose, { 'aria-label': 'Close' }, { default: () => '×' }),
              }),
            ],
          });
      },
    });

    const { el } = await mountFixture(Harness);
    const viewport = el.querySelector<HTMLElement>('[data-primitives-toast-viewport]')!;
    const focusSpy = vi.spyOn(viewport, 'focus');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F8', bubbles: true }));
    expect(focusSpy).not.toHaveBeenCalled();

    const toast = el.querySelector<HTMLElement>('[data-primitives-toast-root]')!;
    toast.focus();
    toast.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await nextTick();

    expect(providerCtx!.isFocusedToastEscapeKeyDownRef.value).toBe(true);
  });

  it('cancels swipe below swipeThreshold, emits swipeCancel, and clears swipe CSS variables', async () => {
    const canceled = vi.fn();
    const open = ref(true);

    const Harness = defineComponent({
      setup() {
        return () =>
          h(ToastProvider, { duration: Infinity, swipeDirection: 'right', swipeThreshold: 60 }, {
            default: () =>
              h(ToastViewport, {}, {
                default: () =>
                  h(ToastRoot, {
                    open: open.value,
                    'onUpdate:open': (v: boolean) => { open.value = v; },
                    onSwipeCancel: canceled,
                  }, { default: () => 'Swipe me' }),
              }),
          });
      },
    });

    const { el } = await mountFixture(Harness);
    const toast = el.querySelector<HTMLElement>('[data-primitives-toast-root]')!;

    toast.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: 0, clientY: 0, pointerId: 1 }));
    toast.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 25, clientY: 0, pointerId: 1 }));
    toast.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 40, clientY: 0, pointerId: 1 }));
    expect(toast.style.getPropertyValue('--primitives-toast-swipe-move-x')).toBe('40px');

    toast.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 40, clientY: 0, pointerId: 1 }));
    await nextTick();

    expect(canceled).toHaveBeenCalledOnce();
    expect(toast.getAttribute('data-swipe')).toBe('cancel');
    expect(toast.style.getPropertyValue('--primitives-toast-swipe-move-x')).toBe('');
    expect(open.value).toBe(true);
  });

  it('preserves elapsed time across DOM VIEWPORT_PAUSE / VIEWPORT_RESUME events and exposes slot countdown props', async () => {
    const open = ref(false);
    let lastSlotProps: { open: boolean; remaining: number; duration: number } | null = null;

    const Harness = defineComponent({
      setup() {
        return () =>
          h(ToastProvider, {}, {
            default: () => [
              h(ToastViewport),
              h(ToastRoot, {
                open: open.value,
                'onUpdate:open': (v: boolean) => { open.value = v; },
                duration: 1000,
              }, {
                default: (slotProps: { open: boolean; remaining: number; duration: number }) => {
                  lastSlotProps = slotProps;
                  return 'Timed';
                },
              }),
            ],
          });
      },
    });

    const { el } = await mountFixture(Harness);
    vi.useFakeTimers();

    open.value = true;
    await nextTick();
    await nextTick();

    expect(lastSlotProps).toMatchObject({ open: true, duration: 1000 });

    const viewport = el.querySelector<HTMLElement>('[data-primitives-toast-viewport]')!;
    vi.advanceTimersByTime(750);
    viewport.dispatchEvent(new CustomEvent(VIEWPORT_PAUSE, { bubbles: true }));
    await nextTick();

    vi.advanceTimersByTime(4000);
    await nextTick();
    expect(el.querySelector('[data-primitives-toast-root]')).not.toBeNull();

    viewport.dispatchEvent(new CustomEvent(VIEWPORT_RESUME, { bubbles: true }));
    vi.advanceTimersByTime(300);
    await nextTick();
    await nextTick();
    expect(el.querySelector('[data-primitives-toast-root]')).toBeNull();
  });

  it('renders standalone ToastAnnounce after two animation frames with provider label', async () => {
    const Harness = defineComponent({
      setup() {
        return () =>
          h(ToastProvider, { label: 'System alerts' }, {
            default: () =>
              h(ToastAnnounce, { ariaLive: 'assertive' }, {
                default: () => 'Disk full',
              }),
          });
      },
    });

    const { el } = await mountFixture(Harness);
    expect(el.querySelector('[data-primitives-toast-announce]')).toBeNull();

    await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    await nextTick();

    const announce = el.querySelector<HTMLElement>('[data-primitives-toast-announce]')!;
    expect(announce).not.toBeNull();
    expect(announce.getAttribute('aria-live')).toBe('assertive');
    expect(announce.textContent).toContain('System alerts');
    expect(announce.textContent).toContain('Disk full');
  });
});
