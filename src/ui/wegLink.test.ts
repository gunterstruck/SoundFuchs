import { afterEach, describe, expect, it, vi } from 'vitest';
import { wegAusAdresse } from './wegLink.js';

describe('Einstieg über #weg', () => {
  afterEach(() => vi.unstubAllGlobals());
  const ersetzen = () => {
    const replaceState = vi.fn();
    vi.stubGlobal('window', { history: { replaceState } });
    vi.stubGlobal('history', { replaceState });
    return replaceState;
  };

  it('erkennt den Link und räumt ihn aus der Adresse', () => {
    const replaceState = ersetzen();
    expect(wegAusAdresse({ hash: '#weg', pathname: '/', search: '?theme=night' })).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/?theme=night');
  });

  it('lässt alle anderen Adressen unberührt', () => {
    const replaceState = ersetzen();
    for (const hash of ['', '#', '#/m/pumpe-1?c=abc', '#/import?url=x', '#wegweiser'])
      expect(wegAusAdresse({ hash, pathname: '/', search: '' })).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
  });
});
