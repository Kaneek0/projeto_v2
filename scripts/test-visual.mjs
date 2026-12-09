import { mkdirSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const args = new Set(process.argv.slice(2));
const UPDATE = args.has('--update');
const INCLUDE_TABS = args.has('--tabs');
const AUDIT_MOBILE = args.has('--audit-mobile');
const SKIP_MOBILE = args.has('--no-mobile');
const ONLY_MOBILE = args.has('--mobile');
const INVENTORY_ONLY = args.has('--inventory-only');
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
    const mobileBtns = Array.from(
      document.querySelectorAll('nav[aria-label="Navegação mobile"] button')
    );
    const desktopBtns = Array.from(
      document.querySelectorAll('nav[aria-label="Navegação principal"] button')
    );
    const visibleMobile = mobileBtns.find(
      (b) =>
        b.offsetParent !== null &&
        candidates.some((lbl) => (b.textContent || '').trim().includes(lbl))
    );
    const btn =
      visibleMobile ||
      desktopBtns.find((b) =>
        candidates.some((lbl) => (b.textContent || '').trim().includes(lbl))
      );
    if (btn) btn.click();
  }, labels);
}

async function selectSubTabByLabel(page, label) {
  await page.evaluate((lbl) => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const target = tabs.find(
      (el) => el.offsetParent !== null && (el.textContent || '').trim().includes(lbl)
    );
    if (target) target.click();
  }, label);
}

async function openDrawersAndSwap(page, { openSwap = false } = {}) {
  await page.evaluate(() => {
    const drawerBtns = Array.from(
      document.querySelectorAll('main button[aria-expanded="false"]')
    ).filter((btn) => {
      const txt = (btn.textContent || '').trim();
      const label = btn.getAttribute('aria-label') || '';
      return txt === 'Abrir' || label.startsWith('Abrir ');
    });
    for (const btn of drawerBtns) {
      if (!btn.getAttribute('aria-label')?.includes('troca de carta')) {
        btn.click();
      }
    }
  });
  await page.waitForTimeout(200);

  if (openSwap) {
    await page.evaluate(() => {
      const hasSwapOpen =
        document.querySelector('#swap-panel') ||
        document.querySelector('[data-testid^="deck-swap-drawer-"]');
      if (hasSwapOpen) return;
      const swapBtn = document.querySelector('button[aria-label*="troca de carta"]');
      if (swapBtn) swapBtn.click();
    });
    await page.waitForTimeout(250);
  }
}

async function inspectMobileLayout(page, { stepLabel }) {
  return page.evaluate((label) => {
    const docEl = document.documentElement;
    const docScrollWidth = docEl.scrollWidth;
    const docClientWidth = docEl.clientWidth;
    const hasDocOverflow = docScrollWidth > docClientWidth + 1;

    const overflowing = [];
    const allEls = Array.from(document.querySelectorAll('body *'));
    for (const el of allEls) {
      if (el instanceof SVGElement) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (style.overflowX !== 'visible') continue;
      const sw = el.scrollWidth;
      const cw = el.clientWidth;
      if (cw > 0 && sw > cw + 1) {
        const cls = typeof el.className === 'string' ? el.className : '';
        const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        overflowing.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          testId: el.getAttribute('data-testid') || null,
          scrollWidth: sw,
          clientWidth: cw,
          diff: sw - cw,
          className: cls.slice(0, 90),
          text,
        });
      }
    }

    const mobileNav = document.querySelector('nav[aria-label="Navegação mobile"]');
    let activeTabCheck = null;
    if (mobileNav && mobileNav.offsetParent !== null) {
      const navRect = mobileNav.getBoundingClientRect();
      const activeBtn = mobileNav.querySelector('[aria-current="page"]');
      if (activeBtn) {
        const btnRect = activeBtn.getBoundingClientRect();
        activeTabCheck = {
          label: (activeBtn.textContent || '').trim(),
          fullyVisible: btnRect.left >= navRect.left - 1 && btnRect.right <= navRect.right + 1,
          btnLeft: Math.round(btnRect.left),
          btnRight: Math.round(btnRect.right),
          navLeft: Math.round(navRect.left),
          navRight: Math.round(navRect.right),
        };
      }
    }

    const smallButtons = [];
    for (const btn of Array.from(document.querySelectorAll('main button'))) {
      const rect = btn.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.height < 39.5) {
        smallButtons.push({
          height: Math.round(rect.height),
          text: (btn.textContent || btn.getAttribute('aria-label') || '').trim().slice(0, 40),
        });
      }
    }

    const squishedCards = [];
    for (const el of Array.from(document.querySelectorAll('main span, main div, main p'))) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.width >= 90 || rect.height <= 0) continue;
      const text = (el.textContent || '').trim();
      const words = text.split(/\s+/).filter(Boolean);
      if (el.children.length === 0 && words.length >= 4 && rect.height > 72) {
        squishedCards.push({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          text: text.slice(0, 60),
        });
      }
    }

    return {
      stepLabel: label,
      docScrollWidth,
      docClientWidth,
      hasDocOverflow,
      overflowing: overflowing.slice(0, 12),
      activeTabCheck,
      smallButtonsCount: smallButtons.length,
      smallButtonsSample: smallButtons.slice(0, 5),
      squishedCards: squishedCards.slice(0, 5),
    };
  }, stepLabel);
}

async function verifySwapPanelLayout(page, { saveSwap360 = false } = {}) {
  const widths = [
    { width: 360, height: 800 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ];

  for (const vp of widths) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await setTheme(page, 'light');
    await selectTabByLabels(page, ['Simulador']);
    await page.waitForTimeout(450);

    await page.evaluate(() => {
      if (document.querySelector('#swap-panel')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
    });
    await page.waitForTimeout(200);

    const beforeRects = await page.evaluate(() => {
      const bays = Array.from(
        document.querySelectorAll('[data-testid="build-deck-bays-grid"] > div:not(#swap-panel)')
      );
      return bays.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          height: Math.round(r.height),
        };
      });
    });

    if (beforeRects.length !== 6) {
      throw new Error(`[swapPanelLayout ${vp.width}px] Esperava 6 baias, encontrou ${beforeRects.length}.`);
    }

    const activeIdx = await page.evaluate(() => {
      const bays = Array.from(
        document.querySelectorAll('[data-testid="build-deck-bays-grid"] > div:not(#swap-panel)')
      );
      for (let i = 0; i < bays.length; i++) {
        const btn = bays[i].querySelector('button[aria-label*="troca de carta"]');
        if (btn) {
          btn.click();
          return i;
        }
      }
      return -1;
    });

    if (activeIdx < 0) {
      throw new Error(`[swapPanelLayout ${vp.width}px] Nenhum botão Trocar encontrado.`);
    }
    await page.waitForTimeout(250);

    const check = await page.evaluate((idx) => {
      const panel = document.querySelector('#swap-panel');
      if (!panel) return { error: '#swap-panel não abriu' };

      const bays = Array.from(
        document.querySelectorAll('[data-testid="build-deck-bays-grid"] > div:not(#swap-panel)')
      );
      const afterRects = bays.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          height: Math.round(r.height),
        };
      });

      const pRect = panel.getBoundingClientRect();
      const closeBtn = panel.querySelector('button[aria-label="Fechar painel de troca"]');
      const closeRect = closeBtn ? closeBtn.getBoundingClientRect() : null;

      const altCards = Array.from(panel.querySelectorAll('.grid > div'));
      const altAlignments = altCards.map((card) => {
        const info = card.children[0]?.getBoundingClientRect();
        const action = card.children[1]?.getBoundingClientRect();
        return info && action
          ? {
              sameRowRight:
                action.left >= info.right - 2 &&
                action.top < info.bottom &&
                info.top < action.bottom,
            }
          : null;
      });

      return {
        afterRects,
        panelRect: {
          top: Math.round(pRect.top),
          bottom: Math.round(pRect.bottom),
        },
        closeSize: closeRect
          ? { width: Math.round(closeRect.width), height: Math.round(closeRect.height) }
          : null,
        altAlignments,
        activeTop: afterRects[idx]?.top,
      };
    }, activeIdx);

    if (check.error) {
      throw new Error(`[swapPanelLayout ${vp.width}px] ${check.error}`);
    }

    for (let i = 0; i < beforeRects.length; i++) {
      const diff = Math.abs(check.afterRects[i].height - beforeRects[i].height);
      if (diff > 1) {
        throw new Error(
          `[swapPanelLayout ${vp.width}px] Baia ${i + 1} mudou de altura (${beforeRects[i].height}px -> ${check.afterRects[i].height}px).`
        );
      }
    }

    const sameRowBays = check.afterRects.filter((r) => Math.abs(r.top - check.activeTop) < 12);
    const rowBottom = Math.max(...sameRowBays.map((r) => r.bottom));
    if (check.panelRect.top < rowBottom - 2) {
      throw new Error(
        `[swapPanelLayout ${vp.width}px] Painel (${check.panelRect.top}) não ficou abaixo da fileira (${rowBottom}).`
      );
    }

    const nextRowBays = check.afterRects.filter((r) => r.top > check.activeTop + 12);
    if (nextRowBays.length > 0) {
      const nextRowTop = Math.min(...nextRowBays.map((r) => r.top));
      if (nextRowTop < check.panelRect.bottom - 2) {
        throw new Error(
          `[swapPanelLayout ${vp.width}px] Fileira seguinte (${nextRowTop}) sobrepôs o painel (${check.panelRect.bottom}).`
        );
      }
    }

    if (!check.closeSize || check.closeSize.width < 40 || check.closeSize.height < 40) {
      throw new Error(
        `[swapPanelLayout ${vp.width}px] Botão fechar menor que 40px: ${JSON.stringify(check.closeSize)}`
      );
    }

    if (vp.width === 360) {
      const brokenAlt = check.altAlignments.find((a) => !a || !a.sameRowRight);
      if (brokenAlt) {
        throw new Error(
          `[swapPanelLayout 360px] Alternativa não manteve ação à direita na mesma linha.`
        );
      }
      if (saveSwap360) {
        await page.evaluate(() => {
          const panel = document.querySelector('#swap-panel');
          if (panel) {
            const top = panel.getBoundingClientRect().top + window.scrollY - 116;
            window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
          }
        });
        await page.waitForTimeout(200);
        await captureTo(page, 'mobile-360-swap-panel-light.png');
        await setTheme(page, 'dark');
        await page.waitForTimeout(200);
        await captureTo(page, 'mobile-360-swap-panel-dark.png');
        await setTheme(page, 'light');
      }
    }

    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const closedByEsc = await page.evaluate(() => !document.querySelector('#swap-panel'));
    if (!closedByEsc) {
      throw new Error(`[swapPanelLayout ${vp.width}px] Escape não fechou #swap-panel.`);
    }

    console.log(
      `[swapPanelLayout ${vp.width}px] OK: altura das 6 baias preservada e #swap-panel abaixo da fileira.`
    );
  }
}

async function verifyUmaStatsLayout(page, { saveBaselines = false } = {}) {
  const configs = [
    { name: 'desktop-1280', width: 1280, height: 800 },
    { name: 'inventory-umas-1427', width: 1427, height: 814 },
    { name: 'mobile-360-inventory', width: 360, height: 800 },
  ];

  for (const cfg of configs) {
    await page.setViewportSize({ width: cfg.width, height: cfg.height });
    await selectTabByLabels(page, ['Inventário']);
    await page.waitForTimeout(350);

    for (const theme of ['light', 'dark']) {
      await setTheme(page, theme);
      await page.evaluate((name) => {
        if (name === 'desktop-1280') {
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          const firstCard = document.querySelector('h4')?.closest('.rounded-card');
          if (firstCard) {
            firstCard.scrollIntoView({ block: 'center', behavior: 'instant' });
          }
        }
      }, cfg.name);
      await page.waitForTimeout(200);

      const check = await page.evaluate(() => {
        const docEl = document.documentElement;
        const hasDocOverflow = docEl.scrollWidth > docEl.clientWidth + 1;
        const lists = Array.from(document.querySelectorAll('[role="list"]'));
        const invalidLists = [];
        const overflows = [];
        const cardHeights = [];

        for (const list of lists) {
          const items = Array.from(list.querySelectorAll('[role="listitem"]'));
          if (items.length !== 5) {
            invalidLists.push(items.length);
          }
          for (const el of list.querySelectorAll('[role="listitem"], span')) {
            if (el.scrollWidth > el.clientWidth + 1) {
              overflows.push({
                text: (el.textContent || '').trim(),
                sw: el.scrollWidth,
                cw: el.clientWidth,
              });
            }
          }
          const card = list.closest('.rounded-card');
          if (card) {
            cardHeights.push(Math.round(card.getBoundingClientRect().height));
          }
        }

        return {
          hasDocOverflow,
          listCount: lists.length,
          invalidLists,
          overflows,
          cardHeights,
        };
      });

      if (check.hasDocOverflow) {
        throw new Error(`[umaStats ${cfg.name}-${theme}] Rolagem horizontal no documento.`);
      }
      if (check.listCount === 0 || check.invalidLists.length > 0) {
        throw new Error(
          `[umaStats ${cfg.name}-${theme}] Listas de status inválidas: count=${check.listCount}, items=${JSON.stringify(check.invalidLists)}`
        );
      }
      if (check.overflows.length > 0) {
        throw new Error(
          `[umaStats ${cfg.name}-${theme}] Estouro horizontal na faixa de status: ${JSON.stringify(check.overflows)}`
        );
      }
      if (cfg.width >= 1280) {
        const tooTall = check.cardHeights.find((h) => h > 715);
        if (tooTall) {
          throw new Error(
            `[umaStats ${cfg.name}-${theme}] Card de Uma ultrapassou altura esperada (${tooTall}px > 715px).`
          );
        }
      }

      if (saveBaselines) {
        await captureTo(page, `${cfg.name}-${theme}.png`);
      }
    }

    console.log(`[umaStats ${cfg.width}x${cfg.height}] OK: 5 linhas sem estouro nos 2 temas.`);
  }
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
    previewProc = spawn(
      process.execPath,
      [resolve(process.cwd(), 'node_modules/vite/bin/vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4173'],
      { stdio: 'ignore' }
    );
    await waitForServer(TARGET_URL);
  }

  browser = await launchBrowser();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  if (INVENTORY_ONLY) {
    await verifyUmaStatsLayout(page, { saveBaselines: true });
  }

  if (!INVENTORY_ONLY && !ONLY_MOBILE) {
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
  }

  if (!INVENTORY_ONLY && !SKIP_MOBILE) {
    const mobileViewports = [
      { width: 320, height: 700 },
      { width: 360, height: 800 },
      { width: 390, height: 844 },
    ];
    const mobileTabs = [
      {
        id: 'inventory',
        navigate: async () => {
          await selectTabByLabels(page, ['Inventário']);
        },
        openDrawers: true,
      },
      {
        id: 'build',
        navigate: async () => {
          await selectTabByLabels(page, ['Simulador']);
        },
        openDrawers: true,
        openSwap: true,
      },
      {
        id: 'arena',
        navigate: async () => {
          await selectTabByLabels(page, ['Team Trials']);
        },
        openDrawers: true,
      },
      {
        id: 'compare',
        navigate: async () => {
          await selectTabByLabels(page, ['Cartas & Meta', 'Comparador']);
          await page.waitForTimeout(300);
          await selectSubTabByLabel(page, 'Analisar & Comparar Cartas');
        },
        openDrawers: true,
      },
      {
        id: 'priorities',
        navigate: async () => {
          await selectTabByLabels(page, ['Cartas & Meta', 'Comparador']);
          await page.waitForTimeout(300);
          await selectSubTabByLabel(page, 'Guia de Upgrades');
        },
        openDrawers: true,
      },
      {
        id: 'scenarios',
        navigate: async () => {
          await selectTabByLabels(page, ['Cenários']);
        },
        openDrawers: true,
      },
      {
        id: 'info',
        navigate: async () => {
          await page.evaluate(() => {
            const btn = document.querySelector('button[aria-label="Informações, Banco e Fontes"]');
            if (btn) btn.click();
          });
        },
        openDrawers: true,
      },
    ];

    const mobileFailures = [];
    const mobileFindings = [];

    for (const vp of mobileViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const theme of ['light', 'dark']) {
        await setTheme(page, theme);
        for (const tab of mobileTabs) {
          await tab.navigate();
          await page.waitForTimeout(450);
          if (tab.openDrawers) {
            await openDrawersAndSwap(page, { openSwap: Boolean(tab.openSwap) });
          }

          const stepLabel = `${vp.width}x${vp.height}-${tab.id}-${theme}`;
          const diag = await inspectMobileLayout(page, { stepLabel });
          mobileFindings.push(diag);

          if (diag.hasDocOverflow) {
            mobileFailures.push(
              `[${stepLabel}] scrollWidth (${diag.docScrollWidth}) > clientWidth (${diag.docClientWidth}); ` +
                `estouros: ${JSON.stringify(diag.overflowing)}`
            );
          }

          const shouldSaveBaseline =
            vp.width === 360 || !UPDATE || tab.id === 'build' || tab.id === 'compare';
          if (shouldSaveBaseline) {
            await captureTo(page, `mobile-${vp.width}-${tab.id}-${theme}.png`);
          }
        }
      }
    }

    console.log('=== RESUMO AUDITORIA MOBILE ===');
    for (const f of mobileFindings) {
      const issues = [];
      if (f.hasDocOverflow) issues.push(`DOC_OVERFLOW(${f.docScrollWidth}>${f.docClientWidth})`);
      if (f.overflowing.length) issues.push(`ELS_OVERFLOW(${f.overflowing.length})`);
      if (f.activeTabCheck && !f.activeTabCheck.fullyVisible) {
        issues.push(`TAB_CLIPPED(${f.activeTabCheck.label})`);
      }
      if (f.squishedCards.length) issues.push(`SQUISHED(${f.squishedCards.length})`);
      if (issues.length > 0 || f.smallButtonsCount > 0) {
        console.log(
          `${f.stepLabel}: ${issues.join(', ') || 'OK_WIDTH'} | btn<40px=${f.smallButtonsCount}` +
            (f.overflowing.length
              ? ` | firstOverflow=${f.overflowing[0].tag}.${f.overflowing[0].className.slice(0, 40)}(${f.overflowing[0].scrollWidth}>${f.overflowing[0].clientWidth})`
              : '') +
            (f.squishedCards.length
              ? ` | squishedSample="${f.squishedCards[0].text}"(${f.squishedCards[0].width}x${f.squishedCards[0].height})`
              : '')
        );
      }
    }

    if (mobileFailures.length > 0 && !AUDIT_MOBILE) {
      throw new Error(
        `Falha de rolagem horizontal no mobile em ${mobileFailures.length} passo(s):\n` +
          mobileFailures.join('\n')
      );
    }
  }

  if (!INVENTORY_ONLY) {
    await verifyUmaStatsLayout(page, { saveBaselines: true });
    await verifySwapPanelLayout(page, { saveSwap360: true });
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
