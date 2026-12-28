/**
 * Der Klang der Vorführmaschine: ein laufender Kolbenkompressor.
 *
 * Bis Version 2.2 bestand das Hörbeispiel aus drei Sinustönen. Das Klangbild
 * zeigte drei Striche, das Gebirge drei Zäune – niemand erkannte darin eine
 * Maschine. Ein Kompressor füllt dagegen den ganzen Bereich, weil in ihm viele
 * Quellen zugleich arbeiten. Genau die werden hier nachgebaut:
 *
 *  - Kurbelwelle: Grundton der Drehzahl mit vielen Obertönen,
 *  - Motor: Netzbrummen bei 100 Hz und Vielfachen, das Lüfterrad und das helle
 *    Singen der Läufernuten mit seinen Nachbartönen im Abstand von 100 Hz,
 *  - Ventile: bei jedem Hub kurze Schläge, die das Gehäuse nachklingen lassen,
 *  - Luft: Ansaugen und Ausstoßen als Rauschen im Takt der Hübe.
 *
 * Die Klänge sind gerechnet, keine Aufnahme: kein Lizenzthema, keine Tondatei
 * im Paket, und der Hinweis „Synthetische Töne" bleibt wahr. Der Zufall ist
 * gesät, damit jede Vorführung und jede Prüfung denselben Klang bekommt.
 */

export type Kompressorzustand = 'normal' | 'veraendert';

const DREHZAHL_HZ = 24.4; // rund 1460 Umdrehungen je Minute
const UMDREHUNG_PUNKTE = 4096;
const OBERTOENE = 64;

/** Resonanzen des Gehäuses: Frequenz, Güte, Stärke. */
const VENTILKLANG: ReadonlyArray<readonly [number, number, number]> = [
  [410, 9, 0.9],
  [870, 14, 0.75],
  [1480, 18, 0.62],
  [2350, 22, 0.55],
  [3720, 26, 0.42],
  [5600, 28, 0.3],
  [8300, 30, 0.2],
  [11800, 30, 0.12],
];

/** Kleiner gesäter Zufallsgenerator (mulberry32), Werte in [0, 1). */
function zufall(saat: number): () => number {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bandpass mit Spitzenverstärkung 1; dient als Rauschfarbe und als Resonanz. */
function bandpass(frequenz: number, guete: number, rate: number): (x: number) => number {
  const w = (2 * Math.PI * frequenz) / rate;
  const alpha = Math.sin(w) / (2 * guete);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/**
 * Eine Kurbelwellenumdrehung als Tabelle. Alle Obertöne einmal zu rechnen und
 * danach nur noch abzulesen, hält die Vorführung auch auf alten Handys flott.
 */
function umdrehung(wuerfel: () => number): Float32Array {
  const tabelle = new Float32Array(UMDREHUNG_PUNKTE);
  for (let n = 1; n <= OBERTOENE; n++) {
    const hz = n * DREHZAHL_HZ;
    // Zwei Zylinder: gerade Ordnungen (die Hübe) tragen deutlich mehr.
    const ordnung = n % 2 === 0 ? 1 : 0.4;
    // Kessel und Gehäuse heben einzelne Bereiche an.
    const koerper =
      0.35 +
      1.1 * Math.exp(-(((hz - 98) / 55) ** 2)) +
      0.8 * Math.exp(-(((hz - 290) / 80) ** 2)) +
      0.6 * Math.exp(-(((hz - 690) / 130) ** 2));
    const staerke = (ordnung * koerper * (0.6 + 0.8 * wuerfel())) / Math.pow(n, 0.62);
    const versatz = 2 * Math.PI * wuerfel();
    for (let i = 0; i < UMDREHUNG_PUNKTE; i++) {
      tabelle[i] += staerke * Math.sin((2 * Math.PI * n * i) / UMDREHUNG_PUNKTE + versatz);
    }
  }
  return tabelle;
}

/**
 * Rechnet den Kompressorklang.
 *
 * `veraendert` ist dieselbe Maschine an einem anderen Tag: Der Grundklang
 * bleibt, hinzu kommen ein Zischen im Takt der Hübe, ein wandernder Pfeifton
 * und ein Klopfen bei jeder zweiten Umdrehung. So zeigt die Unterschiedsansicht
 * wirklich nur das Neue und nicht zwei verschiedene Maschinen.
 */
export function kompressorklang(
  zustand: Kompressorzustand,
  rate: number,
  dauer: number
): Float32Array {
  const laenge = Math.round(rate * dauer);
  const klang = new Float32Array(laenge);
  const veraendert = zustand === 'veraendert';
  // Der Bau der Maschine ist in beiden Fällen gleich, nur der Moment nicht.
  const tabelle = umdrehung(zufall(1897));
  const wuerfel = zufall(veraendert ? 4711 : 815);

  const ventile = VENTILKLANG.map(([hz, guete, staerke]) => ({
    filter: bandpass(hz, guete, rate),
    staerke: staerke * guete,
  }));
  const ansaugen = bandpass(620, 0.7, rate);
  const ausstoss = bandpass(2600, 0.6, rate);
  const stroemung = bandpass(7200, 0.5, rate);
  const zischen = bandpass(6100, 1.6, rate);
  const klopfen = bandpass(540, 7, rate);

  // Gehäuse und Handymikrofon schlucken Höhen; ohne das klänge es nach Radio.
  const daempfung = 1 - Math.exp((-2 * Math.PI * 4200) / rate);
  let gedaempft = 0;

  let phase = 0;
  let naechsterHub = 0.25;
  let hubZahl = 0;
  let pfeifPhase = 0;

  for (let i = 0; i < laenge; i++) {
    const zeit = i / rate;
    // Last und Druck schwanken langsam. Ohne diese Bewegung wäre das Gebirge
    // über die Zeit ein gleichförmiges Wellblech.
    const last =
      1 +
      0.16 * Math.sin(2 * Math.PI * 0.41 * zeit) +
      0.09 * Math.sin(2 * Math.PI * 1.13 * zeit + 1);
    const druck = 1 + 0.3 * Math.sin(2 * Math.PI * 0.67 * zeit + 2.1);
    phase += (DREHZAHL_HZ * (1 + 0.004 * Math.sin(2 * Math.PI * 0.53 * zeit))) / rate;

    const ort = (phase % 1) * UMDREHUNG_PUNKTE;
    const links = Math.floor(ort) % UMDREHUNG_PUNKTE;
    const rechts = (links + 1) % UMDREHUNG_PUNKTE;
    const welle = tabelle[links] + (tabelle[rechts] - tabelle[links]) * (ort - Math.floor(ort));

    const netz = 2 * Math.PI * 50 * zeit;
    const motor =
      0.5 * Math.sin(2 * netz) + 0.22 * Math.sin(4 * netz + 0.7) + 0.12 * Math.sin(12 * netz + 1.9);
    const luefter =
      0.16 * Math.sin(2 * Math.PI * 9 * phase) + 0.08 * Math.sin(2 * Math.PI * 18 * phase + 0.6);

    const nut = 2 * Math.PI * 36 * phase;
    const nuten =
      (0.2 * Math.sin(nut) +
        0.1 * Math.sin(nut + 2 * netz) +
        0.1 * Math.sin(nut - 2 * netz) +
        0.17 * Math.sin(2 * nut + 0.4) +
        0.07 * Math.sin(2 * nut + 2 * netz) +
        0.08 * Math.sin(3 * nut + 1.2) +
        0.05 * Math.sin(5 * nut + 0.3)) *
      last;

    // Vier Ventilbewegungen je Umdrehung, nie exakt gleich stark oder pünktlich.
    let schlag = 0;
    let klopfer = 0;
    if (phase >= naechsterHub) {
      const einlass = hubZahl % 2 === 0;
      schlag = (einlass ? 0.7 : 1.15) * (0.75 + 0.5 * wuerfel());
      if (hubZahl % 8 === 3) klopfer = 0.8 + 0.4 * wuerfel();
      hubZahl++;
      naechsterHub = (hubZahl + 1) * 0.25 + (wuerfel() - 0.5) * 0.02;
    }
    let ventil = 0;
    for (const v of ventile) ventil += v.staerke * v.filter(schlag);

    const rauschen = 2 * wuerfel() - 1;
    const hub = 0.5 + 0.5 * Math.sin(2 * Math.PI * 2 * phase);
    const luft =
      1.5 * ansaugen(rauschen) * (0.35 + 0.65 * hub) * last +
      0.8 * ausstoss(rauschen) * (0.45 + 0.55 * (1 - hub)) * druck +
      0.34 * stroemung(rauschen) * druck;

    const roh =
      0.2 * welle * last + 0.2 * motor + luefter + nuten + 1.7 * ventil * last + 0.17 * luft;
    gedaempft += daempfung * (roh - gedaempft);
    let summe = gedaempft;

    // Die Filter laufen immer mit, damit beide Fälle gleich viel Zufall ziehen.
    const zischt = zischen(rauschen) * (0.25 + 0.75 * hub * hub);
    const klopft = klopfen(klopfer);
    if (veraendert) {
      const pfeifHz = 3150 + 170 * Math.sin(2 * Math.PI * 0.37 * zeit);
      pfeifPhase += (2 * Math.PI * pfeifHz) / rate;
      const pfeifen = Math.sin(pfeifPhase) + 0.45 * Math.sin(2 * pfeifPhase);
      const schub = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.67 * zeit + 2.1);
      summe += 0.9 * zischt * schub + 1.2 * pfeifen * schub + 9 * klopft;
    }
    klang[i] = summe;
  }

  // Auf gleiche Lautheit bringen, Spitzen weich begrenzen, Ränder ausblenden.
  let quadrate = 0;
  for (let i = 0; i < laenge; i++) quadrate += klang[i] * klang[i];
  const pegel = 0.2 / Math.sqrt(quadrate / Math.max(1, laenge) || 1);
  for (let i = 0; i < laenge; i++) {
    const zeit = i / rate;
    const rand = Math.max(0, Math.min(1, zeit * 12, (dauer - zeit) * 12));
    klang[i] = 0.96 * rand * Math.tanh(klang[i] * pegel);
  }
  return klang;
}
