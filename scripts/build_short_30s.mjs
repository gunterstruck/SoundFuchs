// 30-Sekunden-YouTube-Short / Reel für SoundFuchs 2.1 (9:16, 1080x1920, 30 fps, H.264/AAC):
// - Maschine zuerst, Der Weg (1–5) mit laufendem Fuchs, 94 % GMIA, Hörlupe im Sternennacht-Modus, Geräusch-Briefing
// - 100 % wackelfrei, YouTube-Shorts-Safe-Zone, Pastell-Tag & Sternennacht
// - Ausgabe: release/soundfuchs-short-30s-de.mp4
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const outDir = path.join(repoRoot, "release");
const outMp4 = path.join(outDir, "soundfuchs-short-30s-de.mp4");
const sourceSvgPath = path.join(repoRoot, "public", "icons", "favicon.svg");
const musicPath = "C:\\Dev\\fuchs-familie\\seniorfuchs\\app\\src\\main\\res\\raw\\film_music.mp3";
const fontsDir = "C:\\Dev\\fuchs-familie\\seniorfuchs\\brand\\fonts";

fs.mkdirSync(outDir, { recursive: true });

let ffmpegPath = process.env.FFMPEG_PATH || "";
if (!ffmpegPath) {
  try {
    ffmpegPath = require("C:/Tools/ffmpeg/node_modules/ffmpeg-static");
  } catch {
    ffmpegPath = "ffmpeg";
  }
}

const browserCandidates = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const browserPath = browserCandidates.find((p) => fs.existsSync(p));
if (!browserPath) throw new Error("Weder Chrome noch Edge gefunden.");

const nunitoCss = [
  ["400", "nunito_regular.ttf"],
  ["600", "nunito_semibold.ttf"],
  ["700", "nunito_bold.ttf"],
  ["800", "nunito_extrabold.ttf"],
  ["900", "nunito_black.ttf"],
]
  .map(
    ([w, f]) =>
      `@font-face { font-family: "Nunito"; font-weight: ${w}; src: url("${pathToFileURL(path.join(fontsDir, f)).href}") format("truetype"); }`,
  )
  .join("\n");

const foxSvg = fs.readFileSync(sourceSvgPath, "utf8").replace(/<!--[\s\S]*?-->/g, "").trim();

const TOTAL_SECONDS = 30.0;
const FPS = 30;
const TOTAL_FRAMES = Math.round(TOTAL_SECONDS * FPS);

const stageHtml = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<style>
  ${nunitoCss}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px; height: 1920px; overflow: hidden;
    font-family: "Nunito", "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    background: #f8f7ff; color: #1e2448;
  }
  .stage {
    position: relative; width: 1080px; height: 1920px; overflow: hidden;
    background:
      radial-gradient(circle at 14% 10%, rgba(229, 219, 255, 0.85) 0%, transparent 45%),
      radial-gradient(circle at 86% 14%, rgba(255, 228, 196, 0.85) 0%, transparent 44%),
      radial-gradient(circle at 16% 62%, rgba(200, 247, 234, 0.72) 0%, transparent 46%),
      linear-gradient(180deg, #faf8ff 0%, #f6f9ff 52%, #fffbf4 100%);
  }
  .stage.night {
    background:
      radial-gradient(circle at 18% 12%, rgba(99, 102, 241, 0.28) 0%, transparent 48%),
      radial-gradient(circle at 86% 20%, rgba(45, 212, 191, 0.22) 0%, transparent 46%),
      linear-gradient(180deg, #081326 0%, #0b1931 55%, #071122 100%);
    color: #f1f5f9;
  }
  .brand-top {
    position: absolute; top: 132px; left: 0; right: 0;
    display: flex; align-items: center; justify-content: center; gap: 18px;
  }
  .brand-top .fox { width: 72px; height: 72px; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 26px rgba(15,118,110,0.28); }
  .brand-top .fox svg { width: 100%; height: 100%; display: block; }
  .brand-top .name { font-size: 46px; font-weight: 900; letter-spacing: -0.02em; }
  .brand-top .name em { font-style: normal; color: #0f766e; }
  .stage.night .brand-top .name em { color: #2dd4bf; }

  .headline-wrap { position: absolute; top: 236px; left: 72px; right: 72px; text-align: center; }
  .eyebrow {
    display: inline-block; padding: 8px 22px; border-radius: 999px;
    background: rgba(15,118,110,0.14); color: #0f766e;
    font-size: 26px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase;
    margin-bottom: 18px;
  }
  .stage.night .eyebrow { background: rgba(45,212,191,0.18); color: #2dd4bf; }
  h1 { font-size: 64px; line-height: 1.08; font-weight: 900; letter-spacing: -0.025em; color: #1e2448; }
  .stage.night h1 { color: #f8fafc; }
  .sub { margin-top: 16px; font-size: 31px; line-height: 1.35; font-weight: 700; color: #566085; }
  .stage.night .sub { color: #a6b7d0; }

  .phone-wrap {
    position: absolute; top: 580px; left: 50%; transform: translateX(-50%);
    width: 540px; height: 930px; border-radius: 64px;
    background: linear-gradient(145deg, #d8dee9, #9aa5b8 50%, #cbd5e1);
    padding: 12px; box-shadow: 0 36px 80px rgba(30,36,72,0.24);
  }
  .phone-bezel { width: 100%; height: 100%; border-radius: 54px; background: #111827; padding: 14px; position: relative; }
  .phone-notch { position: absolute; top: 24px; left: 50%; transform: translateX(-50%); width: 112px; height: 26px; border-radius: 999px; background: #0f172a; z-index: 4; }
  .phone-screen {
    width: 100%; height: 100%; border-radius: 42px; overflow: hidden;
    background: #f8f7ff; color: #1e2448; padding: 66px 26px 28px;
    display: flex; flex-direction: column; gap: 18px; position: relative;
  }
  .stage.night .phone-screen { background: #081326; color: #f1f5f9; }
  .home-bar { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); width: 148px; height: 7px; border-radius: 999px; background: rgba(100,116,139,0.45); }

  .card { background: #ffffff; border: 2px solid #ddd7f5; border-radius: 26px; padding: 22px; box-shadow: 0 10px 26px rgba(99,91,255,0.09); }
  .stage.night .card { background: #10203c; border-color: #253d66; }
  .card-title { font-size: 27px; font-weight: 900; margin-bottom: 8px; }
  .card-sub { font-size: 22px; font-weight: 700; color: #566085; line-height: 1.35; }
  .stage.night .card-sub { color: #a6b7d0; }
  .pill-btn { margin-top: 14px; width: 100%; padding: 18px 20px; border-radius: 20px; font-size: 25px; font-weight: 900; text-align: center; background: #c95d0a; color: #ffffff; }
  .stage.night .pill-btn { background: #f59e0b; color: #0f172a; }
  .chip-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .chip { padding: 8px 16px; border-radius: 999px; font-size: 20px; font-weight: 800; background: #e6faf6; color: #0f766e; }
  .stage.night .chip { background: rgba(45,212,191,0.18); color: #2dd4bf; }
  .chip.warm { background: #fff3e6; color: #c95d0a; }
  .stage.night .chip.warm { background: rgba(245,158,11,0.2); color: #fbbf24; }

  .score-row { display: flex; align-items: center; gap: 20px; margin-top: 10px; }
  .ring { width: 112px; height: 112px; border-radius: 50%; background: conic-gradient(#16a34a 0deg 338deg, #e2e8f0 338deg 360deg); display: grid; place-items: center; flex: none; }
  .ring span { width: 84px; height: 84px; border-radius: 50%; background: #fff; display: grid; place-items: center; font-size: 30px; font-weight: 900; color: #16a34a; }
  .stage.night .ring span { background: #10203c; color: #4ade80; }

  .cta-foot { position: absolute; bottom: 320px; left: 72px; right: 72px; text-align: center; }
  .url-pill { display: inline-block; padding: 16px 36px; border-radius: 999px; background: #0f766e; color: #ffffff; font-size: 32px; font-weight: 900; box-shadow: 0 14px 32px rgba(15,118,110,0.32); }
  .credits { position: absolute; bottom: 252px; left: 60px; right: 60px; text-align: center; font-size: 21px; font-weight: 700; color: #566085; }
  .stage.night .credits { color: #94a3b8; }
</style>
</head>
<body>
<div class="stage" id="stage">
  <div class="brand-top">
    <div class="fox">${foxSvg}</div>
    <div class="name">Sound<em>Fuchs</em></div>
  </div>
  <div class="headline-wrap">
    <div class="eyebrow" id="eyebrow"></div>
    <h1 id="headline"></h1>
    <p class="sub" id="sub"></p>
  </div>
  <div class="phone-wrap" id="phoneWrap">
    <div class="phone-bezel">
      <div class="phone-notch"></div>
      <div class="phone-screen" id="screen"></div>
      <div class="home-bar"></div>
    </div>
  </div>
  <div class="cta-foot" id="ctaFoot" style="display:none">
    <div class="url-pill">soundfuchs.vercel.app</div>
  </div>
  <div class="credits">100 % Offline-PWA · MIT Open Source · Vergleich statt Diagnose · Musik: CC BY 4.0</div>
</div>
<script>
const SCENES = [
  {
    end: 5.5, night: false,
    eyebrow: "Maschinenakustik per Handy",
    headline: "Klingt sie heute<br>anders als gestern?",
    sub: "Macht hörbar, was du meinst – 100 % offline.",
    html: \`
      <div class="card" style="border-color:#0f766e;">
        <div class="card-title">🎙 Pumpe 17 · Halle 2</div>
        <div class="card-sub">Direkt an der Maschine – kein Konto, keine Karte, kein Audio-Upload.</div>
        <div class="pill-btn">🎙 Jetzt prüfen</div>
      </div>
      <div class="card">
        <div class="card-title">🧭 Der Weg in 5 Schritten</div>
        <div class="card-sub">Mit geschwungener Linie, mitlaufendem Fuchs und Thorsten-Erklärung direkt in der App.</div>
        <div class="chip-row"><span class="chip">GMIA lokal</span><span class="chip warm">NFC · QR</span></div>
      </div>
    \`
  },
  {
    end: 11.5, night: false,
    eyebrow: "Schritt 1 & 2 · Lokal im Browser",
    headline: "Normalzustand<br>einmal aufnehmen.",
    sub: "GMIA merkt sich das Klangmuster – 0 Cloud.",
    html: \`
      <div class="card">
        <div class="card-title">🎙 Normalzustand gespeichert</div>
        <svg viewBox="0 0 360 110" width="100%" style="margin:12px 0;">
          <g fill="#0f766e">
            <rect x="18" y="38" width="12" height="34" rx="6"/><rect x="42" y="22" width="12" height="66" rx="6"/>
            <rect x="66" y="12" width="12" height="86" rx="6" fill="#d9468f"/><rect x="90" y="28" width="12" height="54" rx="6"/>
            <rect x="114" y="18" width="12" height="74" rx="6"/><rect x="138" y="8" width="12" height="94" rx="6" fill="#d9468f"/>
            <rect x="162" y="24" width="12" height="62" rx="6"/><rect x="186" y="32" width="12" height="46" rx="6"/>
            <rect x="210" y="14" width="12" height="82" rx="6" fill="#d9468f"/><rect x="234" y="26" width="12" height="58" rx="6"/>
            <rect x="258" y="20" width="12" height="70" rx="6"/><rect x="282" y="34" width="12" height="42" rx="6"/>
            <rect x="306" y="40" width="12" height="30" rx="6"/>
          </g>
        </svg>
        <div class="chip-row"><span class="chip">FFT + GMIA</span><span class="chip">Kein KI-Download</span></div>
      </div>
      <div class="card">
        <div class="card-title">⚖ Auch ohne Referenz</div>
        <div class="card-sub">Flotten-Check vergleicht baugleiche Maschinen direkt nebeneinander.</div>
      </div>
    \`
  },
  {
    end: 17.5, night: false,
    eyebrow: "Schritt 3 · Vergleich statt Diagnose",
    headline: "Objektiver Score<br>von 0 bis 100 %.",
    sub: "Die Brücke zwischen Bauchgefühl und Zahlen.",
    html: \`
      <div class="card">
        <div class="card-title">Pumpe 17 · Vergleich</div>
        <div class="score-row">
          <div class="ring"><span>94 %</span></div>
          <div>
            <div class="card-title" style="color:#16a34a;font-size:26px;">Unauffällig</div>
            <div class="card-sub">Klingt wie dein gespeicherter Normalzustand.</div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Meine Maschinen</div>
        <div class="card-sub">● Pumpe 17 · Halle 2 · 94 %<br>● Lüfter West · Halle 2 · 71 %<br>● Förderband A · Halle 1 · 96 %</div>
      </div>
    \`
  },
  {
    end: 23.5, night: true,
    eyebrow: "🌌 Sternennacht · Hörlupe & Briefing",
    headline: "Hören, was anders<br>klingt – und teilen.",
    sub: "Hörlupe, 2D/3D-Spektrogramm & Geräusch-Briefing.",
    html: \`
      <div class="card" style="border-color:#2dd4bf;">
        <div class="card-title" style="color:#2dd4bf;">🔎 Hörlupe &amp; Spektrogramm</div>
        <svg viewBox="0 0 360 120" width="100%" style="margin:10px 0;">
          <rect x="0" y="6" width="360" height="108" rx="16" fill="#071122"/>
          <path d="M12 88 Q 70 72, 130 76 T 205 28 T 275 72 T 348 80" fill="none" stroke="#2dd4bf" stroke-width="5" stroke-linecap="round"/>
          <rect x="166" y="14" width="76" height="92" rx="12" fill="#f59e0b" fill-opacity="0.22" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6 4"/>
          <circle cx="204" cy="34" r="8" fill="#fbbf24"/>
        </svg>
        <div class="chip-row"><span class="chip">Zeitlupe</span><span class="chip warm">2D / 3D</span></div>
      </div>
      <div class="card">
        <div class="card-title">📋 Geräusch-Briefing</div>
        <div class="card-sub">Kompakt für Fachpersonen oder deine eigene KI – du drückst selbst auf Senden.</div>
      </div>
    \`
  },
  {
    end: 30.5, night: false,
    eyebrow: "5 Sprachen · 100 % Offline-PWA",
    headline: "Macht hörbar,<br>was du meinst.",
    sub: "Einfach im Browser starten – kein App Store nötig.",
    cta: true,
    html: \`
      <div class="card" style="text-align:center; padding: 34px 24px;">
        <div style="width:128px;height:128px;margin:0 auto 20px;border-radius:30px;overflow:hidden;box-shadow:0 16px 36px rgba(15,118,110,0.28);">${foxSvg}</div>
        <div class="card-title" style="font-size:34px;">SoundFuchs 2.1</div>
        <div class="card-sub" style="font-size:24px;">Maschine zuerst · Der Weg in 5 Schritten · Pastell-Tag &amp; Sternennacht per Fuchskopf.</div>
        <div class="chip-row" style="justify-content:center; margin-top:20px;">
          <span class="chip">100 % Offline</span>
          <span class="chip warm">MIT Open Source</span>
          <span class="chip">5 Sprachen</span>
        </div>
      </div>
    \`
  }
];

let lastIdx = -1;
window.seekTo = function(sec) {
  let idx = SCENES.findIndex(s => sec < s.end);
  if (idx < 0) idx = SCENES.length - 1;
  const s = SCENES[idx];
  const stage = document.getElementById("stage");
  stage.classList.toggle("night", Boolean(s.night));
  if (idx !== lastIdx) {
    lastIdx = idx;
    document.getElementById("eyebrow").textContent = s.eyebrow;
    document.getElementById("headline").innerHTML = s.headline;
    document.getElementById("sub").textContent = s.sub;
    document.getElementById("screen").innerHTML = s.html;
    document.getElementById("ctaFoot").style.display = s.cta ? "block" : "none";
    document.getElementById("phoneWrap").style.height = s.cta ? "660px" : "930px";
  }
};
window.seekTo(0);
</script>
</body>
</html>`;

async function waitForPort(proc) {
  return new Promise((resolve, reject) => {
    let buf = "";
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        proc.stderr.off("data", onData);
        resolve(m[1]);
      }
    };
    proc.stderr.on("data", onData);
    proc.on("exit", (c) => reject(new Error("Chrome exited early: " + c)));
  });
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-short-"));
  const htmlPath = path.join(tmpDir, "stage.html");
  const userDataDir = path.join(tmpDir, "profile");
  fs.writeFileSync(htmlPath, stageHtml, "utf8");

  const chrome = spawn(browserPath, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--force-device-scale-factor=1", "--window-size=1080,1920", "--remote-debugging-port=0",
    `--user-data-dir=${userDataDir}`, pathToFileURL(htmlPath).href,
  ], { stdio: ["ignore", "ignore", "pipe"] });

  const ff = spawn(ffmpegPath, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "image2pipe", "-framerate", String(FPS), "-vcodec", "png", "-i", "-",
    "-stream_loop", "-1", "-i", musicPath,
    "-map", "0:v", "-map", "1:a",
    "-af", `atrim=0:${TOTAL_SECONDS.toFixed(2)},volume=0.38,afade=t=in:st=0:d=0.8,afade=t=out:st=${(TOTAL_SECONDS - 2.0).toFixed(2)}:d=2.0`,
    "-t", TOTAL_SECONDS.toFixed(2),
    "-c:v", "libx264", "-preset", "medium", "-crf", "18",
    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
    "-movflags", "+faststart", outMp4,
  ], { stdio: ["pipe", "ignore", "pipe"] });

  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr = (ffErr + d.toString()).slice(-1500); });
  const ffDone = new Promise((res, rej) =>
    ff.on("close", (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exit ${code}: ${ffErr}`)))),
  );

  let ws;
  try {
    const wsUrl = await waitForPort(chrome);
    const port = wsUrl.match(/:(\d+)\//)[1];
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find((t) => t.type === "page") || targets[0];
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

    let nextId = 1;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const { res, rej } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) rej(new Error(m.error.message));
        else res(m.result);
      }
    };
    const send = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = nextId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send("Emulation.setDeviceMetricsOverride", {
      width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false,
    });
    await new Promise((r) => setTimeout(r, 250));

    const cache = new Map();
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const sec = f / FPS;
      const key = sec < 5.5 ? 0 : sec < 11.5 ? 1 : sec < 17.5 ? 2 : sec < 23.5 ? 3 : 4;
      let buf = cache.get(key);
      if (!buf) {
        await send("Runtime.evaluate", { expression: `window.seekTo(${sec.toFixed(2)})` });
        await new Promise((r) => setTimeout(r, 80));
        const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
        buf = Buffer.from(shot.data, "base64");
        cache.set(key, buf);
      }
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
    await ffDone;
    console.log("OK:", outMp4, `${Math.round(fs.statSync(outMp4).size / 1024)} KB`);
  } finally {
    try { ws?.close(); } catch {}
    try { chrome.kill(); } catch {}
    await new Promise((r) => setTimeout(r, 300));
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
