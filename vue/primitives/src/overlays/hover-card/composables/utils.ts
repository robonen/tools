/** Whether a pointer event comes from touch (a hover card ignores it). */
export const isTouch = (event: PointerEvent) => event.pointerType === 'touch';

/** The elements in a subtree that Tab reaches. */
export function getTabbableNodes(container: HTMLElement): HTMLElement[] {
  const nodes: HTMLElement[] = [];
  const walker = container.ownerDocument.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) => {
      const el = node as HTMLElement;
      return el.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  while (walker.nextNode()) nodes.push(walker.currentNode as HTMLElement);
  return nodes;
}
