import { it } from 'vitest';
import { Comment, cloneVNode, createVNode, h, render } from 'vue';
import { Primitive, Slot } from '..';

const attrs1 = { class: 'a' };

const attrs5 = { class: 'a', id: 'b', role: 'button', tabindex: '0', title: 'tip' };

const attrs15 = {
  class: 'a',
  id: 'b',
  style: { color: 'red' },
  onClick: () => {},
  role: 'button',
  tabindex: '0',
  title: 'tip',
  'data-a': '1',
  'data-b': '2',
  'data-c': '3',
  'data-d': '4',
  'data-e': '5',
  'data-f': '6',
  'data-g': '7',
  'data-h': '8',
};

const defaultSlot = { default: () => [h('span', 'content')] };
const noop = () => {};

// ---- Baselines (raw Vue calls) ----

it('baseline: raw h()', async ({ bench }) => {
  await bench.compare(
    bench('h() — 1 attr', () => {
      h('div', attrs1, defaultSlot);
    }),
    bench('h() — 5 attrs', () => {
      h('div', attrs5, defaultSlot);
    }),
    bench('h() — 15 attrs', () => {
      h('div', attrs15, defaultSlot);
    }),
  );
});

it('baseline: raw cloneVNode()', async ({ bench }) => {
  const child = h('div', 'content');
  await bench.compare(
    bench('cloneVNode — 1 attr', () => {
      cloneVNode(child, attrs1, true);
    }),
    bench('cloneVNode — 5 attrs', () => {
      cloneVNode(child, attrs5, true);
    }),
    bench('cloneVNode — 15 attrs', () => {
      cloneVNode(child, attrs15, true);
    }),
  );
});

// ---- Primitive overhead vs raw h() ----

it('Primitive vs h()', async ({ bench }) => {
  await bench.compare(
    bench('h("div") — baseline', () => {
      h('div', attrs5, defaultSlot);
    }),
    bench('Primitive({ as: "div" })', () => {
      Primitive({ as: 'div' }, { attrs: attrs5, slots: defaultSlot, emit: noop });
    }),
    bench('Primitive({ as: "template" }) — Slot mode', () => {
      Primitive({ as: 'template' }, { attrs: attrs5, slots: defaultSlot, emit: noop });
    }),
  );
});

// ---- Slot scaling by attribute count ----

it('Slot — scaling by attrs', async ({ bench }) => {
  await bench.compare(
    bench('1 attr', () => {
      Slot({} as never, { attrs: attrs1, slots: defaultSlot, emit: noop });
    }),
    bench('5 attrs', () => {
      Slot({} as never, { attrs: attrs5, slots: defaultSlot, emit: noop });
    }),
    bench('15 attrs (mixed types)', () => {
      Slot({} as never, { attrs: attrs15, slots: defaultSlot, emit: noop });
    }),
  );
});

// ---- Slot edge cases ----

it('Slot — edge cases', async ({ bench }) => {
  await bench.compare(
    bench('child with comments to skip', () => {
      Slot({} as never, {
        attrs: attrs5,
        slots: {
          default: () => [
            createVNode(Comment, null, 'skip'),
            createVNode(Comment, null, 'skip'),
            h('span', 'content'),
          ],
        },
        emit: noop,
      });
    }),
    bench('no default slot', () => {
      Slot({} as never, { attrs: attrs5, slots: {}, emit: noop });
    }),
  );
});

// ---- Slot — realistic attrs (fresh object per iteration) ----

it('Slot — fresh attrs per call', async ({ bench }) => {
  await bench.compare(
    bench('5 attrs (stable ref)', () => {
      Slot({} as never, { attrs: attrs5, slots: defaultSlot, emit: noop });
    }),
    bench('5 attrs (new object)', () => {
      Slot({} as never, {
        attrs: { class: 'a', id: 'b', role: 'button', tabindex: '0', title: 'tip' },
        slots: defaultSlot,
        emit: noop,
      });
    }),
  );
});

// ---- Realistic runtime: mount + update via render() ----

it('Primitive — mount + update via render()', async ({ bench }) => {
  await bench.compare(
    bench('h("div") — mount + update', () => {
      const container = document.createElement('div');
      render(h('div', attrs5, [h('span', 'content')]), container);
      render(h('div', attrs15, [h('span', 'content')]), container);
      render(null, container);
    }),
    bench('Primitive({ as: "div" }) — mount + update', () => {
      const container = document.createElement('div');
      render(h(Primitive, { as: 'div', ...attrs5 }, defaultSlot), container);
      render(h(Primitive, { as: 'div', ...attrs15 }, defaultSlot), container);
      render(null, container);
    }),
    bench('Primitive({ as: "template" }) — mount + update', () => {
      const container = document.createElement('div');
      render(h(Primitive, { as: 'template', ...attrs5 }, defaultSlot), container);
      render(h(Primitive, { as: 'template', ...attrs15 }, defaultSlot), container);
      render(null, container);
    }),
  );
});
