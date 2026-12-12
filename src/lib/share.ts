import OP from '../core';
import type { Project } from '../types';

// A share link carries the whole plan, compressed, after "#plan=". It never reaches a server:
// the part of a URL after "#" is not sent with requests.
export const SHARE_PREFIX = '#plan=';

// Decompressed share links past this size are refused while they are still being read, so a
// link built to expand hugely (deflate shrinks repetitive data about 1000 times) cannot
// freeze the tab before the user is asked. Far larger than any real plan.
export const MAX_DECOMPRESSED_PLAN_BYTES = 50 * 1024 * 1024;

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream, maxBytes?: number) {
  const readable = new Blob([bytes]).stream().pipeThrough(stream);
  if (maxBytes === undefined) return new Uint8Array(await new Response(readable).arrayBuffer());
  const reader = readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel(); } catch { /* already stopping */ }
      throw new Error('This share link is too large: it expands past the size limit.');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.byteLength; }
  return out;
}

function toBase64Url(bytes: Uint8Array) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string) {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

export async function encodePlan(p: Project) {
  return toBase64Url(await pipe(new TextEncoder().encode(JSON.stringify(p)), new CompressionStream('deflate-raw')));
}

export async function decodePlan(data: string): Promise<Project> {
  const bytes = await pipe(fromBase64Url(data), new DecompressionStream('deflate-raw'), MAX_DECOMPRESSED_PLAN_BYTES);
  return OP.io.fromJSON(new TextDecoder().decode(bytes));
}

export async function shareUrl(p: Project) {
  return location.origin + location.pathname + SHARE_PREFIX + await encodePlan(p);
}
