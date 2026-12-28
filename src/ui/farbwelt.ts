/**
 * Farbwelt-Schalter am Fuchskopf – gemeinsames Familienzeichen (wie BergFuchs & WattFuchs).
 *
 * Ein Tipp auf das SoundFuchs-Zeichen links oben wechselt sanft zwischen
 * „Pastell-Tag“ (hell, freundlich, tageslichttauglich) und „Sternennacht“
 * (ruhig, blendfrei, kontraststark für Spektrogramme).
 * Dasselbe tut der Knopf 🌙/☀️ neben dem Zahnrad auf der Startseite: Dem Fuchs
 * allein sah niemand an, dass er ein Schalter ist.
 * Beim allerersten Besuch neigt der Fuchs einmal leicht den Kopf als stillen Hinweis.
 */

import { t } from '../i18n/index.js';

export type Farbwelt = 'pastel' | 'night';

export const FARBWELT_STORAGE_KEY = 'sf_farbwelt_v1';
export const FOX_HINT_KEY = 'sf_fox_hint_seen_v1';
export const FARBWELT_EVENT = 'soundfuchs:farbwelt';
const FOX_HINT_DELAY_MS = 1_500;
const TOAST_MS = 1_650;

export function currentFarbwelt(): Farbwelt {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'night' || attr === 'pastel') return attr;
  try {
    const saved = localStorage.getItem(FARBWELT_STORAGE_KEY);
    if (saved === 'night' || saved === 'pastel') return saved;
  } catch {
    /* storage blocked */
  }
  return 'pastel';
}

export function nextFarbwelt(world: Farbwelt): Farbwelt {
  return world === 'pastel' ? 'night' : 'pastel';
}

export function farbweltLabel(world: Farbwelt): string {
  return world === 'night' ? t('farbwelt.night') : t('farbwelt.pastel');
}

export function setFarbwelt(world: Farbwelt): void {
  document.documentElement.dataset.theme = world;
  try {
    localStorage.setItem(FARBWELT_STORAGE_KEY, world);
  } catch {
    /* storage blocked */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', world === 'night' ? '#0b0a1a' : '#f8f7ff');
  }
  document.dispatchEvent(new CustomEvent<Farbwelt>(FARBWELT_EVENT, { detail: world }));
}

function showThemeToast(world: Farbwelt): void {
  let toastEl = document.getElementById('sf-theme-toast');
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'sf-theme-toast';
    toastEl.className = 'sf-theme-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  const icon = world === 'night' ? '🌌' : '☀️';
  toastEl.textContent = `${icon} ${t('farbwelt.toast', { name: farbweltLabel(world) })}`;
  toastEl.classList.add('visible');
  window.clearTimeout(Number(toastEl.dataset.timer || '0'));
  const id = window.setTimeout(() => {
    toastEl?.classList.remove('visible');
  }, TOAST_MS);
  toastEl.dataset.timer = String(id);
}

export function initFoxFarbwelt(): void {
  const current = currentFarbwelt();
  document.documentElement.dataset.theme = current;

  const foxBtn = document.getElementById('brand-fox');
  if (!foxBtn) return;
  const mondBtn = document.getElementById('btn-farbwelt');

  const syncAria = (world: Farbwelt): void => {
    const label = t('farbwelt.switchAria', { name: farbweltLabel(world) });
    foxBtn.setAttribute('aria-label', label);
    foxBtn.setAttribute('title', label);
    if (mondBtn) {
      // Das Zeichen zeigt, wohin der Tipp führt, nicht wo man ist.
      mondBtn.textContent = world === 'night' ? '☀️' : '🌙';
      mondBtn.setAttribute('aria-label', label);
      mondBtn.setAttribute('title', label);
    }
  };
  syncAria(current);

  document.addEventListener(FARBWELT_EVENT, (ev) => {
    syncAria((ev as CustomEvent<Farbwelt>).detail);
  });

  const wechseln = (): void => {
    const next = nextFarbwelt(currentFarbwelt());
    setFarbwelt(next);
    showThemeToast(next);
    try {
      localStorage.setItem(FOX_HINT_KEY, '1');
    } catch {
      /* ignore */
    }
  };
  foxBtn.addEventListener('click', wechseln);
  mondBtn?.addEventListener('click', wechseln);

  // Sanftes einmaliges Kopfneigen beim ersten Besuch (wenn Bewegung erlaubt).
  const reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try {
    seen = localStorage.getItem(FOX_HINT_KEY) === '1';
  } catch {
    seen = false;
  }
  if (!reduced && !seen) {
    window.setTimeout(() => {
      if (document.visibilityState === 'hidden') return;
      foxBtn.classList.add('sf-fox-tilt');
      window.setTimeout(() => foxBtn.classList.remove('sf-fox-tilt'), 950);
    }, FOX_HINT_DELAY_MS);
  }
}
