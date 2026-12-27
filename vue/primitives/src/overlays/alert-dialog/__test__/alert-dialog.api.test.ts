import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../index';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
  delete document.body.dataset['dismissableBlocking'];
});

async function flush(): Promise<void> {
  for (let i = 0; i < 4; i++)
    await nextTick();
}

function alertTree(options: { label: string; open?: boolean; onOpenAutoFocus?: (event: Event) => void; contentRef?: (el: unknown) => void }) {
  return h(AlertDialogRoot, { defaultOpen: options.open }, {
    default: ({ open, close }: { open: boolean; close: () => void }) => [
      h(AlertDialogTrigger, null, () => options.label),
      h('output', { 'data-label': options.label }, `${open}`),
      h('button', { 'data-close': options.label, onClick: close }, 'close'),
      h(AlertDialogPortal, null, () => h(AlertDialogContent, { ref: options.contentRef, onOpenAutoFocus: options.onOpenAutoFocus }, () => [
        h(AlertDialogTitle, null, () => options.label),
        h(AlertDialogDescription, null, () => 'Sure?'),
        h('input', { 'aria-label': `field ${options.label}` }),
        h(AlertDialogCancel, null, () => `Cancel ${options.label}`),
        h(AlertDialogAction, null, () => `OK ${options.label}`),
      ])),
    ],
  });
}

const byText = (text: string) => [...document.querySelectorAll<HTMLElement>('button')].find(b => b.textContent === text)!;

describe('alert dialog (component API)', () => {
  it('focuses Cancel without scrolling the page', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(defineComponent(() => () => alertTree({ label: 'A', open: true })));
    await flush();
    expect(document.activeElement).toBe(byText('Cancel A'));
    expect(focus.mock.calls.some(([options]) => options?.preventScroll === true)).toBe(true);
    focus.mockRestore();
  });

  it('keeps the focus target of a prevented openAutoFocus', async () => {
    render(defineComponent(() => () => alertTree({
      label: 'A',
      open: true,
      onOpenAutoFocus: (event) => {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('input')!.focus();
      },
    })));
    await flush();
    expect(document.activeElement).toBe(document.querySelector('input'));
  });

  it('each of two alerts open together focuses its own Cancel', async () => {
    const second = ref(false);
    render(defineComponent(() => () => [
      alertTree({ label: 'A', open: true }),
      second.value ? alertTree({ label: 'B', open: true }) : null,
    ]));
    await flush();
    expect(document.activeElement).toBe(byText('Cancel A'));
    second.value = true;
    await flush();
    expect(document.activeElement).toBe(byText('Cancel B'));
  });

  it('gives the open state and close() to the root slot, and the element through the content ref', async () => {
    let content: { element: HTMLElement | null } | undefined;
    render(defineComponent(() => () => alertTree({ label: 'A', open: true, contentRef: (el) => {
      content = el as typeof content;
    } })));
    await flush();
    expect(document.querySelector('[data-label="A"]')!.textContent).toBe('true');
    expect(content!.element).toBe(document.querySelector('[role="alertdialog"]'));
    byText('close').click();
    await flush();
    expect(document.querySelector('[data-label="A"]')!.textContent).toBe('false');
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  });
});
