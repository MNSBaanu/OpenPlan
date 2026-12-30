// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast, toastPlace } from './Toast';
import { S } from '../store';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Toast hover pause', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    S().setUI({ toastMsg: null });
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root.render(<Toast />));
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
  });

  const toast = () => host.querySelector('.toast') as HTMLDivElement;
  const shown = () => toast().classList.contains('show');
  const show = (text: string, err = false) => act(() => { S().toast(text, err); });
  const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const hover = () => act(() => { toast().dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
  const leave = () => act(() => { toast().dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body })); });

  it('hides a message after its own time when the mouse is not on it', () => {
    show('Saved');
    expect(shown()).toBe(true);
    wait(2599);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
    expect(toast().textContent).toBe('');
  });

  it('keeps the message while the mouse is over it and resumes with the time that was left', () => {
    show('Saved'); // 2600 ms
    wait(1000);
    hover();
    wait(10000);
    expect(shown()).toBe(true);
    leave(); // 1600 ms left, not the full 2600
    wait(1599);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
  });

  it('gives a new message that arrives while hovering its full time and starts it when the mouse leaves', () => {
    show('Saved');
    wait(1000);
    hover();
    const long = 'x'.repeat(100); // 2600 + 60 * 60 = 6200 ms
    show(long);
    wait(20000);
    expect(shown()).toBe(true);
    expect(toast().textContent).toBe(long);
    leave();
    wait(6199);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
  });

  it('counts the same text sent again as a new message', () => {
    show('Saved');
    wait(2000); // 600 ms left
    show('Saved');
    wait(2000);
    expect(shown()).toBe(true);
    wait(600);
    expect(shown()).toBe(false);
  });

  it('gives the same text sent again while hovering the full time once the mouse leaves', () => {
    show('Saved');
    wait(1000);
    hover();
    show('Saved');
    wait(10000);
    expect(shown()).toBe(true);
    leave();
    wait(2599);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
  });

  it('clears the timer and the hover state when the message goes away', () => {
    show('Saved');
    hover();
    act(() => S().setUI({ toastMsg: null }));
    expect(shown()).toBe(false);
    wait(10000);
    show('Next');
    wait(2599);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
  });

  it('ignores the mouse while no message is shown', () => {
    hover();
    show('Saved');
    wait(2599);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
  });

  it('shows the message inside an open dialog, and moves it back when the dialog closes', () => {
    const dialog = document.createElement('div');
    document.body.appendChild(dialog);
    const inside = () => dialog.querySelector('.toast');
    act(() => toastPlace(dialog));
    expect(inside()?.getAttribute('role')).toBe('status');
    show('Choose a day', true);
    expect(inside()?.className).toBe('toast show err');
    expect(inside()?.textContent).toBe('Choose a day');
    expect(shown()).toBe(false);
    act(() => toastPlace(null));
    expect(inside()).toBeNull();
    expect(shown()).toBe(true);
    dialog.remove();
  });

  it('still hides the message when its dialog closes while the mouse is over it', () => {
    const dialog = document.createElement('div');
    document.body.appendChild(dialog);
    act(() => toastPlace(dialog));
    show('Saved'); // 2600 ms
    wait(1000);
    act(() => { dialog.querySelector('.toast')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
    wait(10000);
    expect(dialog.querySelector('.toast.show')).not.toBeNull();
    act(() => toastPlace(null));
    wait(1599);
    expect(shown()).toBe(true);
    wait(1);
    expect(shown()).toBe(false);
    dialog.remove();
  });
});
