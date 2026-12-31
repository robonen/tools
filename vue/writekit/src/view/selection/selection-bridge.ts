import { getOwnerWindow } from '@robonen/platform/browsers';
import type { Selection } from '../../model';
import { textSelection } from '../../model';
import { FILLER_ATTR } from '../inline-content';
import type { BlockElementRegistry } from './block-host';
import { closestBlockHost } from './block-host';

/** Maps the native `Selection`/`Range` (over the single editable root) to model coordinates and back. */
export interface SelectionBridge {
  /** Read the native selection as a model selection (null if outside writekit). */
  read: () => Selection | null;
  /** Apply a model selection to the native selection (focusing the root). */
  write: (selection: Selection) => void;
  /** Snapshot the current model selection. */
  save: () => Selection | null;
  /** Restore a previously saved selection. */
  restore: (selection: Selection | null) => void;
  domPointToOffset: (host: HTMLElement, node: Node, offset: number) => number;
  offsetToDomPoint: (host: HTMLElement, offset: number) => { node: Node; offset: number };
}

function isFillerBr(node: Node): boolean {
  return node.nodeType === Node.ELEMENT_NODE
    && (node as HTMLElement).tagName === 'BR'
    && (node as HTMLElement).hasAttribute(FILLER_ATTR);
}

/** Count model characters in a DOM subtree: text length + 1 per hard-break. */
function measureLength(node: Node): number {
  let length = 0;

  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === Node.TEXT_NODE) {
      length += (child.nodeValue ?? '').length;
    }
    else if (child.nodeType === Node.ELEMENT_NODE) {
      if ((child as HTMLElement).tagName === 'BR')
        length += isFillerBr(child) ? 0 : 1;
      else
        length += measureLength(child);
    }
  }

  return length;
}

function measureChildrenPrefix(parent: Node, limit: number): number {
  let length = 0;
  let index = 0;

  for (let child = parent.firstChild; child && index < limit; child = child.nextSibling, index++) {
    if (child.nodeType === Node.TEXT_NODE) {
      length += (child.nodeValue ?? '').length;
    }
    else if (child.nodeType === Node.ELEMENT_NODE) {
      if ((child as HTMLElement).tagName === 'BR')
        length += isFillerBr(child) ? 0 : 1;
      else
        length += measureLength(child);
    }
  }

  return length;
}

export function createSelectionBridge(
  getRoot: () => HTMLElement | null,
  blockElements: BlockElementRegistry,
  blockViews: BlockElementRegistry,
): SelectionBridge {
  /**
   * DOM point → model character offset within one block-content element.
   * Walks the live subtree in place via `firstChild`/`nextSibling` (zero
   * `Range#cloneContents` DOM cloning and zero `Array.from` allocations).
   */
  function domPointToOffset(host: HTMLElement, targetNode: Node, targetOffset: number): number {
    if (targetNode === host)
      return measureChildrenPrefix(host, targetOffset);

    let total = 0;
    let found = false;

    function walk(parent: Node): void {
      for (let child = parent.firstChild; child && !found; child = child.nextSibling) {
        if (child === targetNode) {
          if (child.nodeType === Node.TEXT_NODE)
            total += Math.min(targetOffset, (child.nodeValue ?? '').length);
          else if (child.nodeType === Node.ELEMENT_NODE)
            total += measureChildrenPrefix(child, targetOffset);
          found = true;
          return;
        }

        if (child.nodeType === Node.TEXT_NODE) {
          total += (child.nodeValue ?? '').length;
        }
        else if (child.nodeType === Node.ELEMENT_NODE) {
          if ((child as HTMLElement).tagName === 'BR')
            total += isFillerBr(child) ? 0 : 1;
          else
            walk(child);
        }
      }
    }

    walk(host);
    return total;
  }

  /** Model character offset → DOM point within one block-content element. */
  function offsetToDomPoint(host: HTMLElement, offset: number): { node: Node; offset: number } {
    let remaining = offset;

    function search(node: Node): { node: Node; offset: number } | null {
      let childIndex = 0;
      for (let child = node.firstChild; child; child = child.nextSibling, childIndex++) {
        if (child.nodeType === Node.TEXT_NODE) {
          const length = (child.nodeValue ?? '').length;
          if (remaining <= length)
            return { node: child, offset: remaining };
          remaining -= length;
        }
        else if (child.nodeType === Node.ELEMENT_NODE) {
          const el = child as HTMLElement;

          if (el.tagName === 'BR') {
            if (isFillerBr(el))
              continue;
            if (remaining === 0)
              return { node, offset: childIndex };
            remaining -= 1;
            if (remaining === 0)
              return { node, offset: childIndex + 1 };
          }
          else {
            const found = search(el);
            if (found)
              return found;
          }
        }
      }

      return null;
    }

    return search(host) ?? { node: host, offset: 0 };
  }

  function hostFor(blockId: string): HTMLElement | null {
    return blockElements.get(blockId) ?? null;
  }

  function read(): Selection | null {
    const root = getRoot();
    const domSel = root ? getOwnerWindow(root)?.getSelection() : null;

    if (!root || !domSel || domSel.rangeCount === 0 || !domSel.anchorNode)
      return null;

    // Both endpoints must live inside our single editable root.
    if (!root.contains(domSel.anchorNode))
      return null;

    const anchorHost = closestBlockHost(domSel.anchorNode);
    if (!anchorHost)
      return null;

    const anchorId = anchorHost.dataset['blockId'];
    if (!anchorId)
      return null;

    const anchorOffset = domPointToOffset(anchorHost, domSel.anchorNode, domSel.anchorOffset);

    if (domSel.isCollapsed || !domSel.focusNode || (domSel.focusNode === domSel.anchorNode && domSel.focusOffset === domSel.anchorOffset))
      return textSelection({ blockId: anchorId, offset: anchorOffset });

    const focusHost = closestBlockHost(domSel.focusNode) ?? anchorHost;
    const focusId = focusHost.dataset['blockId'];
    if (!focusId)
      return null;

    const focusOffset = domPointToOffset(focusHost, domSel.focusNode, domSel.focusOffset);
    return textSelection({ blockId: anchorId, offset: anchorOffset }, { blockId: focusId, offset: focusOffset });
  }

  function write(selection: Selection): void {
    const root = getRoot();
    const domSel = root ? getOwnerWindow(root)?.getSelection() : null;

    if (!root || !domSel)
      return;

    if (selection.kind === 'node') {
      domSel.removeAllRanges();

      const lastId = selection.ids.at(-1);
      const el = lastId === undefined ? null : blockViews.get(lastId) ?? null;

      if (el) {
        const range = root.ownerDocument.createRange();
        range.selectNode(el);
        domSel.addRange(range);
      }

      if (root.isContentEditable && root.ownerDocument.activeElement !== root)
        root.focus({ preventScroll: true });
      return;
    }

    const anchorHost = hostFor(selection.anchor.blockId);
    const focusHost = hostFor(selection.focus.blockId);

    if (!anchorHost || !focusHost)
      return;

    // Focus the ONE editable root (not the block) so the caret renders.
    if (root.isContentEditable && root.ownerDocument.activeElement !== root)
      root.focus({ preventScroll: true });

    const anchorPoint = offsetToDomPoint(anchorHost, selection.anchor.offset);
    const collapsed = selection.anchor.blockId === selection.focus.blockId && selection.anchor.offset === selection.focus.offset;
    const focusPoint = collapsed ? anchorPoint : offsetToDomPoint(focusHost, selection.focus.offset);

    try {
      domSel.setBaseAndExtent(anchorPoint.node, anchorPoint.offset, focusPoint.node, focusPoint.offset);
    }
    catch {
      // Invalid DOM points (e.g. mid-reconcile) — ignore; the next reconcile fixes it.
    }
  }

  return {
    read,
    write,
    save: read,
    restore: (selection) => {
      if (selection)
        write(selection);
    },
    domPointToOffset,
    offsetToDomPoint,
  };
}
