/**
 * DER WEG IN DIE APP — einmal beschrieben, von allen Läufen benutzt.
 *
 * Bis zum 28.12.2026 ging jeder Lauf für sich über die Landkarte hinein:
 * Stapel antippen, Marker antippen, Popup, Standort, Maschine. SoundFuchs 2.1
 * („Maschine zuerst") hat die Karte und die Beispieldaten von der Startseite
 * genommen. Fünf Läufe standen danach vor einer leeren Seite und meldeten
 * Fehler in Funktionen, die sie nie erreicht hatten.
 *
 * Deshalb steht der Weg jetzt hier und nur hier. Ändert sich die Startseite
 * wieder, ist es eine Stelle und nicht fünf.
 *
 * Getippt wird mit echten Klicks ohne `force` und ohne verschluckte Fehler:
 * Ist die Zeile verdeckt oder nicht da, bricht der Lauf HIER ab und sagt es —
 * nicht drei Schritte später mit einem Befund über etwas ganz anderes.
 */

/** Warten, bis die Startseite wirklich gezeichnet ist — nicht auf die Uhr. */
export async function warteAufStartseite(page) {
  await page.locator('#sf-home-inner > *').first().waitFor({ state: 'visible', timeout: 30000 });
}

/**
 * Ins Cockpit, falls „Der Weg" begrüßt.
 *
 * Beim allerersten Besuch ohne Maschinen steht dort die Einführung. Der Knopf
 * in der Kopfleiste ist der Weg, den auch ein Mensch nimmt.
 */
export async function insCockpit(page) {
  await warteAufStartseite(page);
  if ((await page.locator('#sf-add-machine').count()) === 0)
    await page.locator('#btn-toggle-weg').click();
  await page.locator('#sf-add-machine').waitFor({ state: 'visible', timeout: 15000 });
}

/** Eine Maschine anlegen, so wie es die Startseite anbietet: Name, speichern. */
export async function maschineAnlegen(page, name) {
  await insCockpit(page);
  await page.locator('#sf-add-machine').click();
  await page.locator('#sf-new-name').fill(name);
  await page.locator('#sf-new-only-save').click();
  await page
    .locator('.sf-machine-row', { hasText: name })
    .waitFor({ state: 'visible', timeout: 15000 });
}

/**
 * Einen Standort mit gleichartigen Maschinen in die Ablage legen.
 *
 * Das Formular der Startseite legt einzelne Maschinen an, keine Reihen. Wer
 * eine Reihe hat, hat sie aus einer Sicherung oder aus der Zeit vor 2.1 — und
 * genau dieser Bestand liegt hier: echte Datensätze ohne `demo`, denn
 * Vorführmaschinen zeigt die Startseite mit Absicht nicht.
 *
 * Danach wird neu geladen: Die Startseite liest ihre Liste beim Start.
 */
export async function standortEinlegen(page, { standort, flotte, maschinen }) {
  await warteAufStartseite(page);
  await page.evaluate(
    async ({ standort, flotte, maschinen }) => {
      const db = await new Promise((r, j) => {
        const x = indexedDB.open('zanobot-db');
        x.onsuccess = () => r(x.result);
        x.onerror = () => j(x.error);
      });
      await new Promise((r, j) => {
        const tx = db.transaction(['customers', 'machines'], 'readwrite');
        tx.objectStore('customers').put({
          id: 'LAUF-STANDORT',
          name: standort,
          plz: '45136',
          ort: 'Essen',
          geo: 'none',
          createdAt: Date.now(),
        });
        maschinen.forEach((name, i) =>
          tx.objectStore('machines').put({
            id: `LAUF-${i + 1}`,
            name,
            customerId: 'LAUF-STANDORT',
            fleetGroup: flotte,
            createdAt: Date.now() - i * 1000,
            referenceModels: [],
          })
        );
        tx.oncomplete = () => r();
        tx.onerror = () => j(tx.error);
      });
      db.close();
    },
    { standort, flotte, maschinen }
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.sf-machine-row').first().waitFor({ state: 'visible', timeout: 30000 });
}

/** Startseite → Maschinenzeile → Maschinenseite. */
export async function oeffneMaschine(page, name) {
  await insCockpit(page);
  await page.locator('.sf-machine-row', { hasText: name }).first().click({ timeout: 15000 });
  await page.waitForFunction(
    (n) => document.querySelector('.maschine-kopf h2')?.textContent?.trim() === n,
    name,
    { timeout: 20000 }
  );
}

/**
 * Startseite → Maschine → eine Stufe zurück → ihr Standort.
 *
 * Einen eigenen Eingang für Standorte hat die Startseite nicht mehr; der
 * Rückweg aus einer Maschine ist der, den es gibt.
 */
export async function zumStandort(page, maschine) {
  await oeffneMaschine(page, maschine);
  await page.locator('.tiefe-zurueck').first().click({ timeout: 15000 });
  await page.locator('.standort-maschine').first().waitFor({ state: 'visible', timeout: 20000 });
}
