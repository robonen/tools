declare const __RENDERER__: 'vdom' | 'vapor';
declare const __PACKAGE_ROOT__: string;

declare module 'vitest' {
  export interface ProvidedContext {
    /** Server-rendered HTML of every fixture, by its path from the package root, or why it failed. */
    ssr: Record<string, { html: string } | { error: string }>;
  }
}

export {};
