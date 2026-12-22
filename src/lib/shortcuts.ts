export function isApplePlatform(platform: string): boolean {
  return /mac|iphone|ipad/i.test(platform);
}

export function modKeyLabel(platform = typeof navigator !== 'undefined' ? navigator.platform : ''): '⌘' | 'Ctrl' {
  return isApplePlatform(platform) ? '⌘' : 'Ctrl';
}
