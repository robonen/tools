import { expect, it } from 'vitest';
import { mountFixture } from '../../mount';
import ScopedShells from './ScopedShells.vue';

// Shells render one root element, so a parent's `<style scoped>` reaches it like a native element.
it(`parent scoped styles reach the elements of every shell [${__RENDERER__}]`, async () => {
  const { el } = await mountFixture(ScopedShells);
  // The tabs indicator appears once its tab is measured.
  await new Promise(resolve => requestAnimationFrame(resolve));
  const nodes = [...el.querySelectorAll<HTMLElement>('.scoped')];
  const missed = nodes
    .filter(node => getComputedStyle(node).outlineStyle !== 'solid')
    .map(node => node.outerHTML.slice(0, 80));

  expect(nodes.length).toBeGreaterThan(200);
  expect(missed).toEqual([]);
});
