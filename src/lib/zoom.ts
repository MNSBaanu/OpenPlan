import OP from '../core';
import { ZOOMS } from '../store';

const PPD: Record<string, number> = OP.charts.ZOOM;   // pixels per calendar day at each level
export const FIT_MARGIN = 20;                          // space kept free on each side of the project

// The most detailed zoom level at which `days` calendar days fit in `width` pixels, or the widest level when none does.
export function fitZoom(days: number, width: number): string {
  return ZOOMS.find(z => days * PPD[z] + FIT_MARGIN * 2 <= width) || ZOOMS[ZOOMS.length - 1];
}
