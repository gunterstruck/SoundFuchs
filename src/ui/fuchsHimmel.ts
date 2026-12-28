/**
 * Fuchs-Himmel – der gemeinsame, ruhige Hintergrund der Fuchs-Familie.
 *
 * Sternennacht: Sterne, Funkeln, seltene Sternschnuppen, wandernde Lichtpunkte.
 * Pastell-Tag: ein paar zarte Luftballons.
 *
 * Er liegt genau einmal hinter der ganzen App. Startseite und Maschinenseiten
 * sind durchsichtig und zeigen denselben Himmel; dadurch bleibt der Stil beim
 * Scrollen und beim Wechsel der Seiten durchgehend. Die Gestaltung steht
 * vollständig in `styles/fuchs-himmel.css`.
 */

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
  document.body.prepend(himmel);

  // Im Hintergrund-Tab ruht der Himmel – das schont den Akku.
  const abgleichen = (): void => {
    himmel.classList.toggle('fh-paused', document.hidden);
  };
  document.addEventListener('visibilitychange', abgleichen);
  abgleichen();
}
