import { expect, it } from 'vitest';
import { mountFixture } from '../../mount';
import ScopedShells from './ScopedShells.vue';

// Shells render one root element, so a parent's `<style scoped>` reaches it like a native element.
it(`parent scoped styles reach the elements of every shell [${__RENDERER__}]`, async () => {
  const { el } = await mountFixture(ScopedShells);
  // The tabs indicator appears once its tab is measured.
  await new Promise(resolve => requestAnimationFrame(resolve));
  const missed = [...el.querySelectorAll<HTMLElement>('.scoped')]
    .filter(node => getComputedStyle(node).outlineStyle !== 'solid')
    .map(node => node.outerHTML.slice(0, 80));

  expect(el.querySelectorAll('.scoped')).toHaveLength(292);
  expect(missed).toEqual([]);
});
