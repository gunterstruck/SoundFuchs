/**
 * Einstieg über einen Link: `…/#weg` öffnet „Der Weg“ statt der Hauptseite.
 *
 * Gedacht für die Homepage: Wer von dort kommt, soll zuerst die Erklärung
 * sehen. Der Anker verschwindet sofort aus der Adresse. Neu laden, merken und
 * installieren führen damit wieder zur gewohnten Startansicht.
 */
export const WEG_ANKER = '#weg';

export function wegAusAdresse(
  ort: Pick<Location, 'hash' | 'pathname' | 'search'> = window.location
): boolean {
  if (ort.hash !== WEG_ANKER) return false;
  window.history.replaceState(null, '', ort.pathname + ort.search);
  return true;
}
