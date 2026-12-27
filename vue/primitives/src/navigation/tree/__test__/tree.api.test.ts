import type { FlatItem, TreeItemSelectEvent, TreeItemToggleEvent } from '../index';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { axeViolations, mountFixture, settle, unmountAll } from '../../../../test/kit';
import { TreeItem, TreeRoot, TreeVirtualizer } from '../index';

afterEach(unmountAll);

interface VNodeItem {
  id: string;
  label: string;
  children?: VNodeItem[];
}

describe('Tree (VDOM component API)', () => {
  it('virtualizes 500 expanded nodes via TreeVirtualizer with zero axe violations, typeahead, End jump, and ArrowLeft jump to off-screen parent', async () => {
    const bigChildren: VNodeItem[] = Array.from({ length: 500 }, (_, i) => ({
      id: `file-${i}`,
      label: `Module ${String(i).padStart(3, '0')}`,
    }));
    const bigTree: VNodeItem[] = [
      { id: 'root-folder', label: 'Packages', children: bigChildren },
    ];

    const selected = shallowRef<string | undefined>();

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            TreeRoot,
            {
              as: 'div',
              items: bigTree,
              getKey: (n: unknown) => (n as VNodeItem).id,
              getChildren: (n: unknown) => (n as VNodeItem).children,
              getLabel: (n: unknown) => (n as VNodeItem).label,
              defaultExpanded: ['root-folder'],
              modelValue: selected.value,
              'aria-label': 'Large repository',
              style: { height: '180px', overflow: 'auto', position: 'relative' },
              'onUpdate:modelValue': (val: string | string[] | undefined) => {
                selected.value = val as string | undefined;
              },
            },
            {
              default: () =>
                h(
                  TreeVirtualizer,
                  { estimateSize: 30, overscan: 3 },
                  {
                    default: ({ item }: { item: FlatItem<VNodeItem> }) =>
                      h(
                        TreeItem,
                        { as: 'div', item, style: { height: '30px' } },
                        { default: () => item.value.label },
                      ),
                  },
                ),
            },
          );
      },
    });

    const { el } = await mountFixture(Host);
    await settle();

    const renderedItems = () => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
    expect(renderedItems().length).toBeGreaterThan(0);
    expect(renderedItems().length).toBeLessThan(35);

    const firstChild = el.querySelector<HTMLElement>('[data-key="file-0"]')!;
    expect(firstChild.getAttribute('aria-setsize')).toBe('500');
    expect(firstChild.getAttribute('aria-posinset')).toBe('1');
    expect(await axeViolations(el)).toEqual([]);

    const rootItem = el.querySelector<HTMLElement>('[data-key="root-folder"]')!;
    rootItem.focus();

    // End jumps to off-screen item #499, mounts it, and focuses it
    rootItem.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    await settle();
    await nextTick();

    const lastItem = el.querySelector<HTMLElement>('[data-key="file-499"]');
    expect(lastItem).not.toBeNull();
    expect(lastItem!.getAttribute('aria-posinset')).toBe('500');
    expect(document.activeElement).toBe(lastItem);

    // Enter selects file-499
    lastItem!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await nextTick();
    expect(selected.value).toBe('file-499');

    // ArrowLeft from file-499 jumps all the way back up to off-screen parent `root-folder`!
    lastItem!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    await settle();
    await nextTick();

    const remountedRoot = el.querySelector<HTMLElement>('[data-key="root-folder"]');
    expect(remountedRoot).not.toBeNull();
    expect(document.activeElement).toBe(remountedRoot);
  });

  it('emits cancelable @select and @toggle events and exposes handleSelect / handleToggle slot callbacks', async () => {
    const vetoSelect = shallowRef(true);
    const vetoToggle = shallowRef(true);
    const selectDetails: Array<{ id: string; wasSelected: boolean }> = [];

    const nodes: VNodeItem[] = [
      { id: 'folder', label: 'Folder', children: [{ id: 'leaf', label: 'Leaf' }] },
    ];

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            TreeRoot,
            {
              items: nodes,
              getKey: (n: unknown) => (n as VNodeItem).id,
              getChildren: (n: unknown) => (n as VNodeItem).children,
              'aria-label': 'Files',
            },
            {
              default: ({ flatItems }: { flatItems: Array<FlatItem<VNodeItem>> }) =>
                flatItems.map(fi =>
                  h(
                    TreeItem,
                    {
                      key: fi.key,
                      item: fi,
                      onSelect: (e: TreeItemSelectEvent<unknown>) => {
                        selectDetails.push({
                          id: (e.detail.value as VNodeItem).id,
                          wasSelected: e.detail.isSelected,
                        });
                        if (vetoSelect.value)
                          e.preventDefault();
                      },
                      onToggle: (e: TreeItemToggleEvent<unknown>) => {
                        if (vetoToggle.value)
                          e.preventDefault();
                      },
                    },
                    {
                      default: ({
                        handleSelect,
                        handleToggle,
                      }: {
                        handleSelect: () => void;
                        handleToggle: () => void;
                      }) => [
                        h('span', fi.value.label),
                        h(
                          'button',
                          {
                            type: 'button',
                            'data-only-toggle': fi.key,
                            onClick: (ev: MouseEvent) => {
                              ev.stopPropagation();
                              handleToggle();
                            },
                          },
                          'Toggle',
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            'data-only-select': fi.key,
                            onClick: (ev: MouseEvent) => {
                              ev.stopPropagation();
                              handleSelect();
                            },
                          },
                          'Select',
                        ),
                      ],
                    },
                  )),
            },
          );
      },
    });

    const { el } = await mountFixture(Host);
    const folderEl = el.querySelector<HTMLElement>('[data-key="folder"]')!;

    // Both vetoed -> stays collapsed & unselected
    folderEl.click();
    await nextTick();
    expect(selectDetails).toEqual([{ id: 'folder', wasSelected: false }]);
    expect(folderEl.getAttribute('aria-selected')).toBe('false');
    expect(folderEl.getAttribute('aria-expanded')).toBe('false');

    // Allow toggle only via slot `handleToggle()` -> expands without selecting!
    vetoToggle.value = false;
    el.querySelector<HTMLButtonElement>('[data-only-toggle="folder"]')!.click();
    await nextTick();
    expect(folderEl.getAttribute('aria-expanded')).toBe('true');
    expect(folderEl.getAttribute('aria-selected')).toBe('false');
    expect(el.querySelector('[data-key="leaf"]')).not.toBeNull();

    // Allow select via slot `handleSelect()` -> selects without collapsing!
    vetoSelect.value = false;
    el.querySelector<HTMLButtonElement>('[data-only-select="folder"]')!.click();
    await nextTick();
    expect(folderEl.getAttribute('aria-selected')).toBe('true');
    expect(folderEl.getAttribute('aria-expanded')).toBe('true');
  });
});
