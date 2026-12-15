export const VIEW_CONTENT_NAMES = ["pricing", "teams_features", "leagues_features"] as const;

export type ViewContentName = (typeof VIEW_CONTENT_NAMES)[number];

export const VIEW_CONTENT_ATTRIBUTE = "data-view-content";

export function viewContentAttributes(name: ViewContentName): { "data-view-content": ViewContentName } {
  return { [VIEW_CONTENT_ATTRIBUTE]: name };
}

export function isViewContentName(value: unknown): value is ViewContentName {
  return typeof value === "string" && (VIEW_CONTENT_NAMES as readonly string[]).includes(value);
}

export const VIEW_CONTENT_FRACTION = 0.4;

type Size = { width: number; height: number };

function area(size: Size): number {
  return Math.max(0, size.width) * Math.max(0, size.height);
}

/**
 * Measured against the smaller of the section and the viewport: a plain intersectionRatio >= 0.4 can never be true for
 * a section taller than 2.5 viewports.
 */
export function isEnoughInView(
  input: { intersection: Size; target: Size; viewport: Size },
  fraction: number = VIEW_CONTENT_FRACTION,
): boolean {
  const reference = Math.min(area(input.target), area(input.viewport));
  if (!(reference > 0)) return false;
  // The epsilon absorbs float error right at the boundary (0.4 * x / x).
  return area(input.intersection) / reference >= fraction - 1e-6;
}

/**
 * IntersectionObserver only calls back when the visible share crosses a threshold, and the share that equals 40% of the
 * viewport depends on the section's height. An even list of fine steps means that moment is never missed by more than
 * 1% of the section.
 */
export const VIEW_CONTENT_THRESHOLDS: readonly number[] = Array.from({ length: 101 }, (_, index) => index / 100);
