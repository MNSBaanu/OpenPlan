import { describe, expect, it } from 'vitest';
// @ts-expect-error -- Node typings are not installed; vitest runs this in Node.
import { readFileSync } from 'node:fs';


// Light-mode text must reach WCAG AA contrast (4.5:1) on its background.
const css: string = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

// The light theme is the first `:root, .landing { ... }` block; dark mode comes later.
const light = css.slice(css.indexOf(':root, .landing {'));
const lightBlock = light.slice(0, light.indexOf('\n}'));

function token(name: string): string {
  const m = lightBlock.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --${name} not found`);
  return m[1];
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Colour a text appears in once its element's opacity is applied over the background.
function blend(fg: string, bg: string, alpha: number): string {
  const [f, b] = [rgb(fg), rgb(bg)];
  const mix = f.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)));
  return '#' + mix.map(v => v.toString(16).padStart(2, '0')).join('');
}

describe('light mode contrast', () => {
  it('green OK labels and timeline dates reach 4.5:1', () => {
    expect(contrast(token('good'), token('good-soft'))).toBeGreaterThanOrEqual(4.5);

    const smallRule = css.slice(css.indexOf('.tl-seg small {'), css.indexOf('}', css.indexOf('.tl-seg small {')));
    const op = smallRule.match(/opacity:\s*([\d.]+)/);
    const alpha = op ? Number(op[1]) : 1;
    for (const lane of ['0', '1', '2']) {
      const shown = blend(token(`tl-${lane}-text`), token(`tl-${lane}-bg`), alpha);
      expect(contrast(shown, token(`tl-${lane}-bg`))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
