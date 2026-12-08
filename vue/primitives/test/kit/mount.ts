import type { App, Component, Plugin } from 'vue';
import * as vue from 'vue';

export const renderer: 'vdom' | 'vapor' = __RENDERER__;

export interface Mounted {
  /** The container the fixture renders into. */
  el: HTMLElement;
  app: App;
  unmount: () => void;
}

type AppFactory = (component: Component, props?: Record<string, unknown>) => App;

// `createVaporApp` and `createVaporSSRApp` exist only in the Vue 3.6 runtime of the Vapor config.
const runtime = vue as unknown as { createVaporApp: AppFactory; createVaporSSRApp: AppFactory };

function create(component: Component, props: Record<string, unknown>, hydrate: boolean): App {
  if (renderer === 'vapor')
    return (hydrate ? runtime.createVaporSSRApp : runtime.createVaporApp)(component, props);

  return (hydrate ? vue.createSSRApp : vue.createApp)(component, props);
}

const mounted = new Set<Mounted>();

/** Mounts a fixture with the current renderer, in a fresh container in `document.body`. */
export async function mountFixture(component: Component, props: Record<string, unknown> = {}, plugins: Plugin[] = []): Promise<Mounted> {
  const handle = start(component, props, plugins, undefined);
  await settle();
  return handle;
}

/** Mounts synchronously, without waiting for updates or a frame (for benchmarks). */
export function mountFixtureNow(component: Component, props: Record<string, unknown> = {}): Mounted {
  return start(component, props, [], undefined);
}

/** Hydrates server HTML of a fixture with the current renderer. */
export async function hydrateFixture(component: Component, html: string, props: Record<string, unknown> = {}, plugins: Plugin[] = []): Promise<Mounted> {
  const handle = start(component, props, plugins, html);
  await settle();
  return handle;
}

function start(component: Component, props: Record<string, unknown>, plugins: Plugin[], html: string | undefined): Mounted {
  const el = document.createElement('div');

  if (html !== undefined)
    el.innerHTML = html;

  document.body.append(el);
  const app = create(component, props, html !== undefined);

  for (const plugin of plugins)
    app.use(plugin);

  app.mount(el);

  const handle: Mounted = {
    el,
    app,
    unmount: () => {
      if (!mounted.delete(handle))
        return;

      app.unmount();
      el.remove();
    },
  };

  mounted.add(handle);
  return handle;
}

/** Unmounts everything still mounted (call from `afterEach`). */
export function unmountAll(): void {
  // A copy: unmounting deletes from the set.
  const snapshot = [...mounted];

  for (const handle of snapshot)
    handle.unmount();
}

/** Lets reactive updates, post-flush effects and a frame run. */
export async function settle(): Promise<void> {
  await vue.nextTick();
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  await vue.nextTick();
}

/** The key a fixture's server HTML is provided under: its path from the package root. */
export function fixtureKey(component: Component): string {
  const file = (component as { __file?: string }).__file;

  if (!file)
    throw new Error('The fixture has no __file: fixtures must be SFCs compiled in dev mode.');

  return file.startsWith(__PACKAGE_ROOT__) ? file.slice(__PACKAGE_ROOT__.length + 1) : file.replace(/^\//, '');
}
