const BASE_MS = 2600;
const ERROR_BASE_MS = 4200;
const SHORT_CHARS = 40;
const MS_PER_CHAR = 60;
const MAX_MS = 12000;

export function toastMs(text: string, err = false): number {
  const base = err ? ERROR_BASE_MS : BASE_MS;
  const extra = Math.max(0, text.length - SHORT_CHARS) * MS_PER_CHAR;
  return Math.min(MAX_MS, base + extra);
}
