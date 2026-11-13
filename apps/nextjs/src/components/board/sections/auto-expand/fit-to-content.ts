"use client";

import type { RefObject } from "react";
import { createContext, useContext, useEffect } from "react";

/**
 * Widgets opt into "shrink to fit content" by marking two elements: the flexible region that
 * absorbs spare height (usually a scroll area) and, inside it, the element whose height is the
 * content's natural height. The difference between the two is how much the container can give
 * back (positive) or still needs (negative).
 */
export const FIT_CONTENT_VIEWPORT_ATTRIBUTE = "data-fit-content-viewport";
export const FIT_CONTENT_NATURAL_ATTRIBUTE = "data-fit-content-natural";

type ReportFitContentSlack = (sectionId: string, slackPx: number) => void;

/** Provided by the grid that places the container, which owns its display height. */
export const FitContentReportContext = createContext<ReportFitContentSlack | null>(null);

export const FittedRowCountContext = createContext<ReadonlyMap<string, number>>(new Map());

export const useFittedRowCount = (sectionId: string) => useContext(FittedRowCountContext).get(sectionId);

// Sub-pixel rounding between layout passes would otherwise keep nudging the height forever.
const SLACK_TOLERANCE_PX = 3;
const MIN_FIT_ROW_COUNT = 1;
const MIN_ROW_CHANGE = 0.01;

/**
 * The next display row count for a fit-to-content container: give back the widget's spare height
 * (or take what it is missing), never below one row and never above the saved height. Returns
 * `current` unchanged when the difference is too small to matter.
 */
export const getFitRowCount = ({
  current,
  savedRowCount,
  slackPx,
  rowsPerPixel,
}: {
  current: number;
  savedRowCount: number;
  slackPx: number;
  rowsPerPixel: number;
}) => {
  const next = Math.min(savedRowCount, Math.max(MIN_FIT_ROW_COUNT, current - slackPx * rowsPerPixel));
  return Math.abs(next - current) < MIN_ROW_CHANGE ? current : next;
};

interface UseFitContentReporterInput {
  sectionId: string;
  itemId: string | null;
  bodyRef: RefObject<HTMLElement | null>;
  enabled: boolean;
}

export const useFitContentReporter = ({ sectionId, itemId, bodyRef, enabled }: UseFitContentReporterInput) => {
  const report = useContext(FitContentReportContext);

  useEffect(() => {
    const body = bodyRef.current;
    if (!enabled || !report || !body || !itemId) return;

    let frame: number | null = null;
    let observed: Element[] = [];
    const resizeObserver = new ResizeObserver(() => scheduleMeasure());

    const findTarget = () => {
      const item = body.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`);
      const viewport = item?.querySelector(`[${FIT_CONTENT_VIEWPORT_ATTRIBUTE}]`);
      const natural = viewport?.querySelector(`[${FIT_CONTENT_NATURAL_ATTRIBUTE}]`);
      return viewport && natural ? { viewport, natural } : null;
    };

    const measure = () => {
      frame = null;
      const target = findTarget();
      const next = target ? [target.viewport, target.natural] : [];
      if (next.some((element, index) => element !== observed[index]) || next.length !== observed.length) {
        resizeObserver.disconnect();
        for (const element of next) resizeObserver.observe(element);
        observed = next;
      }
      if (!target) return;

      // Screen pixels, so the grid can convert with its own rows-per-pixel ratio.
      const slack = target.viewport.getBoundingClientRect().height - target.natural.getBoundingClientRect().height;
      if (Math.abs(slack) < SLACK_TOLERANCE_PX) return;
      report(sectionId, slack);
    };

    const scheduleMeasure = () => {
      frame ??= requestAnimationFrame(measure);
    };

    // Widgets mount lazily and re-render rows as sessions come and go.
    const mutationObserver = new MutationObserver(scheduleMeasure);
    mutationObserver.observe(body, { childList: true, subtree: true });
    scheduleMeasure();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [bodyRef, enabled, itemId, report, sectionId]);
};
