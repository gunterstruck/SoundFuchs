/**
 * DER SCHNELLCHECK-LAUF — geht es auch ohne Maschine?
 *
 * Der Auftraggeber hat entschieden: Wer ein Geräusch mitbringt und noch keine
 * Maschine hat, bekommt eine von der App. Gemessen wird deshalb nicht, ob ein
 * Knopf da ist, sondern ob am Ende
 *
 *   1. ein Standort in der Ablage steht, den man WIEDERFINDET,
 *   2. eine Maschine darin, die nach der Datei heißt,
 *   3. der mitgebrachte Ton wirklich im Analyseblatt liegt,
 *   4. und die Startseite die Maschine nach einem Neustart zeigt — sie ist seit
 *      2.1 der Weg zurück; Karte und Standortliste stehen dort nicht mehr.
 *
 * Punkt 4 ist der wichtigste. Ohne ihn legte der Schnellcheck etwas an, das
 * niemand je wiedersieht — das Gegenteil von „heute filmen und in vier Wochen
 * vergleichen".
 *
 * Ausgeführt gegen `dist/` — also vorher `npm run build`.
 *
 *   npm run schnellcheck
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { insCockpit, oeffneMaschine } from './startweg.mjs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  /**
   * Playwright ist exakt im Lockfile gepinnt. Fehlt das Paket trotzdem, ist
   * die Arbeitskopie nicht vollständig installiert; der Browser selbst wird
   * separat mit `playwright install chromium` bereitgestellt.
   */
  console.error('Playwright fehlt. Bitte zuerst `npm ci` ausführen.');
  process.exit(1);
}
/**
 * Die Prüfdatei — mit einem Namen, der etwas zu tun gibt.
 *
 * `Motor_2.5 Liter.wav`: Unterstrich (wird ein Leerzeichen), ein Punkt mitten
 * im Namen (ist KEINE Endung) und eine echte Endung am Schluss. Ein Name wie
 * `ton.wav` hätte nichts gemessen.
 */
function schreibePruefton(pfad) {
  const rate = 16000;
  const sekunden = 12;
  const bilder = rate * sekunden;
  const daten = Buffer.alloc(bilder * 2);
  let keim = 4711;
  const wuerfel = () => {
    keim = (keim * 1103515245 + 12345) & 0x7fffffff;
    return keim / 0x3fffffff - 1;
  };
  for (let i = 0; i < bilder; i += 1) {
    const t = i / rate;
    const wert = 0.55 * Math.sin(2 * Math.PI * 190 * t) + 0.45 * wuerfel();
    daten.writeInt16LE(Math.round(0.25 * 32767 * wert), i * 2);
  }
  const kopf = Buffer.alloc(44);
  kopf.write('RIFF', 0);
  kopf.writeUInt32LE(36 + daten.length, 4);
  kopf.write('WAVEfmt ', 8);
  kopf.writeUInt32LE(16, 16);
  kopf.writeUInt16LE(1, 20);
  kopf.writeUInt16LE(1, 22);
  kopf.writeUInt32LE(rate, 24);
  kopf.writeUInt32LE(rate * 2, 28);
  kopf.writeUInt16LE(2, 32);
  kopf.writeUInt16LE(16, 34);
  kopf.write('data', 36);
  kopf.writeUInt32LE(daten.length, 40);
  writeFileSync(pfad, Buffer.concat([kopf, daten]));
}

const arbeitsordner = mkdtempSync(join(tmpdir(), 'schnellcheck-'));
const WAV = join(arbeitsordner, 'Motor_2.5 Liter.wav');
const ERWARTETER_NAME = 'Motor 2.5 Liter';
schreibePruefton(WAV);

const befunde = [];
const pruefe = (bedingung, text) => {
  console.log(`${bedingung ? '✓' : '✗'} ${text}`);
  if (!bedingung) befunde.push(text);
};

const port = await new Promise((res) => {
  const s = createServer();
  s.listen(0, () => {
    const { port } = s.address();
    s.close(() => res(port));
  });
});
const vorschau = spawn(
  'npx',
  ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' }
);
await new Promise((r) => setTimeout(r, 4000));

const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHROMIUM_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
    : {}),
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});

try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'de-DE',
  });
  const page = await ctx.newPage();
  const seitenfehler = [];
  page.on('pageerror', (e) => seitenfehler.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' });
  await insCockpit(page);

  /** Was in der Ablage steht — gelesen aus der Datenbank der Seite selbst. */
  const ablage = () =>
    page.evaluate(
      () =>
        new Promise((fertig) => {
          const anfrage = indexedDB.open('zanobot-db');
          anfrage.onerror = () => fertig({ ok: false });
          anfrage.onsuccess = () => {
            const db = anfrage.result;
            const tx = db.transaction(['customers', 'machines'], 'readonly');
            const k = tx.objectStore('customers').getAll();
            const m = tx.objectStore('machines').getAll();
            tx.oncomplete = () => {
              const standort = (k.result ?? []).find((x) => x.id === 'SF-SCHNELLCHECK');
              fertig({
                ok: true,
                standorte: (k.result ?? []).length,
                standort: standort
                  ? { name: standort.name, geo: standort.geo, plz: standort.plz }
                  : null,
                maschinen: (m.result ?? [])
                  .filter((x) => x.customerId === 'SF-SCHNELLCHECK')
                  .map((x) => x.name),
              });
            };
            tx.onerror = () => fertig({ ok: false });
          };
        })
    );

  /**
   * HIER STANDEN BIS ZUM 28.12.2026 DER REITER „STANDORTE", DER FILTER UND DIE
   * ZWEI FUCHSKNÖPFE ÜBER DER KARTE.
   *
   * SoundFuchs 2.1 hat die Karte samt Seitenleiste von der Startseite genommen;
   * alle drei haben dort keinen Ort mehr. Ihre Aufgabe haben die Kacheln
   * „Import" und „Erkennen" im Cockpit übernommen — und genau die werden hier
   * mit denselben Fragen gemessen: groß genug, unverdeckt, eindeutig benannt,
   * und ein Tipp bewirkt etwas.
   */
  console.log('\n=== Die Kacheln auf der Startseite ===');
  /** Eine Kachel ins Bild holen und nachsehen, ob sie anfassbar ist. */
  const kachel = async (id) => {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded({ timeout: 8000 });
    return page.evaluate((id) => {
      const b = document.getElementById(id);
      const k = b.getBoundingClientRect();
      const mitte = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2);
      return {
        text: b.textContent.replace(/\s+/g, ' ').trim(),
        hoch: Math.round(k.height),
        breit: Math.round(k.width),
        imBild: k.top >= 0 && k.bottom <= window.innerHeight && k.right <= window.innerWidth,
        // Nicht nur das Rechteck zählt, sondern was an seiner Mitte liegt: Ein
        // Knopf unter etwas anderem ist ein Knopf, den es nicht gibt.
        frei: Boolean(mitte && (mitte === b || b.contains(mitte))),
      };
    }, id);
  };
  for (const [id, name] of [
    ['sf-tool-import', /datei/i],
    ['sf-tool-detect', /erkennen/i],
  ]) {
    const k = await kachel(id);
    console.log(`  ${id.padEnd(24)}  ${k.text} (${k.breit}×${k.hoch} px)`);
    pruefe(name.test(k.text), `die Kachel „${k.text}" sagt, was sie tut (${name.source})`);
    pruefe(k.hoch >= 44 && k.breit >= 44, `„${k.text}" ist mindestens 44 px groß`);
    pruefe(k.imBild, `„${k.text}" lässt sich vollständig ins Bild holen`);
    pruefe(k.frei, `„${k.text}" ist an ihrer Mitte nicht verdeckt`);
  }

  /**
   * Der frühere Knopf „In der Nähe" tat gar nichts. Deshalb reicht es hier
   * nicht, die Beschriftung zu sehen: Ein Tipp muss bis zum vorhandenen
   * Erkennungsablauf gelangen. Ohne Maschine ist dessen ehrlicher erster
   * Ausgang „Normalzustand fehlt" — ohne Mikrofonabfrage und damit stabil im
   * Browserwächter.
   */
  await page.locator('#sf-tool-detect').click({ timeout: 8000 });
  await page
    .waitForSelector('.unified-flow-modal', { state: 'visible', timeout: 8000 })
    .catch(() => {});
  const erkennen = await page.evaluate(() => {
    const dialog = document.querySelector('.unified-flow-modal');
    return {
      offen: Boolean(dialog),
      titel: dialog?.querySelector('h3')?.textContent?.trim() ?? '',
      ausgang: dialog?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
  });
  console.log(`  Maschine erkennen         ${erkennen.titel || 'OHNE REAKTION'}`);
  pruefe(erkennen.offen, '„Maschine erkennen" reagiert auf einen Tipp nicht');
  pruefe(
    /Normalzustand/.test(erkennen.ausgang),
    `ohne angelernte Maschinen erklärt der Erkennungsweg den nächsten Schritt nicht — „${erkennen.ausgang}"`
  );
  await page
    .locator('.unified-flow-cancel')
    .click({ timeout: 6000 })
    .catch(() => {});
  await page.waitForTimeout(500);
  pruefe(
    !(await page
      .locator('.unified-flow-modal')
      .isVisible()
      .catch(() => false)),
    'der Erkennungsdialog lässt sich nicht abbrechen'
  );

  // ── 3. Eine Datei ohne Maschine ─────────────────────────────────────────
  console.log(`\n=== Ein Geräusch ohne Maschine (${WAV.split('/').pop()}) ===`);
  const vorher = await ablage();
  console.log(
    `  vorher                    ${vorher.standorte} Standorte · Sammelstandort ${vorher.standort ? 'da' : 'nein'}`
  );

  const wahl = page.waitForEvent('filechooser');
  await page
    .locator('#sf-tool-import')
    .click({ timeout: 8000 })
    .catch(() => {});
  (await wahl).setFiles(WAV).catch(() => {});
  await page
    .waitForFunction(() => Boolean(document.querySelector('.mitbringen-nehmen')), null, {
      timeout: 30000,
    })
    .catch(() => {});
  const vorschauDa = await page.evaluate(() =>
    Boolean(document.querySelector('.mitbringen-nehmen'))
  );
  pruefe(vorschauDa, 'die Vorschau kam nicht zustande');

  /**
   * Solange nichts gewählt ist, entsteht auch nichts.
   *
   * Wer den Dialog wieder zumacht, soll keinen Standort und keine Maschine
   * hinterlassen. Gemessen VOR dem Übernehmen — nachher wäre es zu spät.
   */
  const beimAnsehen = await ablage();
  pruefe(
    beimAnsehen.standorte === vorher.standorte,
    'schon das Ansehen einer Datei hat einen Standort angelegt'
  );

  await page
    .locator('.mitbringen-nehmen')
    .click({ timeout: 8000 })
    .catch(() => {});
  await page.waitForTimeout(4000);

  const nachher = await ablage();
  const sicht = await page.evaluate(() => ({
    ebene: document.body.className.match(/tiefe-\w+/g)?.join(' ') ?? '(keine)',
    titel: document.querySelector('.maschine-titelzeile h2')?.textContent?.trim() ?? '',
    blattOffen: document.body.classList.contains('sheet-open'),
    reiter: document.querySelector('.tab-button.active')?.textContent?.trim() ?? '',
    leerzustand: document.querySelectorAll('#tab-zweid .blatt-leer').length,
    bild: (() => {
      const c = document.querySelector('#tab-zweid .klangbild-flach');
      return Boolean(c && c.width > 0 && c.height > 0);
    })(),
    normalKnopf: document.querySelectorAll('.maschine-mitbringen').length,
    erstlauf: document.body.classList.contains('zb-first-run'),
  }));
  console.log(
    `  Standort                  ${nachher.standort ? `„${nachher.standort.name}" · geo ${nachher.standort.geo}` : 'KEINER'}`
  );
  console.log(`  Maschinen darin           ${nachher.maschinen.join(' · ') || '(keine)'}`);
  console.log(`  Ebene                     ${sicht.ebene} · ${sicht.titel || '(kein Titel)'}`);
  console.log(`  Blatt                     ${sicht.blattOffen ? 'offen' : 'ZU'} · ${sicht.reiter}`);
  console.log(`  Klangbild                 ${sicht.bild ? 'gemalt' : 'LEER'}`);

  console.log(`  Erstlauf-Zustand          ${sicht.erstlauf ? 'STEHT NOCH' : 'aufgehoben'}`);

  pruefe(Boolean(nachher.standort), 'der Schnellcheck hat keinen Standort angelegt');
  /**
   * Nach der ersten Maschine ist es kein Erstlauf mehr.
   *
   * Gemeldet am 24.08.2026: `body.zb-first-run` blieb nach dem Schnellcheck
   * stehen. Die Startseite zeigte weiter die Anleitung für die erste
   * Maschine — mit einer angelegten Maschine in der Ablage.
   *
   * Der Grund lag im Weg: Die Klasse wurde an zwei Stellen geführt, und beide
   * hängen an der Startseite. Der Schnellcheck geht an ihr vorbei.
   */
  pruefe(
    !sicht.erstlauf,
    'nach dem Schnellcheck steht der Erstlauf-Zustand noch — die App zeigt die Anleitung für eine Maschine, die es gibt'
  );
  /**
   * Ohne Postleitzahl — und das ist Absicht.
   *
   * Wo gefilmt wurde, weiß die App nicht. Eine erfundene Postleitzahl wäre ein
   * Punkt auf der Karte, der nicht stimmt. `geo: 'none'` hält genau das fest.
   */
  pruefe(
    nachher.standort?.geo === 'none',
    `der Sammelstandort behauptet eine Position (geo: ${nachher.standort?.geo})`
  );
  pruefe(
    nachher.maschinen.length === 1,
    `es entstanden ${nachher.maschinen.length} Maschinen statt genau einer`
  );
  pruefe(
    nachher.maschinen[0] === ERWARTETER_NAME,
    `die Maschine heißt „${nachher.maschinen[0]}" statt „${ERWARTETER_NAME}" — der Dateiname ging verloren`
  );
  pruefe(
    /tiefe-maschine/.test(sicht.ebene),
    'die Maschinenebene ging nach dem Übernehmen nicht auf'
  );
  pruefe(
    sicht.titel === ERWARTETER_NAME,
    `oben steht „${sicht.titel}" statt der frisch angelegten Maschine`
  );
  pruefe(sicht.blattOffen, 'das Analyseblatt geht nach dem Übernehmen nicht auf');
  /**
   * Der eigentliche Beweis: Der Ton hat den Umzug überlebt.
   *
   * Zwischen Dateiwahl und Blatt liegt eine frisch angelegte Maschine und ein
   * vollständiges Neuzeichnen der Ebene — und das beginnt mit
   * `analyseblattFuellen(null)`. Ein Ton, der dabei verlorengeht, hinterlässt
   * genau diesen Leerzustand.
   */
  pruefe(sicht.leerzustand === 0, 'der 2D-Reiter zeigt seinen Leerzustand — der Ton ging verloren');
  pruefe(sicht.bild, 'das Klangbild des mitgebrachten Tons ist leer');
  pruefe(
    sicht.normalKnopf > 0,
    'auf der frischen Maschine fehlt der Weg zu einem weiteren Geräusch'
  );

  // ── 4. Und der Weg zurück ───────────────────────────────────────────────
  console.log('\n=== Der Weg zurück in vier Wochen ===');
  await page.evaluate(() => {
    document
      .querySelector('.tiefe-zurueck')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await page.waitForTimeout(1200);
  // Bis zur Startseite zurück — von der Maschine über den Standort.
  for (let i = 0; i < 3; i += 1) {
    if (await page.evaluate(() => !document.body.className.match(/tiefe-\w+/))) break;
    await page.evaluate(() => {
      document
        .querySelector('.tiefe-zurueck')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.waitForTimeout(1200);
  }
  const geschlossen = await page.evaluate(() => !document.body.classList.contains('tiefe-offen'));
  pruefe(geschlossen, 'der Rückweg endet auf der Startseite');

  /**
   * Das ist die Zusage des ganzen Schnitts.
   *
   * Vier Wochen später ist die App neu gestartet. Steht die Maschine dann nicht
   * auf der Startseite, hat der Schnellcheck etwas angelegt, das niemand je
   * wiedersieht — und „in vier Wochen vergleichen" wäre eine leere Zusage.
   */
  await page.reload({ waitUntil: 'domcontentloaded' });
  await insCockpit(page);
  const zeilen = await page.evaluate(() =>
    [...document.querySelectorAll('.sf-machine-row')].map((z) => ({
      text: z.textContent.replace(/\s+/g, ' ').trim(),
      hoch: Math.round(z.getBoundingClientRect().height),
    }))
  );
  const treffer = zeilen.find((z) => z.text.includes(ERWARTETER_NAME));
  console.log(`  Zeile auf der Startseite  ${treffer?.text ?? 'NICHT GEFUNDEN'}`);
  pruefe(Boolean(treffer), 'die Maschine des Schnellchecks steht nach dem Neustart da');
  pruefe((treffer?.hoch ?? 0) >= 44, `ihre Zeile ist mindestens 44 px hoch (${treffer?.hoch})`);

  // Und ein Tipp führt wirklich hinein.
  await oeffneMaschine(page, ERWARTETER_NAME);
  await page.locator('.tiefe-zurueck').first().click({ timeout: 8000 });
  await page.waitForTimeout(2000);
  const drin = await page.evaluate(() => ({
    ebene: document.body.className.match(/tiefe-\w+/g)?.join(' ') ?? '(Startseite)',
    maschinen: [...document.querySelectorAll('.standort-maschine')]
      .filter((b) => getComputedStyle(b).display !== 'none')
      .map((b) => b.textContent.replace(/\s+/g, ' ').trim()),
  }));
  console.log(`  eine Stufe zurück         ${drin.ebene}`);
  console.log(`  Maschinen dort            ${drin.maschinen.join(' · ') || '(keine)'}`);
  /**
   * Die Standortebene heißt „tiefe-offen" — und sonst nichts.
   *
   * Der erste Versuch suchte nach `tiefe-standort` und meldete „führt
   * nirgendwohin", während die Maschinen dieses Standorts längst danebenstanden.
   * Die Tiefe trägt eine Klasse je Unterebene (`tiefe-maschine`, `tiefe-arbeit`,
   * `tiefe-bestand`); der Standort ist die Ebene OHNE Zusatz. Ein Wächter, der
   * eine Klasse erfindet, misst seine eigene Erfindung.
   */
  pruefe(
    drin.ebene === 'tiefe-offen',
    `der Rückweg aus der Maschine führte nach „${drin.ebene}" statt auf die Standortebene`
  );
  pruefe(
    drin.maschinen.some((x) => x.includes(ERWARTETER_NAME)),
    'im Standort steht die Maschine des Schnellchecks nicht'
  );

  console.log(`\nSeitenfehler                ${seitenfehler.length}`);
  pruefe(seitenfehler.length === 0, `Seitenfehler: ${seitenfehler.slice(0, 2).join(' | ')}`);
  await ctx.close();
} finally {
  await browser.close();
  vorschau.kill();
}

console.log(befunde.length ? `\n${befunde.length} Befunde.` : '\nDer Schnellcheck trägt.');
process.exit(befunde.length ? 1 : 0);
