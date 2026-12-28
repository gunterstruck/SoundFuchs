import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HIMMEL_STORAGE_KEY, himmelIstAus, initFuchsHimmel, setHimmelAus } from './fuchsHimmel.js';

interface Teil {
  className: string;
  attribute: Record<string, string>;
  kinder: Teil[];
}

function element(): Teil & Record<string, unknown> {
  const teil = {
    className: '',
    attribute: {} as Record<string, string>,
    kinder: [] as Teil[],
    setAttribute(name: string, wert: string) {
      teil.attribute[name] = wert;
    },
    appendChild(kind: Teil) {
      teil.kinder.push(kind);
    },
    classList: { toggle: vi.fn() },
  };
  return teil;
}

describe('Fuchs-Himmel', () => {
  let seite: Teil[] = [];

  beforeEach(() => {
    seite = [];
    vi.stubGlobal('document', {
      hidden: false,
      querySelector: () => seite.find((teil) => teil.className === 'fh-sky') ?? null,
      createElement: element,
      addEventListener: vi.fn(),
      body: { prepend: (teil: Teil) => seite.unshift(teil) },
    });
    const ablage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => ablage.get(k) ?? null,
      setItem: (k: string, v: string) => ablage.set(k, v),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('liegt genau einmal hinten und ist für Vorlesehilfen unsichtbar', () => {
    initFuchsHimmel();
    initFuchsHimmel();
    expect(seite).toHaveLength(1);
    expect(seite[0].attribute['aria-hidden']).toBe('true');
  });

  it('schwebt von Haus aus und merkt sich das Ausschalten', () => {
    expect(himmelIstAus()).toBe(false);
    initFuchsHimmel();
    setHimmelAus(true);
    expect(localStorage.getItem(HIMMEL_STORAGE_KEY)).toBe('aus');
    expect(himmelIstAus()).toBe(true);
    const { toggle } = (seite[0] as unknown as { classList: { toggle: unknown } }).classList;
    expect(toggle).toHaveBeenLastCalledWith('fh-aus', true);
    setHimmelAus(false);
    expect(himmelIstAus()).toBe(false);
  });

  it('bringt Sterne für die Nacht und Ballons für den Tag mit', () => {
    initFuchsHimmel();
    const klassen = seite[0].kinder.map((teil) => teil.className);
    expect(klassen.filter((k) => k.startsWith('fh-stars'))).toHaveLength(2);
    expect(klassen.filter((k) => k.startsWith('fh-balloon'))).toHaveLength(4);
  });
});
