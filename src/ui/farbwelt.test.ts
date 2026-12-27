import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  currentFarbwelt,
  nextFarbwelt,
  setFarbwelt,
  FARBWELT_STORAGE_KEY,
} from './farbwelt.js';

describe('SoundFuchs Farbwelt-Wechsler', () => {
  const storageMap = new Map<string, string>();
  let metaContent = '#f8f7ff';
  const dataset: Record<string, string | undefined> = {};
  const dispatched: string[] = [];

  beforeEach(() => {
    storageMap.clear();
    metaContent = '#f8f7ff';
    delete dataset.theme;
    dispatched.length = 0;

    (globalThis as unknown as Record<string, unknown>).localStorage = {
      getItem: (k: string) => storageMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storageMap.set(k, v);
      },
      clear: () => storageMap.clear(),
    };
    (globalThis as unknown as Record<string, unknown>).document = {
      documentElement: { dataset },
      querySelector: () => ({
        setAttribute: (_name: string, val: string) => {
          metaContent = val;
        },
      }),
      dispatchEvent: (ev: { type: string }) => {
        dispatched.push(ev.type);
        return true;
      },
    };
  });

  afterEach(() => {
    delete (globalThis as unknown as Record<string, unknown>).document;
    delete (globalThis as unknown as Record<string, unknown>).localStorage;
  });

  it('startet standardmäßig im freundlichen Pastell-Tag', () => {
    expect(currentFarbwelt()).toBe('pastel');
  });

  it('wechselt sauber zwischen Pastell-Tag und Sternennacht', () => {
    expect(nextFarbwelt('pastel')).toBe('night');
    expect(nextFarbwelt('night')).toBe('pastel');
  });

  it('speichert die Wahl lokal und aktualisiert data-theme + theme-color', () => {
    setFarbwelt('night');
    expect(dataset.theme).toBe('night');
    expect(storageMap.get(FARBWELT_STORAGE_KEY)).toBe('night');
    expect(metaContent).toBe('#081326');
    expect(dispatched).toContain('soundfuchs:farbwelt');

    setFarbwelt('pastel');
    expect(dataset.theme).toBe('pastel');
    expect(storageMap.get(FARBWELT_STORAGE_KEY)).toBe('pastel');
    expect(metaContent).toBe('#f8f7ff');
  });
});
