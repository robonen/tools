export {};

declare global {
  const __DEV__: boolean;
}

// `data-*` attributes are valid on every element and component. Interfaces
// merge (a `type` alias would only declare an unrelated name), and Vue's
// template type checking reads these through `vue`'s re-exports.
/* eslint-disable @typescript-eslint/consistent-indexed-object-style -- augmentation must be an interface */
declare module 'vue' {
  interface HTMLAttributes {
    [key: `data-${string}`]: unknown;
  }
  interface SVGAttributes {
    [key: `data-${string}`]: unknown;
  }
  interface ComponentCustomProps {
    [key: `data-${string}`]: unknown;
  }
}
