import type { App, Plugin } from 'vue';
import { createRenderer, defineComponent } from 'vue';

export interface HeadlessHostNode {
  children: HeadlessHostNode[];
  parent: HeadlessHostNode | null;
  text: string;
}

const createNode = (text = ''): HeadlessHostNode => ({ children: [], parent: null, text });

const { createApp } = createRenderer<HeadlessHostNode, HeadlessHostNode>({
  createElement: () => createNode(),
  createText: text => createNode(text),
  createComment: text => createNode(text),
  setText: (n, text) => {
    n.text = text;
  },
  setElementText: (n, text) => {
    n.text = text;
    n.children = [];
  },
  insert: (child, parent, anchor) => {
    child.parent = parent;
    const index = anchor ? parent.children.indexOf(anchor) : -1;
    parent.children.splice(index === -1 ? parent.children.length : index, 0, child);
  },
  remove: (child) => {
    const idx = child.parent?.children.indexOf(child) ?? -1;
    if (idx !== -1)
      child.parent!.children.splice(idx, 1);
    child.parent = null;
  },
  parentNode: n => n.parent,
  nextSibling: n => (n.parent ? n.parent.children[n.parent.children.indexOf(n) + 1] ?? null : null),
  patchProp: () => {},
});

/**
 * Runs a Vue composable inside a real component instance in Node without a DOM,
 * so `useId`, `inject`, `provide`, lifecycle hooks, and effect scopes behave
 * identically to a mounted component. Call `stop()` to unmount and run cleanups.
 */
export function runComposable<T>(
  composable: () => T,
  plugins: Plugin[] = [],
): { result: T; app: App<HeadlessHostNode>; stop: () => void } {
  let result!: T;
  const app = createApp(defineComponent({
    setup() {
      result = composable();
      return () => null;
    },
  }));

  for (const plugin of plugins)
    app.use(plugin);

  app.mount(createNode());
  return { result, app, stop: () => app.unmount() };
}
