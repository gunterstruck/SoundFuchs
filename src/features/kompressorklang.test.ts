import { describe, expect, it } from 'vitest';
import { kompressorklang, type Kompressorzustand } from './kompressorklang.js';
import { DEFAULT_DSP_CONFIG, extractFeatures } from '@core/dsp/features.js';
import { buildSpectrogramMatrix } from '@core/dsp/spectrogram.js';
import { GmiaEngine } from '@core/ml/engine/GmiaEngine.js';
import type { GMIAModel } from '@data/types.js';
import { AEHNLICH_AB } from '../stamm/maschine/zustand.js';

const RATE = 48_000;
const DAUER = 4.2;

/** Minimaler AudioBuffer-Ersatz — vitest läuft ohne Web Audio. */
function puffer(zustand: Kompressorzustand): AudioBuffer {
  const samples = kompressorklang(zustand, RATE, DAUER);
  return {
    sampleRate: RATE,
    length: samples.length,
    duration: DAUER,
    numberOfChannels: 1,
    getChannelData: () => samples,
  } as unknown as AudioBuffer;
}

const normal = puffer('normal');
const veraendert = puffer('veraendert');
// Einmal rechnen, in allen Prüfungen verwenden – das hält den Test schnell.
const merkmaleNormal = extractFeatures(normal);
const merkmaleVeraendert = extractFeatures(veraendert);

function werte(): { normal: number; veraendert: number } {
  const engine = new GmiaEngine();
  const modell = engine.train(
    {
      trainingData: {
        featureVectors: merkmaleNormal.map((f) => f.features),
        machineId: 'm',
        recordingId: 'r',
        numSamples: merkmaleNormal.length,
        config: { ...DEFAULT_DSP_CONFIG },
      },
      sampleRate: RATE,
    },
    'm'
  ) as GMIAModel;
  // Jeder vierte Abschnitt genügt für den Mittelwert.
  const mittel = (merkmale: typeof merkmaleNormal): number => {
    const einzeln = merkmale
      .filter((_, i) => i % 4 === 0)
      .map((feature) => engine.classify([modell], { feature, sampleRate: RATE }).healthScore);
    return einzeln.reduce((summe, w) => summe + w, 0) / einzeln.length;
  };
  return { normal: mittel(merkmaleNormal), veraendert: mittel(merkmaleVeraendert) };
}

describe('Kompressorklang der Vorführung', () => {
  it('ist jedes Mal derselbe und übersteuert nie', () => {
    const a = kompressorklang('normal', RATE, 1);
    expect(kompressorklang('normal', RATE, 1)).toEqual(a);
    for (const p of [normal, veraendert]) {
      const daten = p.getChannelData(0);
      let spitze = 0;
      for (const x of daten) spitze = Math.max(spitze, Math.abs(x));
      expect(spitze).toBeGreaterThan(0.3);
      expect(spitze).toBeLessThan(1);
    }
  });

  it('füllt das Klangbild von tief bis hoch statt nur drei Linien zu zeigen', () => {
    const matrix = buildSpectrogramMatrix(merkmaleNormal, DEFAULT_DSP_CONFIG.hopSize)!;
    const mittel = Array.from({ length: matrix.cols }, (_, c) => {
      let summe = 0;
      for (let r = 0; r < matrix.rows; r++) summe += matrix.values[r * matrix.cols + c];
      return summe / matrix.rows;
    });
    const belegt = mittel.filter((v) => v > 0.15).length / matrix.cols;
    expect(belegt).toBeGreaterThan(0.8);
    // Voll heißt nicht flach: Ohne Gipfel und Täler wäre es nur Rauschen.
    expect(Math.max(...mittel) - Math.min(...mittel)).toBeGreaterThan(0.35);
  });

  it('wird unverändert wiedererkannt und verändert als Abweichung gemeldet', () => {
    const ergebnis = werte();
    expect(ergebnis.normal).toBeGreaterThan(90);
    expect(ergebnis.veraendert).toBeLessThan(AEHNLICH_AB - 5);
    // Dieselbe Maschine an einem anderen Tag, nicht eine völlig andere.
    expect(ergebnis.veraendert).toBeGreaterThan(30);
  });
});
