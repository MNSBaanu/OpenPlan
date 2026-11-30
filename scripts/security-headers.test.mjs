import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const doc = readFileSync(new URL('../docs/security-headers.md', import.meta.url), 'utf8');
const entries = config.headers.flatMap(group => group.headers.map(header => [header.key.toLowerCase(), header.value, group.source]));
const header = name => entries.find(([key]) => key === name)?.[1];

function directives(name) {
  const csp = header('content-security-policy') || '';
  const text = csp.split(';').map(part => part.trim()).find(part => part.startsWith(name + ' '));
  return text ? text.slice(name.length).trim().split(/\s+/) : [];
}

describe('Vercel security headers', () => {
  it('sends long-lived HSTS for the host and its subdomains', () => {
    const hsts = header('strict-transport-security') || '';
    const maxAge = Number((hsts.match(/max-age=(\d+)/i) || [])[1]);
    expect(maxAge).toBeGreaterThanOrEqual(31536000);
    expect(hsts).toMatch(/includeSubDomains/i);
  });

  it('denies powerful browser features the app does not use', () => {
    const policy = header('permissions-policy') || '';
    for (const feature of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) {
      expect(policy).toContain(feature + '=()');
    }
  });

  it('keeps the restrictive content security policy', () => {
    expect(header('content-security-policy')).toBeTruthy();
    expect(directives('default-src')).toEqual(["'self'"]);
    expect(directives('script-src')).toContain("'self'");
    expect(directives('script-src')).not.toContain("'unsafe-inline'");
    expect(directives('script-src')).not.toContain("'unsafe-eval'");
    expect(directives('object-src')).toEqual(["'none'"]);
    expect(directives('base-uri')).toEqual(["'self'"]);
    expect(directives('form-action')).toEqual(["'self'"]);
    expect(directives('frame-ancestors')).toEqual(["'none'"]);
  });

  it('documents the reason whenever inline styles remain allowed', () => {
    if (directives('style-src').includes("'unsafe-inline'")) {
      expect(doc).toMatch(/style-src 'unsafe-inline'/);
      expect(doc).toContain('`style` attribute');
      expect(doc).toMatch(/generated SVG charts/i);
      expect(doc).toMatch(/Nonces are not a practical replacement/);
    }
  });
});
