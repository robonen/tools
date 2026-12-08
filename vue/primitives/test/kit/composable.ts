import type { App, Plugin } from 'vue';
import { createRenderer, defineComponent } from 'vue';

// A renderer that renders nothing: components get a real instance (so `useId`,
// `inject`, lifecycle hooks and effects behave as in an app) without a DOM.
interface HostNode { children: HostNode[]; parent: HostNode | null; text: string }
const node = (text = ''): HostNode => ({ children: [], parent: null, text });

const { createApp } = createRenderer<HostNode, HostNode>({
  createElement: () => node(),
  createText: text => node(text),
  createComment: text => node(text),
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
    child.parent?.children.splice(child.parent.children.indexOf(child), 1);
    child.parent = null;
  },
  parentNode: n => n.parent,
  nextSibling: n => (n.parent ? n.parent.children[n.parent.children.indexOf(n) + 1] ?? null : null),
  patchProp: () => {},
});

/**
 * Runs a composable inside a real component instance, in Node and without a
 * DOM, for logic tests (group 1). `stop` unmounts it, running its cleanups.
 */
export function runComposable<T>(composable: () => T, plugins: Plugin[] = []): { result: T; app: App<HostNode>; stop: () => void } {
  let result!: T;
  const app = createApp(defineComponent({
    setup() {
      result = composable();
      return () => null;
    },
  }));

  for (const plugin of plugins)
    app.use(plugin);

  app.mount(node());
  return { result, app, stop: () => app.unmount() };
}
