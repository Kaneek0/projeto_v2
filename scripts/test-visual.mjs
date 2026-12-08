import { mkdirSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const args = new Set(process.argv.slice(2));
const UPDATE = args.has('--update');
const INCLUDE_TABS = args.has('--tabs');
const BASE_DIR = resolve(process.cwd(), 'docs/visual-baselines');
const OUT_DIR = UPDATE ? BASE_DIR : resolve(BASE_DIR, 'latest');
const URL_ARG = process.argv.find((a) => a.startsWith('--url='));
const TARGET_URL = URL_ARG ? URL_ARG.slice(6) : 'http://127.0.0.1:4173';
const SHOULD_START_PREVIEW = !URL_ARG;

mkdirSync(OUT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // aguardando servidor subir
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Servidor em ${url} não respondeu em ${timeoutMs}ms.`);
}

async function launchBrowser() {
  const envExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (envExecutable && existsSync(envExecutable)) {
    return chromium.launch({ headless: true, executablePath: envExecutable });
  }
  try {
    return await chromium.launch({ headless: true });
  } catch (err) {
    const containerShell = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
    if (existsSync(containerShell)) {
      return chromium.launch({ headless: true, executablePath: containerShell });
    }
    throw err;
  }
}

async function setTheme(page, theme) {
  const wantDark = theme === 'dark';
  await page.emulateMedia({ colorScheme: wantDark ? 'dark' : 'light' });
  await page.evaluate((nextTheme) => {
    const dark = nextTheme === 'dark';
    localStorage.setItem('umaoptima_theme', nextTheme);
    document.documentElement.classList.toggle('dark', dark);
    window.dispatchEvent(new Event('carotlabs-theme-sync'));
  }, theme);
  await page.waitForTimeout(200);
}

async function selectTabByLabels(page, labels) {
  await page.evaluate((candidates) => {
    const btns = Array.from(document.querySelectorAll('nav[aria-label="Navegação principal"] button'));
    const btn = btns.find((b) =>
      candidates.some((lbl) => (b.textContent || '').trim().includes(lbl))
    );
    if (btn) btn.click();
  }, labels);
}

async function captureTo(page, fileName) {
  const filePath = resolve(OUT_DIR, fileName);
  await page.screenshot({ path: filePath, timeout: 20000 });
  if (!existsSync(filePath) || statSync(filePath).size < 1000) {
    throw new Error(`Captura inválida ou vazia: ${filePath}`);
  }
  console.log(`Capturado: ${filePath}`);
}

let previewProc = null;
let browser = null;

try {
  if (SHOULD_START_PREVIEW) {
    previewProc = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173'], {
      stdio: 'ignore',
    });
    await waitForServer(TARGET_URL);
  }

  browser = await launchBrowser();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  // Matriz oficial: 375px, 768px e 1280px nos temas claro (Dia) e escuro (Noite)
  const captures = [
    { name: 'mobile-375-light.png', width: 375, height: 812, theme: 'light' },
    { name: 'mobile-375-dark.png', width: 375, height: 812, theme: 'dark' },
    { name: 'tablet-768-light.png', width: 768, height: 1024, theme: 'light' },
    { name: 'tablet-768-dark.png', width: 768, height: 1024, theme: 'dark' },
    { name: 'desktop-1280-light.png', width: 1280, height: 800, theme: 'light' },
    { name: 'desktop-1280-dark.png', width: 1280, height: 800, theme: 'dark' },
  ];

  for (const cap of captures) {
    await page.setViewportSize({ width: cap.width, height: cap.height });
    await setTheme(page, cap.theme);
    await page.waitForTimeout(250);
    await captureTo(page, cap.name);
  }

  if (INCLUDE_TABS) {
    // Aba Build (Simulador) nos 3 viewports oficiais (375, 768, 1280) em claro e escuro
    await selectTabByLabels(page, ['Simulador']);
    await page.waitForTimeout(500);
    const buildViewports = [
      { suffix: '-375', width: 375, height: 812 },
      { suffix: '-768', width: 768, height: 1024 },
      { suffix: '', width: 1280, height: 800 },
    ];
    for (const vp of buildViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const theme of ['light', 'dark']) {
        await setTheme(page, theme);
        await page.waitForTimeout(200);
        await captureTo(page, `tab-build${vp.suffix}-${theme}.png`);
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    const tabCaptures = [
      { id: 'arena', labels: ['Team Trials'] },
      { id: 'compare', labels: ['Cartas & Meta', 'Comparador'] },
      { id: 'scenarios', labels: ['Cenários'] },
    ];
    for (const tab of tabCaptures) {
      await selectTabByLabels(page, tab.labels);
      await page.waitForTimeout(500);
      for (const theme of ['light', 'dark']) {
        await setTheme(page, theme);
        await page.waitForTimeout(200);
        await captureTo(page, `tab-${tab.id}-${theme}.png`);
      }
    }
  }

  console.log(
    UPDATE
      ? 'Baselines visuais atualizados em docs/visual-baselines/.'
      : 'Capturas visuais salvas em docs/visual-baselines/latest/.'
  );
} finally {
  if (browser) {
    await browser.close();
  }
  if (previewProc) {
    previewProc.kill('SIGTERM');
  }
}
