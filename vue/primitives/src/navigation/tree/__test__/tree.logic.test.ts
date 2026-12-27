import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  collectDescendantKeys,
  flattenAll,
  flattenVisible,
  keysBetween,
  useTree,
  useTreeItem,
} from '../index';

interface Node {
  id: string;
  label: string;
  disabled?: boolean;
  children?: Node[];
}

const SAMPLE: Node[] = [
  {
    id: 'a',
    label: 'Alpha',
    children: [
      { id: 'a-1', label: 'Alpha 1' },
      {
        id: 'a-2',
        label: 'Alpha 2',
        children: [
          { id: 'a-2-1', label: 'Alpha 2.1' },
          { id: 'a-2-2', label: 'Alpha 2.2' },
        ],
      },
    ],
  },
  { id: 'b', label: 'Beta' },
  {
    id: 'c',
    label: 'Charlie',
    children: [{ id: 'c-1', label: 'Charlie 1' }],
  },
];

describe('flattenVisible, flattenAll, collectDescendantKeys & keysBetween', () => {
  it('flattens visible items iteratively with accurate level, setSize, posInSet, and parentKey', () => {
    const collapsed = flattenVisible(SAMPLE, n => n.id, n => n.children, new Set());
    expect(collapsed.map(i => ({ key: i.key, level: i.level, setSize: i.setSize, posInSet: i.posInSet }))).toEqual([
      { key: 'a', level: 1, setSize: 3, posInSet: 1 },
      { key: 'b', level: 1, setSize: 3, posInSet: 2 },
      { key: 'c', level: 1, setSize: 3, posInSet: 3 },
    ]);

    const expanded = flattenVisible(SAMPLE, n => n.id, n => n.children, new Set(['a']));
    expect(expanded.map(i => i.key)).toEqual(['a', 'a-1', 'a-2', 'b', 'c']);
    expect(expanded[1]).toMatchObject({ key: 'a-1', level: 2, parentKey: 'a', setSize: 2, posInSet: 1 });
    expect(expanded[2]).toMatchObject({ key: 'a-2', level: 2, parentKey: 'a', setSize: 2, posInSet: 2 });

    expect(flattenAll(SAMPLE, n => n.id, n => n.children).map(i => i.key)).toEqual([
      'a',
      'a-1',
      'a-2',
      'a-2-1',
      'a-2-2',
      'b',
      'c',
      'c-1',
    ]);
    expect(collectDescendantKeys(SAMPLE[0]!, n => n.id, n => n.children)).toEqual(
      expect.arrayContaining(['a-1', 'a-2', 'a-2-1', 'a-2-2']),
    );
    expect(keysBetween(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['b', 'c', 'd']);
  });
});

describe('useTree & useTreeItem (L2 logic)', () => {
  it('supports single/multiple selection, propagateSelect, bubbleSelect, indeterminate state, and cancelable onBeforeChange', () => {
    const veto = shallowRef(false);

    const scope = runComposable(() => {
      const tree = useTree<Node>({
        items: SAMPLE,
        getKey: n => n.id,
        getChildren: n => n.children,
        multiple: true,
        propagateSelect: true,
        bubbleSelect: true,
        defaultExpanded: ['a', 'a-2'],
        onBeforeChange: (_val, details) => {
          if (veto.value)
            details.cancel();
        },
      });
      const rootItem = useTreeItem({ tree, item: () => tree.flatItems.value[0]! });
      return { tree, rootItem };
    });

    const { tree, rootItem } = scope.result;
    expect(tree.flatItems.value.map(i => i.key)).toEqual(['a', 'a-1', 'a-2', 'a-2-1', 'a-2-2', 'b', 'c']);
    expect(tree.currentTabStopKey.value).toBe('a');

    // Select one grandchild -> A.2 and A become indeterminate
    const a21 = tree.flatItems.value.find(i => i.key === 'a-2-1')!;
    const a2 = tree.flatItems.value.find(i => i.key === 'a-2')!;
    tree.select(a21.value);
    expect(tree.isIndeterminate(a2)).toBe(true);
    expect(rootItem.isIndeterminate.value).toBe(true);

    // Select sibling grandchild A.2.2 -> A.2 bubbles to selected!
    const a22 = tree.flatItems.value.find(i => i.key === 'a-2-2')!;
    tree.select(a22.value);
    expect(tree.isSelected('a-2')).toBe(true);
    expect(tree.isIndeterminate(a2)).toBeUndefined();
    expect(rootItem.isIndeterminate.value).toBe(true);

    // Select A.1 -> A bubbles to selected!
    const a1 = tree.flatItems.value.find(i => i.key === 'a-1')!;
    tree.select(a1.value);
    expect(tree.isSelected('a')).toBe(true);
    expect(rootItem.isIndeterminate.value).toBeUndefined();

    // Deselect A via propagateSelect -> cascades deselection across A and all descendants
    tree.select(SAMPLE[0]!);
    expect(tree.selectedKeys.value).toEqual([]);

    // Veto selection via onBeforeChange
    veto.value = true;
    expect(tree.select(SAMPLE[1]!)).toBe(false);
    expect(tree.selectedKeys.value).toEqual([]);

    scope.stop();
  });

  it('skips disabled first node when computing initial roving tab stop and supports range selection & disabled gating', () => {
    const disabledRoot = shallowRef(false);
    const itemsWithDisabledFirst: Node[] = [
      { id: 'd0', label: 'Disabled 0', disabled: true },
      { id: 'n1', label: 'Node 1' },
      { id: 'n2', label: 'Node 2', disabled: true },
      { id: 'n3', label: 'Node 3' },
    ];

    const scope = runComposable(() => useTree<Node>({
      items: itemsWithDisabledFirst,
      getKey: n => n.id,
      getDisabled: n => Boolean(n.disabled),
      multiple: true,
      selectionBehavior: 'replace',
      disabled: disabledRoot,
    }));

    const tree = scope.result;
    // Skips d0 because getDisabled(d0) === true!
    expect(tree.currentTabStopKey.value).toBe('n1');

    tree.select(itemsWithDisabledFirst[1]!);
    expect(tree.selectedKeys.value).toEqual(['n1']);

    // Range select to n3 skips disabled n2!
    tree.selectRangeTo('n3');
    expect(tree.selectedKeys.value).toEqual(['n1', 'n3']);

    disabledRoot.value = true;
    expect(tree.currentTabStopKey.value).toBeUndefined();
    expect(tree.select(itemsWithDisabledFirst[3]!)).toBe(false);

    scope.stop();
  });
});
