/**
 * SOUNDFUCHS 2.1 – MASCHINEN-COCKPIT & „DER WEG“ (Mini-Schulung 1–5)
 *
 * Ersetzt die frühere geografische Karten-Startseite durch das bewährte
 * Zwei-Ebenen-Muster der Fuchs-Familie (wie BegleitFuchs & WanderFuchs):
 *
 *   1. „Der Weg“ (Mini-Schulung, 5 Schritte + Thorsten-Stimme auf Deutsch
 *      + direkter Start der 5 eingebauten Live-Hörbeispiele).
 *   2. Ruhige 3-Widget-Hauptseite („Dein Maschinen-Cockpit“):
 *        - Widget 1 (~40 %): Aktive Maschine / Schnellstart (1 Hauptknopf)
 *        - Widget 2 (~40 %): Meine Maschinen (kompakt mit Text-Ort statt Karte)
 *        - Widget 3 (~20 %): Werkzeuge & Briefing (Flotte, Datei, Erkennen, NFC)
 */

import {
  getAllMachines,
  getLatestDiagnosis,
  saveMachine,
} from '@data/db.js';
import type { DiagnosisResult, Machine } from '@data/types.js';
import { getLocale, LANGUAGE_CHANGE_EVENT, t } from '../i18n/index.js';
import { escapeHtml } from '@utils/sanitize.js';
import { NORMALZUSTAND_GESPEICHERT } from './phases/2-Reference.js';
import { PRUEFUNG_FERTIG } from '../stamm/maschine/ergebnis.js';
import { TIEFE_GESCHLOSSEN } from '../stamm/ui/scharnier.js';
import { openShowcase } from './showcase.js';

export type HomeView = 'cockpit' | 'weg';

export interface CockpitDeps {
  openMachine: (machine: Machine) => void;
  startWork: (machine: Machine) => void;
  openSettings: () => void;
  openScanner: () => void;
  openQuickCompare: () => void;
  openDataSheet: () => void;
}

const WEG_SEEN_KEY = 'sf_weg_seen_v1';

interface MachineWithLatest {
  machine: Machine;
  latest: DiagnosisResult | null;
}

export class SoundFuchsCockpit {
  private deps: CockpitDeps;
  private container: HTMLElement | null = null;
  private navBtn: HTMLButtonElement | null = null;
  private view: HomeView = 'cockpit';
  private searchQuery = '';
  private showAllMachines = false;
  private dialog: HTMLDialogElement | null = null;

  // Thorsten-Audio-Steuerung (nur Deutsch, 100 % lokal)
  private audio: HTMLAudioElement | null = null;
  private playingStep: number | null = null;
  private playChain = false;

  constructor(deps: CockpitDeps) {
    this.deps = deps;
  }

  public async init(): Promise<void> {
    this.container = document.getElementById('sf-home-inner');
    this.navBtn = document.getElementById('btn-toggle-weg') as HTMLButtonElement | null;
    if (!this.container) return;

    const machines = await this.loadMachines();
    let seenWeg = false;
    try {
      seenWeg = localStorage.getItem(WEG_SEEN_KEY) === '1';
    } catch {
      seenWeg = false;
    }

    // Erster Besuch ohne Maschinen -> sanft mit „Der Weg“ begrüßen;
    // sobald Maschinen existieren -> sofort ins ruhige Cockpit!
    this.view = machines.length === 0 && !seenWeg ? 'weg' : 'cockpit';

    this.navBtn?.addEventListener('click', () => {
      this.stopThorsten();
      if (this.view === 'weg') {
        this.markWegSeen();
        this.view = 'cockpit';
      } else {
        this.view = 'weg';
      }
      void this.render();
    });

    const refresh = (): void => {
      void this.render();
    };
    document.addEventListener(TIEFE_GESCHLOSSEN, refresh);
    document.addEventListener(NORMALZUSTAND_GESPEICHERT, refresh);
    document.addEventListener(PRUEFUNG_FERTIG, refresh);
    window.addEventListener(LANGUAGE_CHANGE_EVENT, () => {
      this.stopThorsten();
      void this.render();
    });

    await this.render();
  }

  public openWeg(): void {
    this.stopThorsten();
    this.view = 'weg';
    void this.render();
  }

  private markWegSeen(): void {
    try {
      localStorage.setItem(WEG_SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  private async loadMachines(): Promise<MachineWithLatest[]> {
    try {
      const all = (await getAllMachines()).filter((m) => !m.demo);
      const enriched = await Promise.all(
        all.map(async (machine) => {
          const latest = (await getLatestDiagnosis(machine.id).catch(() => null)) ?? null;
          return { machine, latest };
        })
      );
      enriched.sort((a, b) => {
        const ta = a.latest?.timestamp ?? a.machine.lastDiagnosisAt ?? a.machine.createdAt ?? 0;
        const tb = b.latest?.timestamp ?? b.machine.lastDiagnosisAt ?? b.machine.createdAt ?? 0;
        return tb - ta;
      });
      return enriched;
    } catch {
      return [];
    }
  }

  private syncNavPill(): void {
    if (!this.navBtn) return;
    const onWeg = this.view === 'weg';
    this.navBtn.setAttribute('aria-pressed', onWeg ? 'true' : 'false');
    this.navBtn.textContent = onWeg
      ? `🦊 ${t('cockpit.navCockpit')}`
      : `🧭 ${t('cockpit.navWeg')}`;
  }

  public async render(): Promise<void> {
    if (!this.container) return;
    this.syncNavPill();
    const items = await this.loadMachines();

    if (this.view === 'weg') {
      this.renderWeg(items.length);
    } else {
      this.renderCockpit(items);
    }
  }

  private renderWeg(machineCount: number): void {
    if (!this.container) return;
    const isGerman = getLocale() === 'de';
    const steps = [1, 2, 3, 4, 5].map((n) => ({
      n,
      title: t(`weg.step${n}Title`),
      body: t(`weg.step${n}Body`),
    }));

    const thorstenHtml = isGerman
      ? `
        <div class="sf-thorsten-bar">
          <button type="button" class="sf-thorsten-btn" id="sf-thorsten-play">
            ${this.playingStep !== null ? `⏹ ${escapeHtml(t('weg.thorstenStop'))}` : `🔊 ${escapeHtml(t('weg.thorstenPlay'))}`}
          </button>
          <span class="sf-thorsten-status" id="sf-thorsten-status">
            ${
              this.playingStep !== null
                ? escapeHtml(t('weg.thorstenPlaying', { step: String(this.playingStep) }))
                : escapeHtml(t('weg.thorstenHint'))
            }
          </span>
        </div>
      `
      : '';

    const primaryCtaLabel =
      machineCount === 0
        ? `＋ ${t('cockpit.createFirstMachine')}`
        : `▶ ${t('weg.toCockpit')}`;

    this.container.innerHTML = `
      <section class="sf-card sf-weg-hero">
        <p class="sf-eyebrow">${escapeHtml(t('weg.eyebrow'))}</p>
        <h1>${escapeHtml(t('weg.headline'))}</h1>
        <p class="sf-muted">${escapeHtml(t('weg.subline'))}</p>
        ${thorstenHtml}
      </section>

      <ol class="sf-weg-steps">
        ${steps
          .map(
            (s) => `
          <li class="sf-weg-step${this.playingStep === s.n ? ' is-speaking' : ''}" data-step="${s.n}">
            <span class="sf-weg-num" aria-hidden="true">${s.n}</span>
            <div class="sf-weg-body">
              <h2>${escapeHtml(s.title)}</h2>
              <p>${escapeHtml(s.body)}</p>
            </div>
            ${
              isGerman
                ? `<button type="button" class="sf-step-speak" data-speak-step="${s.n}" aria-label="${escapeHtml(t('weg.speakStepAria', { step: String(s.n) }))}">🔊</button>`
                : ''
            }
          </li>
        `
          )
          .join('')}
      </ol>

      <div class="sf-weg-cta">
        <button type="button" class="sf-btn-primary" id="sf-weg-primary">
          ${escapeHtml(primaryCtaLabel)}
        </button>
        <button type="button" class="sf-btn-secondary" id="sf-weg-demo">
          🎧 ${escapeHtml(t('weg.tryDemo'))}
        </button>
      </div>

      ${this.footerHtml()}
    `;

    this.container.querySelector('#sf-weg-primary')?.addEventListener('click', () => {
      this.stopThorsten();
      this.markWegSeen();
      this.view = 'cockpit';
      if (machineCount === 0) {
        void this.render().then(() => this.openNewMachineDialog());
      } else {
        void this.render();
      }
    });

    this.container.querySelector('#sf-weg-demo')?.addEventListener('click', () => {
      this.stopThorsten();
      openShowcase();
    });

    this.container.querySelector('#sf-thorsten-play')?.addEventListener('click', () => {
      if (this.playingStep !== null) {
        this.stopThorsten();
      } else {
        this.startThorstenStep(1, true);
      }
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-speak-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = Number(btn.dataset.speakStep);
        if (!step) return;
        if (this.playingStep === step) {
          this.stopThorsten();
        } else {
          this.startThorstenStep(step, false);
        }
      });
    });

    this.bindFooter();
  }

  private renderCockpit(items: MachineWithLatest[]): void {
    if (!this.container) return;
    const focus = items[0] ?? null;

    // ── Widget 1: Fokus / Aktive Maschine ──
    let widget1Html = '';
    if (focus) {
      const m = focus.machine;
      const hasRef = Array.isArray(m.referenceModels) && m.referenceModels.length > 0;
      const score = focus.latest ? Math.round(focus.latest.healthScore) : null;
      const status = focus.latest?.status ?? null;
      const pillClass =
        status === 'healthy'
          ? 'sf-pill sf-pill--ok'
          : status === 'uncertain'
            ? 'sf-pill sf-pill--warn'
            : status === 'faulty'
              ? 'sf-pill sf-pill--alert'
              : 'sf-pill';
      const statusText = !hasRef
        ? t('cockpit.statusNoRef')
        : score !== null
          ? `${score} % · ${this.relativeTime(focus.latest!.timestamp)}`
          : t('cockpit.statusReady');
      const primaryAction = hasRef
        ? `🎙 ${t('cockpit.checkNow')}`
        : `🎙 ${t('cockpit.recordReference')}`;

      widget1Html = `
        <section class="sf-card sf-card--focus" aria-label="${escapeHtml(t('cockpit.focusEyebrow'))}">
          <p class="sf-eyebrow">${escapeHtml(t('cockpit.focusEyebrow'))}</p>
          <div class="sf-card-head">
            <h1 class="sf-card-title">${escapeHtml(m.name)}</h1>
          </div>
          <div class="sf-focus-meta">
            ${m.location ? `<span class="sf-pill">📍 ${escapeHtml(m.location)}</span>` : ''}
            <span class="${pillClass}">${escapeHtml(statusText)}</span>
          </div>
          <button type="button" class="sf-btn-primary" id="sf-focus-start">
            ${escapeHtml(primaryAction)}
          </button>
          <div class="sf-focus-actions">
            <button type="button" class="sf-btn-secondary" id="sf-focus-details">
              🔍 ${escapeHtml(t('cockpit.detailsHistory'))}
            </button>
            <button type="button" class="sf-btn-secondary" id="sf-focus-scan">
              📷 ${escapeHtml(t('cockpit.scanQrNfc'))}
            </button>
          </div>
          <div class="sf-settings-strip">
            <span>${escapeHtml(t('cockpit.savedSettingsHint'))}</span>
            <button type="button" class="sf-link-btn" id="sf-focus-settings">
              ${escapeHtml(t('cockpit.adjust'))} ›
            </button>
          </div>
        </section>
      `;
    } else {
      widget1Html = `
        <section class="sf-card sf-card--focus">
          <p class="sf-eyebrow">${escapeHtml(t('cockpit.emptyEyebrow'))}</p>
          <h1 class="sf-card-title">${escapeHtml(t('cockpit.emptyTitle'))}</h1>
          <p class="sf-muted" style="margin: 6px 0 14px;">${escapeHtml(t('cockpit.emptyBody'))}</p>
          <button type="button" class="sf-btn-primary" id="sf-empty-create">
            ＋ ${escapeHtml(t('cockpit.createFirstMachine'))}
          </button>
          <div class="sf-focus-actions">
            <button type="button" class="sf-btn-secondary" id="sf-empty-demo">
              🎧 ${escapeHtml(t('weg.tryDemo'))}
            </button>
            <button type="button" class="sf-btn-secondary" id="sf-empty-scan">
              📷 ${escapeHtml(t('cockpit.scanQrNfc'))}
            </button>
          </div>
        </section>
      `;
    }

    // ── Widget 2: Meine Maschinen ──
    const q = this.searchQuery.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          ({ machine }) =>
            machine.name.toLowerCase().includes(q) ||
            (machine.location ?? '').toLowerCase().includes(q) ||
            machine.id.toLowerCase().includes(q)
        )
      : items;
    const limit = this.showAllMachines || q ? filtered.length : 5;
    const visible = filtered.slice(0, limit);

    const rowsHtml =
      visible.length > 0
        ? `<ul class="sf-machine-list">
            ${visible
              .map(({ machine, latest }) => {
                const hasRef =
                  Array.isArray(machine.referenceModels) && machine.referenceModels.length > 0;
                const dotClass = !hasRef
                  ? 'sf-dot sf-dot--none'
                  : latest?.status === 'healthy'
                    ? 'sf-dot sf-dot--ok'
                    : latest?.status === 'uncertain'
                      ? 'sf-dot sf-dot--warn'
                      : latest?.status === 'faulty'
                        ? 'sf-dot sf-dot--alert'
                        : 'sf-dot';
                const rightLabel = !hasRef
                  ? t('cockpit.statusNoRef')
                  : latest
                    ? `${Math.round(latest.healthScore)} %`
                    : t('cockpit.statusReady');
                return `
                  <li>
                    <button type="button" class="sf-machine-row" data-open-machine="${escapeHtml(machine.id)}">
                      <span class="${dotClass}" aria-hidden="true"></span>
                      <span class="sf-machine-main">
                        <span class="sf-machine-name">${escapeHtml(machine.name)}</span>
                        ${
                          machine.location
                            ? `<span class="sf-machine-loc">${escapeHtml(machine.location)}</span>`
                            : ''
                        }
                      </span>
                      <span class="sf-machine-score">${escapeHtml(rightLabel)}</span>
                      <span class="sf-machine-chevron" aria-hidden="true">›</span>
                    </button>
                  </li>
                `;
              })
              .join('')}
          </ul>`
        : `<p class="sf-muted">${escapeHtml(q ? t('cockpit.searchEmpty') : t('cockpit.noMachinesYet'))}</p>`;

    const widget2Html = `
      <section class="sf-card" aria-label="${escapeHtml(t('cockpit.machinesTitle'))}">
        <div class="sf-card-head">
          <h2 class="sf-card-title">
            ${escapeHtml(t('cockpit.machinesTitle'))}
            ${items.length > 0 ? `<span class="sf-pill" style="margin-left:6px;">${items.length}</span>` : ''}
          </h2>
          <button type="button" class="sf-btn-secondary" id="sf-add-machine">
            ＋ ${escapeHtml(t('cockpit.newMachine'))}
          </button>
        </div>
        ${
          items.length >= 3
            ? `<input type="search" id="sf-machine-search" class="sf-search-input" value="${escapeHtml(this.searchQuery)}" placeholder="${escapeHtml(t('cockpit.searchPlaceholder'))}" aria-label="${escapeHtml(t('cockpit.searchPlaceholder'))}" />`
            : ''
        }
        ${rowsHtml}
        ${
          !this.showAllMachines && !q && filtered.length > 5
            ? `<button type="button" class="sf-link-btn" id="sf-show-all" style="margin-top:8px;">${escapeHtml(t('cockpit.showAll', { count: String(filtered.length) }))} ›</button>`
            : ''
        }
      </section>
    `;

    // ── Widget 3: Werkzeuge & Briefing ──
    const widget3Html = `
      <section class="sf-card" aria-label="${escapeHtml(t('cockpit.toolsTitle'))}">
        <div class="sf-card-head">
          <h2 class="sf-card-title">${escapeHtml(t('cockpit.toolsTitle'))}</h2>
        </div>
        <div class="sf-tools-grid">
          <button type="button" class="sf-tool-tile" id="sf-tool-fleet">
            <span class="sf-tool-icon" aria-hidden="true">⚖</span>
            <span>${escapeHtml(t('cockpit.toolFleet'))}</span>
          </button>
          <button type="button" class="sf-tool-tile" id="sf-tool-import">
            <span class="sf-tool-icon" aria-hidden="true">🎞</span>
            <span>${escapeHtml(t('cockpit.toolImport'))}</span>
          </button>
          <button type="button" class="sf-tool-tile" id="sf-tool-detect">
            <span class="sf-tool-icon" aria-hidden="true">🎙</span>
            <span>${escapeHtml(t('cockpit.toolDetect'))}</span>
          </button>
          <button type="button" class="sf-tool-tile" id="sf-tool-more">
            <span class="sf-tool-icon" aria-hidden="true">💾</span>
            <span>${escapeHtml(t('cockpit.toolBackupNfc'))}</span>
          </button>
        </div>
      </section>
    `;

    this.container.innerHTML = `${widget1Html}${widget2Html}${widget3Html}${this.footerHtml()}`;

    // Bind Widget 1
    if (focus) {
      this.container.querySelector('#sf-focus-start')?.addEventListener('click', () => {
        this.deps.startWork(focus.machine);
      });
      this.container.querySelector('#sf-focus-details')?.addEventListener('click', () => {
        this.deps.openMachine(focus.machine);
      });
      this.container.querySelector('#sf-focus-scan')?.addEventListener('click', () => {
        this.deps.openScanner();
      });
      this.container.querySelector('#sf-focus-settings')?.addEventListener('click', () => {
        this.deps.openSettings();
      });
    } else {
      this.container.querySelector('#sf-empty-create')?.addEventListener('click', () => {
        this.openNewMachineDialog();
      });
      this.container.querySelector('#sf-empty-demo')?.addEventListener('click', () => {
        openShowcase();
      });
      this.container.querySelector('#sf-empty-scan')?.addEventListener('click', () => {
        this.deps.openScanner();
      });
    }

    // Bind Widget 2
    this.container.querySelector('#sf-add-machine')?.addEventListener('click', () => {
      this.openNewMachineDialog();
    });
    const searchEl = this.container.querySelector<HTMLInputElement>('#sf-machine-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        this.searchQuery = searchEl.value;
        const pos = searchEl.selectionStart ?? searchEl.value.length;
        void this.render().then(() => {
          const next = document.getElementById('sf-machine-search') as HTMLInputElement | null;
          if (next) {
            next.focus();
            next.setSelectionRange(pos, pos);
          }
        });
      });
    }
    this.container.querySelector('#sf-show-all')?.addEventListener('click', () => {
      this.showAllMachines = true;
      void this.render();
    });
    const byId = new Map(items.map((x) => [x.machine.id, x.machine]));
    this.container.querySelectorAll<HTMLButtonElement>('[data-open-machine]').forEach((row) => {
      row.addEventListener('click', () => {
        const m = byId.get(row.dataset.openMachine ?? '');
        if (m) this.deps.openMachine(m);
      });
    });

    // Bind Widget 3
    this.container.querySelector('#sf-tool-fleet')?.addEventListener('click', () => {
      this.deps.openQuickCompare();
    });
    this.container.querySelector('#sf-tool-import')?.addEventListener('click', () => {
      document.getElementById('btn-schnellcheck')?.click();
    });
    this.container.querySelector('#sf-tool-detect')?.addEventListener('click', () => {
      document.getElementById('btn-sound-detect')?.click();
    });
    this.container.querySelector('#sf-tool-more')?.addEventListener('click', () => {
      this.deps.openDataSheet();
    });

    this.bindFooter();
  }

  private footerHtml(): string {
    return `
      <footer class="sf-home-footer">
        <span>${escapeHtml(t('cockpit.footerPromise'))}</span>
        <a href="./datenschutz.html">${escapeHtml(t('footer.privacy'))}</a>
        <button type="button" id="sf-footer-impressum">${escapeHtml(t('footer.impressum'))}</button>
        <button type="button" id="sf-footer-demo">🎬 ${escapeHtml(t('weg.tryDemo'))}</button>
      </footer>
    `;
  }

  private bindFooter(): void {
    this.container?.querySelector('#sf-footer-impressum')?.addEventListener('click', () => {
      document.getElementById('impressum-btn')?.click();
    });
    this.container?.querySelector('#sf-footer-demo')?.addEventListener('click', () => {
      this.stopThorsten();
      openShowcase();
    });
  }

  private openNewMachineDialog(): void {
    if (!this.dialog) {
      this.dialog = document.createElement('dialog');
      this.dialog.className = 'sf-new-dialog';
      document.body.appendChild(this.dialog);
    }

    this.dialog.innerHTML = `
      <form method="dialog" id="sf-new-form">
        <h2>${escapeHtml(t('cockpit.newDialogTitle'))}</h2>
        <p class="sf-muted">${escapeHtml(t('cockpit.newDialogHint'))}</p>
        <div class="sf-field">
          <label for="sf-new-name">${escapeHtml(t('cockpit.newNameLabel'))}</label>
          <input id="sf-new-name" type="text" required maxlength="80" placeholder="${escapeHtml(t('cockpit.newNamePlaceholder'))}" />
        </div>
        <div class="sf-field">
          <label for="sf-new-loc">${escapeHtml(t('cockpit.newLocationLabel'))}</label>
          <input id="sf-new-loc" type="text" maxlength="80" placeholder="${escapeHtml(t('cockpit.newLocationPlaceholder'))}" />
        </div>
        <div class="sf-dialog-actions">
          <button type="submit" class="sf-btn-primary" data-mode="record">
            🎙 ${escapeHtml(t('cockpit.newSaveAndRecord'))}
          </button>
          <button type="button" class="sf-btn-secondary" id="sf-new-only-save">
            ${escapeHtml(t('cockpit.newSaveOnly'))}
          </button>
          <button type="button" class="sf-link-btn" id="sf-new-cancel">
            ${escapeHtml(t('buttons.cancel'))}
          </button>
        </div>
      </form>
    `;

    const nameInput = this.dialog.querySelector<HTMLInputElement>('#sf-new-name');
    const locInput = this.dialog.querySelector<HTMLInputElement>('#sf-new-loc');

    const save = async (startRecording: boolean): Promise<void> => {
      const name = (nameInput?.value ?? '').trim();
      if (!name) {
        nameInput?.focus();
        return;
      }
      const location = (locInput?.value ?? '').trim() || undefined;
      const machine: Machine = {
        id: `SF-${Date.now().toString(36).toUpperCase()}`,
        name,
        location,
        createdAt: Date.now(),
        referenceModels: [],
      };
      await saveMachine(machine);
      this.markWegSeen();
      this.view = 'cockpit';
      this.dialog?.close();
      await this.render();
      if (startRecording) {
        this.deps.startWork(machine);
      }
    };

    this.dialog.querySelector('#sf-new-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      void save(true);
    });
    this.dialog.querySelector('#sf-new-only-save')?.addEventListener('click', () => {
      void save(false);
    });
    this.dialog.querySelector('#sf-new-cancel')?.addEventListener('click', () => {
      this.dialog?.close();
    });

    this.dialog.showModal();
    nameInput?.focus();
  }

  private startThorstenStep(step: number, chain: boolean): void {
    this.stopThorsten(false);
    this.playingStep = step;
    this.playChain = chain;
    this.syncThorstenDom();

    const audio = new Audio(`./audio/weg_de_${step}.wav`);
    this.audio = audio;
    audio.addEventListener('ended', () => {
      if (this.playChain && step < 5) {
        this.startThorstenStep(step + 1, true);
      } else {
        this.stopThorsten();
      }
    });
    audio.addEventListener('error', () => {
      this.stopThorsten();
    });
    void audio.play().catch(() => {
      this.stopThorsten();
    });
  }

  private stopThorsten(updateDom = true): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    this.playingStep = null;
    this.playChain = false;
    if (updateDom) this.syncThorstenDom();
  }

  private syncThorstenDom(): void {
    if (!this.container) return;
    const btn = this.container.querySelector<HTMLButtonElement>('#sf-thorsten-play');
    const status = this.container.querySelector<HTMLElement>('#sf-thorsten-status');
    if (btn) {
      btn.textContent =
        this.playingStep !== null
          ? `⏹ ${t('weg.thorstenStop')}`
          : `🔊 ${t('weg.thorstenPlay')}`;
    }
    if (status) {
      status.textContent =
        this.playingStep !== null
          ? t('weg.thorstenPlaying', { step: String(this.playingStep) })
          : t('weg.thorstenHint');
    }
    this.container.querySelectorAll<HTMLElement>('.sf-weg-step').forEach((el) => {
      el.classList.toggle('is-speaking', Number(el.dataset.step) === this.playingStep);
    });
  }

  private relativeTime(ts: number): string {
    const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
    if (diffMin < 2) return t('cockpit.justNow');
    if (diffMin < 60) return t('cockpit.minutesAgo', { count: String(diffMin) });
    const diffH = Math.round(diffMin / 60);
    if (diffH < 24) return t('cockpit.hoursAgo', { count: String(diffH) });
    const diffD = Math.round(diffH / 24);
    return t('cockpit.daysAgo', { count: String(diffD) });
  }
}
