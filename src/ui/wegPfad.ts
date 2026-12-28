/**
 * SOUNDFUCHS „DER WEG“ – Lebendige Scroll- & Hör-Reise nach WanderFuchs-Vorbild.
 *
 * Eine geschwungene SVG-Linie verbindet die 5 Stationen (abwechselnd rechts/links
 * bis zum zentrierten Ziel). Beim Scrollen – oder automatisch mit Thorstens Stimme –
 * füllt sich die gegangene Strecke, die Marken leuchten auf, der kleine SoundFuchs
 * springt von Punkt zu Punkt und die schwebende Leiste unten zeigt live die aktuelle
 * Station plus den direkten Knopf zur Hauptanwendung.
 */

import { getLanguage, t } from '../i18n/index.js';
import { escapeHtml } from '@utils/sanitize.js';

export interface SoundFuchsWegOptions {
  scrollContainer: HTMLElement;
  host: HTMLElement;
  machineCount: number;
  playingStep: number | null;
  onOpenMain: () => void;
  onTryDemo: () => void;
  onToggleThorstenAll: () => void;
  onToggleThorstenStep: (step: number) => void;
  footerHtml: string;
}

export interface SoundFuchsWegHandle {
  syncSpeaking(step: number | null): void;
  jumpToStep(step: number): void;
  destroy(): void;
}

const FLAG_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3h1.6v1.2h12.2l-2.4 4.3 2.4 4.3H6.6V22z"/></svg>';

function speakBtnHtml(step: number, isGerman: boolean): string {
  if (!isGerman) return '';
  return `<button type="button" class="sf-step-speak" data-speak-step="${step}" aria-label="${escapeHtml(t('weg.speakStepAria', { step: String(step) }))}">🔊</button>`;
}

export function mountSoundFuchsWeg(opts: SoundFuchsWegOptions): SoundFuchsWegHandle {
  const isGerman = getLanguage() === 'de';
  const mainLabel =
    opts.machineCount === 0
      ? `＋ ${t('cockpit.createFirstMachine')}`
      : `▶ ${t('weg.toMainApp')}`;

  const thorstenHtml = isGerman
    ? `
      <div class="sf-thorsten-bar">
        <button type="button" class="sf-thorsten-btn" id="sf-thorsten-play">
          ${opts.playingStep !== null ? `⏹ ${escapeHtml(t('weg.thorstenStop'))}` : `🔊 ${escapeHtml(t('weg.thorstenPlay'))}`}
        </button>
        <span class="sf-thorsten-status" id="sf-thorsten-status">
          ${
            opts.playingStep !== null
              ? escapeHtml(t('weg.thorstenPlaying', { step: String(opts.playingStep) }))
              : escapeHtml(t('weg.thorstenHint'))
          }
        </span>
      </div>
    `
    : '';

  opts.host.innerHTML = `
    <div class="sf-weg-stage" id="sf-weg-stage">
      <section class="sf-weg-hero-card" id="sf-weg-hero">
        <p class="sf-eyebrow">${escapeHtml(t('weg.eyebrow'))}</p>
        <h1>${escapeHtml(t('weg.headline'))}</h1>
        <p class="sf-weg-hero-sub">${escapeHtml(t('weg.subline'))}</p>
        ${thorstenHtml}
        <div class="sf-weg-hero-actions">
          <button type="button" class="sf-weg-demo-pill" id="sf-weg-hero-demo">
            <span class="sf-play-dot" aria-hidden="true">▶</span>
            <span>${escapeHtml(t('weg.tryDemo'))}</span>
          </button>
        </div>
      </section>

      <div class="sf-weg-track" id="sf-weg-track">
        <svg class="sf-weg-linie" aria-hidden="true">
          <defs>
            <linearGradient id="sf-weg-verlauf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">
              <stop offset="0" class="sf-weg-farbe-a" />
              <stop offset="0.5" class="sf-weg-farbe-b" />
              <stop offset="1" class="sf-weg-farbe-c" />
            </linearGradient>
            <clipPath id="sf-weg-clip">
              <rect id="sf-weg-clip-rect" x="-60" y="-60" width="700" height="0" />
            </clipPath>
          </defs>
          <path class="sf-weg-rest" id="sf-weg-rest" />
          <g clip-path="url(#sf-weg-clip)">
            <path class="sf-weg-rand" id="sf-weg-rand" />
            <path class="sf-weg-gegangen" id="sf-weg-gegangen" />
          </g>
        </svg>

        <p class="sf-weg-intro">
          <strong>${escapeHtml(t('weg.introTitle'))}</strong>
          ${escapeHtml(t('weg.introSub'))}
        </p>

        <!-- Punkt 1 (rechts): Maschine benennen -->
        <section class="sf-punkt rechts" data-punkt="1">
          <span class="sf-marke" aria-hidden="true">1</span>
          <div class="sf-punkt-text">
            <div class="sf-punkt-dach-row">
              <p class="sf-punkt-dach">${escapeHtml(t('weg.pointLabel', { step: '1' }))}</p>
              ${speakBtnHtml(1, isGerman)}
            </div>
            <h2>${escapeHtml(t('weg.step1Title'))}</h2>
            <p>${escapeHtml(t('weg.step1Body'))}</p>
          </div>
          <div class="sf-station-card">
            <div class="sf-mini-machine-row">
              <span class="sf-mini-tag">NFC · QR</span>
              <div>
                <strong>${escapeHtml(t('weg.card1Name'))}</strong>
                <small>${escapeHtml(t('weg.card1Sub'))}</small>
              </div>
            </div>
            <div class="sf-mini-chips">
              <span class="sf-mini-chip">${escapeHtml(t('weg.card1Local'))}</span>
              <span class="sf-mini-chip">${escapeHtml(t('weg.card1Chip'))}</span>
            </div>
          </div>
        </section>

        <!-- Punkt 2 (links): Normalzustand aufnehmen -->
        <section class="sf-punkt links" data-punkt="2">
          <span class="sf-marke" aria-hidden="true">2</span>
          <div class="sf-punkt-text">
            <div class="sf-punkt-dach-row">
              <p class="sf-punkt-dach">${escapeHtml(t('weg.pointLabel', { step: '2' }))}</p>
              ${speakBtnHtml(2, isGerman)}
            </div>
            <h2>${escapeHtml(t('weg.step2Title'))}</h2>
            <p>${escapeHtml(t('weg.step2Body'))}</p>
          </div>
          <div class="sf-station-card">
            <div class="sf-mini-head">
              <span class="sf-mini-badge">🎙 ${escapeHtml(t('weg.card2Badge'))}</span>
              <span class="sf-mini-chip">GMIA</span>
            </div>
            <div class="sf-visual-box" aria-hidden="true">
              <svg viewBox="0 0 320 68" role="img">
                <g fill="currentColor" opacity="0.22">
                  <line x1="0" y1="34" x2="320" y2="34" stroke="currentColor" stroke-dasharray="3 4" />
                </g>
                <g class="sf-welle">
                  <rect x="14" y="24" width="7" height="20" rx="3.5" />
                  <rect x="28" y="16" width="7" height="36" rx="3.5" />
                  <rect x="42" y="10" width="7" height="48" rx="3.5" />
                  <rect x="56" y="20" width="7" height="28" rx="3.5" />
                  <rect x="70" y="12" width="7" height="44" rx="3.5" />
                  <rect x="84" y="6" width="7" height="56" rx="3.5" class="hoch" />
                  <rect x="98" y="14" width="7" height="40" rx="3.5" />
                  <rect x="112" y="22" width="7" height="24" rx="3.5" />
                  <rect x="126" y="16" width="7" height="36" rx="3.5" />
                  <rect x="140" y="9" width="7" height="50" rx="3.5" class="hoch" />
                  <rect x="154" y="18" width="7" height="32" rx="3.5" />
                  <rect x="168" y="24" width="7" height="20" rx="3.5" />
                  <rect x="182" y="13" width="7" height="42" rx="3.5" />
                  <rect x="196" y="8" width="7" height="52" rx="3.5" class="hoch" />
                  <rect x="210" y="19" width="7" height="30" rx="3.5" />
                  <rect x="224" y="15" width="7" height="38" rx="3.5" />
                  <rect x="238" y="22" width="7" height="24" rx="3.5" />
                  <rect x="252" y="11" width="7" height="46" rx="3.5" />
                  <rect x="266" y="17" width="7" height="34" rx="3.5" />
                  <rect x="280" y="23" width="7" height="22" rx="3.5" />
                  <rect x="294" y="26" width="7" height="16" rx="3.5" />
                </g>
              </svg>
            </div>
          </div>
        </section>

        <!-- Punkt 3 (rechts): Vergleich prüfen -->
        <section class="sf-punkt rechts" data-punkt="3">
          <span class="sf-marke" aria-hidden="true">3</span>
          <div class="sf-punkt-text">
            <div class="sf-punkt-dach-row">
              <p class="sf-punkt-dach">${escapeHtml(t('weg.pointLabel', { step: '3' }))}</p>
              ${speakBtnHtml(3, isGerman)}
            </div>
            <h2>${escapeHtml(t('weg.step3Title'))}</h2>
            <p>${escapeHtml(t('weg.step3Body'))}</p>
          </div>
          <div class="sf-station-card">
            <div class="sf-score-preview">
              <div class="sf-score-ring" aria-hidden="true"><span>94 %</span></div>
              <div class="sf-score-text">
                <strong>${escapeHtml(t('weg.card3Title'))}</strong>
                <small>${escapeHtml(t('weg.card3Sub'))}</small>
              </div>
            </div>
          </div>
        </section>

        <!-- Punkt 4 (links): Auffälligkeit anhören -->
        <section class="sf-punkt links" data-punkt="4">
          <span class="sf-marke" aria-hidden="true">4</span>
          <div class="sf-punkt-text">
            <div class="sf-punkt-dach-row">
              <p class="sf-punkt-dach">${escapeHtml(t('weg.pointLabel', { step: '4' }))}</p>
              ${speakBtnHtml(4, isGerman)}
            </div>
            <h2>${escapeHtml(t('weg.step4Title'))}</h2>
            <p>${escapeHtml(t('weg.step4Body'))}</p>
          </div>
          <div class="sf-station-card">
            <div class="sf-mini-head">
              <span class="sf-mini-badge">🔎 ${escapeHtml(t('weg.card4Badge'))}</span>
              <span class="sf-mini-chip">2D · 3D</span>
            </div>
            <div class="sf-visual-box" aria-hidden="true">
              <svg viewBox="0 0 320 74" role="img">
                <defs>
                  <linearGradient id="sfSpecBg" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#0f766e" stop-opacity="0.22" />
                    <stop offset="55%" stop-color="#635bff" stop-opacity="0.28" />
                    <stop offset="100%" stop-color="#0f766e" stop-opacity="0.20" />
                  </linearGradient>
                </defs>
                <rect x="0" y="4" width="320" height="66" rx="10" fill="url(#sfSpecBg)" />
                <path d="M 8 54 Q 60 44, 110 46 T 175 20 T 235 44 T 312 48" class="sf-spektrum-linie" fill="none" stroke-width="3" stroke-linecap="round" />
                <rect x="148" y="8" width="54" height="58" rx="8" fill="#f59e0b" fill-opacity="0.22" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" />
                <circle cx="175" cy="24" r="5" fill="#f59e0b" />
              </svg>
            </div>
          </div>
        </section>

        <!-- Punkt 5 (Ziel, mittig): Geräusch-Briefing weitergeben -->
        <section class="sf-punkt ziel" data-punkt="5">
          <span class="sf-marke" aria-hidden="true">${FLAG_ICON}</span>
          <div class="sf-punkt-text">
            <div class="sf-punkt-dach-row">
              <p class="sf-punkt-dach">${escapeHtml(t('weg.goalLabel'))}</p>
              ${speakBtnHtml(5, isGerman)}
            </div>
            <h2>${escapeHtml(t('weg.step5Title'))}</h2>
            <p>${escapeHtml(t('weg.step5Body'))}</p>
          </div>
          <div class="sf-station-card">
            <div class="sf-briefing-rows">
              <div class="sf-briefing-item"><span>🎧</span><span>${escapeHtml(t('weg.card5Row1'))}</span></div>
              <div class="sf-briefing-item"><span>📋</span><span>${escapeHtml(t('weg.card5Row2'))}</span></div>
              <div class="sf-briefing-item"><span>🛡️</span><span>${escapeHtml(t('weg.card5Row3'))}</span></div>
            </div>
          </div>
          <div class="sf-ziel-actions">
            <button type="button" class="sf-btn-primary" id="sf-weg-goal-main">
              ${escapeHtml(mainLabel)}
            </button>
            <button type="button" class="sf-btn-secondary" id="sf-weg-goal-demo">
              🎧 ${escapeHtml(t('weg.tryDemo'))}
            </button>
          </div>
        </section>

        <!-- Der kleine SoundFuchs läuft am Weg mit -->
        <span class="sf-weg-fuchs" id="sf-weg-fuchs" aria-hidden="true">
          <img src="./icons/favicon.svg" alt="" />
        </span>
      </div>

      ${opts.footerHtml}
    </div>

    <!-- Immer sichtbare untere Fortschritts- & Aktionsleiste -->
    <nav class="sf-weg-leiste" id="sf-weg-leiste" aria-label="${escapeHtml(t('weg.eyebrow'))}">
      <button type="button" class="sf-weg-leiste-cta" id="sf-weg-bar-main">
        ${escapeHtml(mainLabel)}
      </button>
      <div class="sf-weg-fortschritt">
        <span class="sf-weg-punkte" id="sf-weg-punkte">
          <button type="button" data-jump-step="1" aria-label="${escapeHtml(t('weg.pointLabel', { step: '1' }))}"></button>
          <button type="button" data-jump-step="2" aria-label="${escapeHtml(t('weg.pointLabel', { step: '2' }))}"></button>
          <button type="button" data-jump-step="3" aria-label="${escapeHtml(t('weg.pointLabel', { step: '3' }))}"></button>
          <button type="button" data-jump-step="4" aria-label="${escapeHtml(t('weg.pointLabel', { step: '4' }))}"></button>
          <button type="button" class="ziel-dot" data-jump-step="5" aria-label="${escapeHtml(t('weg.goalLabel'))}"></button>
        </span>
        <span id="sf-weg-leiste-text">${escapeHtml(t('weg.startLabel'))}</span>
      </div>
    </nav>
  `;

  // ── Geometrie der geschwungenen Linie & mitlaufender Fuchs (WanderFuchs-Logik!) ──
  const track = opts.host.querySelector<HTMLElement>('#sf-weg-track')!;
  const fuchs = opts.host.querySelector<HTMLElement>('#sf-weg-fuchs')!;
  const restPath = opts.host.querySelector<SVGPathElement>('#sf-weg-rest')!;
  const randPath = opts.host.querySelector<SVGPathElement>('#sf-weg-rand')!;
  const gegangenPath = opts.host.querySelector<SVGPathElement>('#sf-weg-gegangen')!;
  const clipRect = opts.host.querySelector<SVGRectElement>('#sf-weg-clip-rect')!;
  const verlauf = opts.host.querySelector<SVGLinearGradientElement>('#sf-weg-verlauf')!;
  const punkte = [...track.querySelectorAll<HTMLElement>('.sf-punkt')];
  const dotBtns = [...opts.host.querySelectorAll<HTMLButtonElement>('#sf-weg-punkte button')];
  const leisteText = opts.host.querySelector<HTMLElement>('#sf-weg-leiste-text')!;

  let marken: Array<{ x: number; y: number }> = [];
  let forcedStep: number | null = opts.playingStep;

  const startX = (): number => Math.round(track.clientWidth * 0.78);

  const mitte = (el: Element): { x: number; y: number } => {
    const r = el.getBoundingClientRect();
    const o = track.getBoundingClientRect();
    return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 };
  };

  const punktAufHoehe = (y: number): { x: number; y: number } => {
    if (typeof gegangenPath.getTotalLength !== 'function') return { x: startX(), y };
    const total = gegangenPath.getTotalLength();
    if (!total) return { x: startX(), y };
    let lo = 0;
    let hi = total;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      if (gegangenPath.getPointAtLength(m).y < y) lo = m;
      else hi = m;
    }
    const pt = gegangenPath.getPointAtLength(lo);
    return { x: pt.x, y: pt.y };
  };

  const laufen = (): void => {
    if (!marken.length) return;
    const scRect = opts.scrollContainer.getBoundingClientRect();
    const o = track.getBoundingClientRect();
    const ziel = marken[marken.length - 1];

    let targetY: number;
    if (forcedStep !== null && marken[forcedStep - 1]) {
      targetY = marken[forcedStep - 1].y;
    } else {
      const viewAnchor = scRect.top + scRect.height * 0.58;
      targetY = Math.max(0, Math.min(ziel.y, viewAnchor - o.top));
    }

    const pt = punktAufHoehe(targetY);
    clipRect.setAttribute('height', String(Math.max(0, pt.y + 60)));

    let erreicht = 0;
    punkte.forEach((p, i) => {
      const ok = pt.y >= marken[i].y - 8;
      p.querySelector('.sf-marke')?.classList.toggle('erreicht', ok);
      if (ok) erreicht = i + 1;
    });

    if (forcedStep !== null) {
      erreicht = forcedStep;
      punkte.forEach((p, i) => {
        p.querySelector('.sf-marke')?.classList.toggle('erreicht', i < erreicht);
      });
    }

    // Der Fuchs sitzt auf dem Weg, knapp über der erreichten Station. Neben ihr
    // verdeckte er die Zeile „Schritt …".
    let ort = { x: startX(), y: 12 };
    if (erreicht > 0 && marken[erreicht - 1]) {
      const m = marken[erreicht - 1];
      ort = punktAufHoehe(m.y - 42);
    }
    fuchs.style.left = `${ort.x}px`;
    fuchs.style.top = `${ort.y}px`;

    dotBtns.forEach((btn, i) => {
      btn.classList.toggle('erreicht', i < erreicht);
      btn.classList.toggle('aktuell', i + 1 === erreicht);
    });
    leisteText.textContent =
      erreicht === 0
        ? t('weg.startLabel')
        : erreicht >= 5
          ? t('weg.goalLabel')
          : t('weg.stepOf', { step: String(erreicht) });
  };

  const bauen = (): void => {
    const start = { x: startX(), y: 8 };
    marken = punkte.map((p) => mitte(p.querySelector('.sf-marke')!));
    if (!marken.length) return;
    const alle = [start, ...marken];
    let d = `M ${start.x} ${start.y}`;
    for (let i = 1; i < alle.length; i++) {
      const a = alle[i - 1];
      const b = alle[i];
      const dy = b.y - a.y;
      // Der Seitenwechsel liegt hinter der Karte: Neben dem Text läuft der Weg
      // am Rand, statt quer durch die Zeilen.
      const karte = i > 1 ? punkte[i - 2].querySelector<HTMLElement>('.sf-station-card') : null;
      const oben = karte ? punkte[i - 2].offsetTop + karte.offsetTop : 0;
      const c1 = karte
        ? { x: a.x, y: oben + karte.offsetHeight }
        : { x: a.x + 0.35 * dy * 0.3, y: a.y + dy * 0.35 };
      const c2 = { x: b.x, y: karte ? oben : b.y - dy * 0.55 };
      d += ` C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`;
    }
    verlauf.setAttribute('y2', String(marken[marken.length - 1].y));
    for (const p of [restPath, randPath, gegangenPath]) p.setAttribute('d', d);
    laufen();
  };

  const jumpToStep = (step: number): void => {
    const target = punkte[step - 1];
    if (!target) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };

  // Bindings
  const onScroll = (): void => {
    if (forcedStep === null) laufen();
  };
  const onResize = (): void => bauen();

  opts.scrollContainer.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(bauen) : null;
  ro?.observe(track);

  opts.host.querySelector('#sf-weg-bar-main')?.addEventListener('click', opts.onOpenMain);
  opts.host.querySelector('#sf-weg-goal-main')?.addEventListener('click', opts.onOpenMain);
  opts.host.querySelector('#sf-weg-goal-demo')?.addEventListener('click', opts.onTryDemo);
  opts.host.querySelector('#sf-weg-hero-demo')?.addEventListener('click', opts.onTryDemo);
  opts.host.querySelector('#sf-thorsten-play')?.addEventListener('click', opts.onToggleThorstenAll);

  opts.host.querySelectorAll<HTMLButtonElement>('[data-speak-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = Number(btn.dataset.speakStep);
      if (step) opts.onToggleThorstenStep(step);
    });
  });

  dotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = Number(btn.dataset.jumpStep);
      if (step) jumpToStep(step);
    });
  });

  requestAnimationFrame(bauen);

  return {
    syncSpeaking(step: number | null): void {
      forcedStep = step;
      punkte.forEach((p, i) => p.classList.toggle('is-speaking', step === i + 1));
      const playBtn = opts.host.querySelector<HTMLButtonElement>('#sf-thorsten-play');
      const status = opts.host.querySelector<HTMLElement>('#sf-thorsten-status');
      if (playBtn) {
        playBtn.textContent =
          step !== null ? `⏹ ${t('weg.thorstenStop')}` : `🔊 ${t('weg.thorstenPlay')}`;
      }
      if (status) {
        status.textContent =
          step !== null
            ? t('weg.thorstenPlaying', { step: String(step) })
            : t('weg.thorstenHint');
      }
      if (step !== null) jumpToStep(step);
      laufen();
    },
    jumpToStep,
    destroy(): void {
      opts.scrollContainer.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    },
  };
}
