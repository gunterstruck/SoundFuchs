/**
 * Fuchs-Himmel – der gemeinsame, ruhige Hintergrund der Fuchs-Familie.
 *
 * Sternennacht: Sterne, Funkeln, seltene Sternschnuppen, wandernde Lichtpunkte.
 * Pastell-Tag: bunte Pastellpunkte, funkelnde Sternchen, ein paar Luftballons.
 *
 * Er liegt genau einmal hinter der ganzen App. Startseite und Maschinenseiten
 * sind durchsichtig und zeigen denselben Himmel; dadurch bleibt der Stil beim
 * Scrollen und beim Wechsel der Seiten durchgehend. Die Gestaltung steht
 * vollständig in `styles/fuchs-himmel.css`.
 *
 * Wie auf der Homepage schweben Ballons und Lichtpunkte auch dann, wenn das
 * Gerät „weniger Bewegung" meldet: Auf Firmen-PCs sind die Windows-Animationen
 * oft pauschal aus, und der Himmel war dort leer. Dafür gibt es im Menü einen
 * echten Ausschalter — wer Ruhe will, bekommt sie, und die Wahl bleibt.
 */

export const HIMMEL_STORAGE_KEY = 'sf_himmel_v1';

export function himmelIstAus(): boolean {
  try {
    return localStorage.getItem(HIMMEL_STORAGE_KEY) === 'aus';
  } catch {
    return false;
  }
}

export function setHimmelAus(aus: boolean): void {
  try {
    localStorage.setItem(HIMMEL_STORAGE_KEY, aus ? 'aus' : 'an');
  } catch {
    /* Speicher gesperrt: Die Wahl gilt dann bis zum Neuladen. */
  }
  document.querySelector('.fh-sky')?.classList.toggle('fh-aus', aus);
}

const TEILE = [
  'fh-stars fh-stars--far',
  'fh-stars fh-stars--near',
  'fh-spark fh-spark--1',
  'fh-spark fh-spark--2',
  'fh-spark fh-spark--3',
  'fh-spark fh-spark--4',
  'fh-shoot fh-shoot--1',
  'fh-shoot fh-shoot--2',
  'fh-drift fh-drift--1',
  'fh-drift fh-drift--2',
  'fh-drift fh-drift--3',
  'fh-balloon fh-balloon--1',
  'fh-balloon fh-balloon--2',
  'fh-balloon fh-balloon--3',
  'fh-balloon fh-balloon--4',
] as const;

export function initFuchsHimmel(): void {
  if (document.querySelector('.fh-sky')) return;

  const himmel = document.createElement('div');
  himmel.className = 'fh-sky';
  himmel.setAttribute('aria-hidden', 'true');
  for (const klasse of TEILE) {
    const teil = document.createElement('span');
    teil.className = klasse;
    himmel.appendChild(teil);
  }
  himmel.classList.toggle('fh-aus', himmelIstAus());
  document.body.prepend(himmel);

  // Im Hintergrund-Tab ruht der Himmel – das schont den Akku.
  const abgleichen = (): void => {
    himmel.classList.toggle('fh-paused', document.hidden);
  };
  document.addEventListener('visibilitychange', abgleichen);
  abgleichen();
}
