import axe from 'axe-core';

/**
 * Runs axe on an element and returns the violations as readable lines. The
 * `region` rule is off: fixtures render outside landmarks on purpose. Sibling
 * trees temporarily isolated by `hideOthers` (`[data-aria-hidden]`) while a
 * modal layer traps focus are excluded: axe's modal detector only recognizes
 * `role="dialog"`, not modal menus or listboxes.
 */
export async function axeViolations(el: Element): Promise<string[]> {
  const context = el.hasAttribute('data-aria-hidden')
    ? el
    : { include: [el], exclude: [['[data-aria-hidden]']] };
  const results = await axe.run(context, { rules: { region: { enabled: false } } });
  return results.violations.map(v => `${v.id}: ${v.help} (${v.nodes.map(n => n.target.join(' ')).join(', ')})`);
}
