import axe from 'axe-core';

/**
 * Runs axe on an element and returns the violations as readable lines. The
 * `region` rule is off: fixtures render outside landmarks on purpose.
 */
export async function axeViolations(el: Element): Promise<string[]> {
  const results = await axe.run(el, { rules: { region: { enabled: false } } });
  return results.violations.map(v => `${v.id}: ${v.help} (${v.nodes.map(n => n.target.join(' ')).join(', ')})`);
}
