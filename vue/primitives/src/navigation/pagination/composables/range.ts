export enum PaginationItemType {
  Page = 'page',
  Ellipsis = 'ellipsis',
}

export type PaginationItem =
  | { type: 'page'; value: number }
  | { type: 'ellipsis' };

export type Pages = PaginationItem[];

const ELLIPSIS: PaginationItem = Object.freeze({ type: 'ellipsis' });

function pageItem(value: number): PaginationItem {
  return { type: 'page', value };
}

function range(start: number, end: number): PaginationItem[] {
  const out: PaginationItem[] = [];
  for (let i = start; i <= end; i++)
    out.push(pageItem(i));
  return out;
}

/**
 * Converts a mixed array of page numbers and ellipsis placeholders (`'...'`)
 * into typed `PaginationItem` descriptors.
 */
export function transform(items: ReadonlyArray<string | number>): Pages {
  return items.map((value) => {
    if (typeof value === 'number')
      return { type: PaginationItemType.Page, value };
    return { type: PaginationItemType.Ellipsis };
  });
}

/**
 * Computes the visible window of page buttons and ellipsis gaps for a 1-based
 * `currentPage` in `[1, totalPages]`.
 *
 * Keeps a constant slot count once ellipses appear (`2 * siblingCount + 5` when
 * `showEdges` is `true`, `2 * siblingCount + 3` when `false`) so navigation
 * buttons never shift horizontally as the user steps through pages, and never
 * collapses a single page into an ellipsis.
 */
export function getRange(
  currentPage: number,
  totalPages: number,
  siblingCount = 1,
  showEdges = false,
): PaginationItem[] {
  const count = Math.trunc(totalPages);
  if (count <= 0)
    return [];

  const siblings = Math.max(0, Math.trunc(siblingCount));
  const clamped = Math.min(Math.max(1, Math.trunc(currentPage)), count);

  const firstPageIndex = 1;
  const lastPageIndex = count;
  const leftSiblingIndex = Math.max(clamped - siblings, firstPageIndex);
  const rightSiblingIndex = Math.min(clamped + siblings, lastPageIndex);

  if (showEdges) {
    const totalPageNumbers = siblings * 2 + 5;
    if (count <= totalPageNumbers)
      return range(firstPageIndex, lastPageIndex);

    const itemCount = totalPageNumbers - 2;
    const showLeftEllipsis = leftSiblingIndex > firstPageIndex + 2;
    const showRightEllipsis = rightSiblingIndex < lastPageIndex - 2;

    if (!showLeftEllipsis && showRightEllipsis)
      return [...range(firstPageIndex, itemCount), ELLIPSIS, pageItem(lastPageIndex)];

    if (showLeftEllipsis && !showRightEllipsis)
      return [pageItem(firstPageIndex), ELLIPSIS, ...range(lastPageIndex - itemCount + 1, lastPageIndex)];

    return [
      pageItem(firstPageIndex),
      ELLIPSIS,
      ...range(leftSiblingIndex, rightSiblingIndex),
      ELLIPSIS,
      pageItem(lastPageIndex),
    ];
  }

  const totalPageNumbers = siblings * 2 + 3;
  if (count <= totalPageNumbers)
    return range(firstPageIndex, lastPageIndex);

  const itemCount = totalPageNumbers - 1;
  const showLeftEllipsis = leftSiblingIndex > firstPageIndex + 1;
  const showRightEllipsis = rightSiblingIndex < lastPageIndex - 1;

  if (!showLeftEllipsis && showRightEllipsis)
    return [...range(firstPageIndex, itemCount), ELLIPSIS];

  if (showLeftEllipsis && !showRightEllipsis)
    return [ELLIPSIS, ...range(lastPageIndex - itemCount + 1, lastPageIndex)];

  return [
    ELLIPSIS,
    ...range(leftSiblingIndex, rightSiblingIndex),
    ELLIPSIS,
  ];
}
