import { describe, expect, it } from 'vitest';
import { isApplePlatform, modKeyLabel } from './shortcuts';

describe('shortcut modifier labels', () => {
  it('detects Mac, iPhone, and iPad platforms', () => {
    expect(isApplePlatform('MacIntel')).toBe(true);
    expect(isApplePlatform('macOS')).toBe(true);
    expect(isApplePlatform('iPhone')).toBe(true);
    expect(isApplePlatform('iPad')).toBe(true);
    expect(isApplePlatform('Win32')).toBe(false);
    expect(isApplePlatform('Linux x86_64')).toBe(false);
    expect(isApplePlatform('')).toBe(false);
  });

  it('uses Command on Apple platforms and Ctrl elsewhere', () => {
    expect(modKeyLabel('MacIntel')).toBe('⌘');
    expect(modKeyLabel('iPad')).toBe('⌘');
    expect(modKeyLabel('Win32')).toBe('Ctrl');
    expect(modKeyLabel('Linux x86_64')).toBe('Ctrl');
  });
});
