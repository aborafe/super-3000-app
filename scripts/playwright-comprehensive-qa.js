#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE_URL = 'http://127.0.0.1:8000/';
const VIEWPORTS = [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'mobile-375x812', width: 375, height: 812 },
];

const OUT_ROOT = path.resolve(
  process.cwd(),
  'qa-artifacts',
  `playwright-qa-${new Date().toISOString().replace(/[:.]/g, '-')}`
);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function slug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';
}

function normalizeUrl(url) {
  try {
    const parsed = new URL(url);
    const normalizedPath =
      parsed.pathname.length > 1 && parsed.pathname.endsWith('/')
        ? parsed.pathname.slice(0, -1)
        : parsed.pathname;
    return `${parsed.origin}${normalizedPath}${parsed.search}${parsed.hash}`;
  } catch {
    return String(url || '');
  }
}

const BASE_NORMALIZED = normalizeUrl(BASE_URL);

function isBaseUrl(url) {
  return normalizeUrl(url) === BASE_NORMALIZED;
}

async function safeGoto(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(400);
}

async function collectInventory(page) {
  return page.evaluate(() => {
    const interactiveSelector =
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], summary, video, audio, [onclick], [tabindex]:not([tabindex="-1"])';

    const visible = (el) => {
      if (!el) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const cssPath = (el) => {
      if (!el || el.nodeType !== 1) return '';
      if (el.id) {
        return `#${CSS.escape(el.id)}`;
      }

      const segments = [];
      let current = el;
      while (current && current.nodeType === 1) {
        const tag = current.nodeName.toLowerCase();
        let index = 1;
        let sibling = current;
        while (sibling.previousElementSibling) {
          sibling = sibling.previousElementSibling;
          if (sibling.nodeName.toLowerCase() === tag) {
            index += 1;
          }
        }
        segments.unshift(`${tag}:nth-of-type(${index})`);
        if (current.parentElement && current.parentElement.id) {
          segments.unshift(`#${CSS.escape(current.parentElement.id)}`);
          break;
        }
        current = current.parentElement;
      }
      return segments.join(' > ');
    };

    const items = [];
    const seen = new Set();
    document.querySelectorAll(interactiveSelector).forEach((el, index) => {
      if (!visible(el)) return;
      const selector = cssPath(el);
      if (!selector || seen.has(selector)) return;
      seen.add(selector);

      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      const rect = el.getBoundingClientRect();
      items.push({
        index,
        selector,
        tag: el.tagName,
        type: (el.getAttribute('type') || '').toLowerCase(),
        role: el.getAttribute('role') || '',
        text: text.slice(0, 160),
        ariaLabel: el.getAttribute('aria-label') || '',
        placeholder: el.getAttribute('placeholder') || '',
        href: el.getAttribute('href') || '',
        name: el.getAttribute('name') || '',
        id: el.getAttribute('id') || '',
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
    });

    const forms = [];
    const formSeen = new Set();
    document.querySelectorAll('form').forEach((form) => {
      if (!visible(form)) return;
      const selector = cssPath(form);
      if (!selector || formSeen.has(selector)) return;
      formSeen.add(selector);
      forms.push({
        selector,
        id: form.getAttribute('id') || '',
        name: form.getAttribute('name') || '',
        action: form.getAttribute('action') || '',
        method: (form.getAttribute('method') || 'get').toLowerCase(),
      });
    });

    const searchInputs = [];
    document
      .querySelectorAll(
        'input[type="search"], input[name*="search" i], input[id*="search" i], input[placeholder*="search" i], input[name="q"], [role="search"] input'
      )
      .forEach((input) => {
        if (!visible(input)) return;
        const selector = cssPath(input);
        if (!selector) return;
        searchInputs.push({
          selector,
          placeholder: input.getAttribute('placeholder') || '',
          name: input.getAttribute('name') || '',
          id: input.getAttribute('id') || '',
        });
      });

    const media = [];
    document.querySelectorAll('video, audio').forEach((node) => {
      if (!visible(node)) return;
      const selector = cssPath(node);
      if (!selector) return;
      media.push({
        selector,
        tag: node.tagName,
        controls: node.hasAttribute('controls'),
        autoplay: node.hasAttribute('autoplay'),
        muted: node.hasAttribute('muted'),
      });
    });

    const brokenImages = [];
    document.querySelectorAll('img').forEach((img) => {
      if (!visible(img)) return;
      if (!img.complete || img.naturalWidth === 0) {
        brokenImages.push({
          src: img.getAttribute('src') || '',
          alt: img.getAttribute('alt') || '',
        });
      }
    });

    const suspiciousClickables = [];
    document.querySelectorAll('a[href], button, [role="button"], [role="link"]').forEach((el) => {
      if (!visible(el)) return;
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      const hasIcon = !!el.querySelector('svg, img, i, use');
      const aria = el.getAttribute('aria-label') || '';
      if (!text && !hasIcon && !aria) {
        suspiciousClickables.push({
          selector: cssPath(el),
          tag: el.tagName,
        });
      }
    });

    return {
      items,
      forms,
      searchInputs,
      media,
      brokenImages,
      suspiciousClickables,
    };
  });
}

function inputValueForType(type, index) {
  if (type === 'email') return `qa.user${index}@example.com`;
  if (type === 'tel') return '01000000000';
  if (type === 'number') return '5';
  if (type === 'url') return 'https://example.com';
  if (type === 'password') return 'QaPass123!';
  if (type === 'date') return '2026-02-23';
  return `qa sample ${index}`;
}

async function maybeReturnToBase(page, result) {
  const current = page.url();
  if (!isBaseUrl(current)) {
    result.navigatedTo = current;
    result.navigatedAway = true;
    await safeGoto(page, BASE_URL);
    result.returnedToBase = true;
  }
}

async function runSearchTests(page, viewportDir) {
  const tests = [];
  await safeGoto(page, BASE_URL);
  const searchSelectorCandidates = [
    'input[type="search"]',
    'input[name*="search" i]',
    'input[id*="search" i]',
    'input[placeholder*="search" i]',
    'input[name="q"]',
    '[role="search"] input',
  ];

  let selector = null;
  for (const candidate of searchSelectorCandidates) {
    const loc = page.locator(candidate).first();
    if ((await loc.count()) === 0) continue;
    const visible = await loc.isVisible().catch(() => false);
    if (visible) {
      selector = candidate;
      break;
    }
  }

  if (!selector) {
    tests.push({
      name: 'search-input-detection',
      status: 'failed',
      details: 'No visible search input found.',
    });
    return tests;
  }

  // Enter key test
  {
    const name = 'search-submit-enter';
    const result = { name, status: 'passed', selector };
    await safeGoto(page, BASE_URL);
    const input = page.locator(selector).first();
    const before = path.join(viewportDir, `${name}-before.png`);
    const after = path.join(viewportDir, `${name}-after.png`);

    try {
      await input.scrollIntoViewIfNeeded();
      await input.click({ timeout: 5000 });
      await input.fill('brake oil');
      await input.screenshot({ path: before }).catch(async () => {
        await page.screenshot({ path: before, fullPage: true });
      });
      await input.press('Enter');
      await page.waitForTimeout(1000);
      result.afterUrl = page.url();
      await maybeReturnToBase(page, result);
      await page.screenshot({ path: after, fullPage: true });
      result.beforeScreenshot = before;
      result.afterScreenshot = after;
    } catch (error) {
      result.status = 'failed';
      result.error = error instanceof Error ? error.message : String(error);
      await page.screenshot({ path: after, fullPage: true }).catch(() => {});
      result.afterScreenshot = after;
    }
    tests.push(result);
  }

  // Button click test
  {
    const name = 'search-submit-button-click';
    const result = { name, status: 'passed', selector };
    await safeGoto(page, BASE_URL);
    const input = page.locator(selector).first();
    const before = path.join(viewportDir, `${name}-before.png`);
    const after = path.join(viewportDir, `${name}-after.png`);

    try {
      await input.scrollIntoViewIfNeeded();
      await input.click({ timeout: 5000 });
      await input.fill('brake oil');
      await input.screenshot({ path: before }).catch(async () => {
        await page.screenshot({ path: before, fullPage: true });
      });

      let submit = page
        .locator('form button[type="submit"], form input[type="submit"], button[type="submit"], input[type="submit"]')
        .first();

      if ((await submit.count()) === 0 || !(await submit.isVisible().catch(() => false))) {
        result.status = 'failed';
        result.error = 'No visible submit button found to test search submission by click.';
      } else {
        await submit.scrollIntoViewIfNeeded();
        await submit.click({ timeout: 5000 });
        await page.waitForTimeout(1000);
        result.afterUrl = page.url();
        await maybeReturnToBase(page, result);
      }

      await page.screenshot({ path: after, fullPage: true });
      result.beforeScreenshot = before;
      result.afterScreenshot = after;
    } catch (error) {
      result.status = 'failed';
      result.error = error instanceof Error ? error.message : String(error);
      await page.screenshot({ path: after, fullPage: true }).catch(() => {});
      result.afterScreenshot = after;
    }
    tests.push(result);
  }

  return tests;
}

async function runFormTests(page, forms, viewportDir) {
  const results = [];

  for (let i = 0; i < forms.length; i += 1) {
    const form = forms[i];
    const name = `form-${i + 1}`;
    const result = {
      name,
      selector: form.selector,
      method: form.method,
      action: form.action,
      status: 'passed',
    };

    const before = path.join(viewportDir, `${name}-before-submit.png`);
    const after = path.join(viewportDir, `${name}-after-submit.png`);

    try {
      await safeGoto(page, BASE_URL);
      const formLocator = page.locator(form.selector).first();
      if ((await formLocator.count()) === 0) {
        result.status = 'failed';
        result.error = 'Form not found on revisit.';
        results.push(result);
        continue;
      }

      await formLocator.scrollIntoViewIfNeeded();
      await page.evaluate((formSelector) => {
        const formNode = document.querySelector(formSelector);
        if (!formNode) return;
        const controls = Array.from(formNode.querySelectorAll('input, textarea, select'));
        let textIndex = 0;

        for (const el of controls) {
          if (!(el instanceof HTMLElement)) continue;
          const tag = el.tagName.toLowerCase();
          if (el.hasAttribute('disabled')) continue;

          if (tag === 'input') {
            const input = el;
            const type = (input.getAttribute('type') || 'text').toLowerCase();
            if (type === 'hidden' || type === 'submit' || type === 'button' || type === 'reset' || type === 'file')
              continue;

            if (type === 'checkbox' || type === 'radio') {
              input.checked = true;
              input.dispatchEvent(new Event('change', { bubbles: true }));
              continue;
            }

            let value = `qa sample ${textIndex + 1}`;
            if (type === 'email') value = `qa.form${textIndex + 1}@example.com`;
            if (type === 'tel') value = '01000000000';
            if (type === 'number') value = '7';
            if (type === 'url') value = 'https://example.com';
            if (type === 'password') value = 'QaPass123!';
            if (type === 'date') value = '2026-02-23';
            input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            textIndex += 1;
            continue;
          }

          if (tag === 'textarea') {
            el.value = `qa textarea sample ${textIndex + 1}`;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            textIndex += 1;
            continue;
          }

          if (tag === 'select') {
            const select = el;
            const options = Array.from(select.options).filter((opt) => !opt.disabled && opt.value !== '');
            if (options.length > 0) {
              select.value = options[0].value;
              select.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
        }
      }, form.selector);

      await page.screenshot({ path: before, fullPage: true });

      const submit = page
        .locator(`${form.selector} button[type="submit"], ${form.selector} input[type="submit"], ${form.selector} button:not([type])`)
        .first();

      if ((await submit.count()) === 0 || !(await submit.isVisible().catch(() => false))) {
        result.status = 'failed';
        result.error = 'No visible submit control found in form.';
      } else {
        await submit.scrollIntoViewIfNeeded();
        await submit.click({ timeout: 7000 });
        await page.waitForTimeout(1200);
        result.afterUrl = page.url();
        await maybeReturnToBase(page, result);
      }

      await page.screenshot({ path: after, fullPage: true });
      result.beforeScreenshot = before;
      result.afterScreenshot = after;
    } catch (error) {
      result.status = 'failed';
      result.error = error instanceof Error ? error.message : String(error);
      await page.screenshot({ path: after, fullPage: true }).catch(() => {});
      result.afterScreenshot = after;
    }

    results.push(result);
  }

  return results;
}

async function runMediaTests(page, mediaItems, viewportDir) {
  const results = [];

  for (let i = 0; i < mediaItems.length; i += 1) {
    const media = mediaItems[i];
    const name = `media-${i + 1}-${media.tag.toLowerCase()}`;
    const result = {
      name,
      selector: media.selector,
      tag: media.tag,
      status: 'passed',
    };

    const before = path.join(viewportDir, `${name}-before.png`);
    const after = path.join(viewportDir, `${name}-after.png`);

    try {
      await safeGoto(page, BASE_URL);
      const loc = page.locator(media.selector).first();
      if ((await loc.count()) === 0) {
        result.status = 'failed';
        result.error = 'Media element not found on revisit.';
        results.push(result);
        continue;
      }

      await loc.scrollIntoViewIfNeeded();
      await loc.screenshot({ path: before }).catch(async () => {
        await page.screenshot({ path: before, fullPage: true });
      });

      await loc.click({ timeout: 5000 }).catch(() => {});
      const playState = await loc.evaluate(async (el) => {
        if (!(el instanceof HTMLMediaElement)) return { isMedia: false };
        let started = false;
        let playError = '';
        try {
          if (el.paused) {
            await el.play();
          }
          await new Promise((resolve) => setTimeout(resolve, 500));
          started = !el.paused;
        } catch (error) {
          playError = error instanceof Error ? error.message : String(error);
        }
        return {
          isMedia: true,
          paused: el.paused,
          currentTime: el.currentTime,
          started,
          playError,
        };
      });

      result.playState = playState;
      if (playState && playState.isMedia && !playState.started) {
        result.status = 'failed';
      }

      await page.screenshot({ path: after, fullPage: true });
      result.beforeScreenshot = before;
      result.afterScreenshot = after;
      await maybeReturnToBase(page, result);
    } catch (error) {
      result.status = 'failed';
      result.error = error instanceof Error ? error.message : String(error);
      await page.screenshot({ path: after, fullPage: true }).catch(() => {});
      result.afterScreenshot = after;
    }

    results.push(result);
  }

  return results;
}

async function testInteractiveItem(page, item, viewportDir, idx) {
  const descriptor = slug(`${item.tag}-${item.type || ''}-${item.text || item.ariaLabel || item.placeholder || item.href || idx}`);
  const before = path.join(viewportDir, `interactive-${String(idx + 1).padStart(3, '0')}-${descriptor}-before.png`);
  const after = path.join(viewportDir, `interactive-${String(idx + 1).padStart(3, '0')}-${descriptor}-after.png`);

  const result = {
    index: idx + 1,
    selector: item.selector,
    tag: item.tag,
    type: item.type,
    text: item.text,
    href: item.href,
    ariaLabel: item.ariaLabel,
    placeholder: item.placeholder,
    status: 'passed',
    beforeScreenshot: before,
    afterScreenshot: after,
  };

  try {
    await safeGoto(page, BASE_URL);
    const loc = page.locator(item.selector).first();
    if ((await loc.count()) === 0) {
      result.status = 'failed';
      result.error = 'Element not found on revisit.';
      await page.screenshot({ path: after, fullPage: true });
      return result;
    }

    const isVisible = await loc.isVisible().catch(() => false);
    if (!isVisible) {
      result.status = 'failed';
      result.error = 'Element became hidden before interaction.';
      await page.screenshot({ path: after, fullPage: true });
      return result;
    }

    await loc.scrollIntoViewIfNeeded();
    await loc.screenshot({ path: before }).catch(async () => {
      await page.screenshot({ path: before, fullPage: true });
    });

    const popupPromise = page.waitForEvent('popup', { timeout: 2500 }).catch(() => null);
    const type = (item.type || '').toLowerCase();
    const tag = (item.tag || '').toLowerCase();
    const looksSearch =
      type === 'search' ||
      /search/i.test(item.placeholder || '') ||
      /search/i.test(item.ariaLabel || '') ||
      /search/i.test(item.name || '');

    if (tag === 'input') {
      await loc.click({ timeout: 6000 });
      if (type === 'checkbox' || type === 'radio') {
        await loc.click({ timeout: 6000 }).catch(() => {});
      } else if (type === 'submit' || type === 'button') {
        await loc.click({ timeout: 6000 });
      } else if (type === 'file') {
        result.note = 'File input click tested; file upload not performed in QA flow.';
      } else {
        await loc.fill(inputValueForType(type, idx), { timeout: 6000 }).catch(async () => {
          await loc.type(inputValueForType(type, idx), { timeout: 6000 }).catch(() => {});
        });
        if (looksSearch) {
          await loc.press('Enter', { timeout: 4000 }).catch(() => {});
        }
      }
    } else if (tag === 'textarea') {
      await loc.click({ timeout: 6000 });
      await loc.fill(inputValueForType('text', idx), { timeout: 6000 });
    } else if (tag === 'select') {
      const options = await loc.locator('option').all();
      if (options.length > 1) {
        const value = await options[1].getAttribute('value');
        if (value !== null) {
          await loc.selectOption(value);
        } else {
          await loc.selectOption({ index: 1 }).catch(() => {});
        }
      } else {
        await loc.click({ timeout: 6000 });
      }
    } else if (tag === 'video' || tag === 'audio') {
      await loc.click({ timeout: 6000 }).catch(() => {});
      const mediaState = await loc.evaluate(async (el) => {
        if (!(el instanceof HTMLMediaElement)) return { started: false };
        try {
          if (el.paused) await el.play();
          await new Promise((resolve) => setTimeout(resolve, 400));
          return { started: !el.paused, currentTime: el.currentTime };
        } catch (error) {
          return {
            started: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      });
      result.mediaState = mediaState;
      if (!mediaState.started) {
        result.status = 'failed';
      }
    } else {
      await loc.click({ timeout: 6000 });
    }

    const popup = await popupPromise;
    if (popup) {
      await popup.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
      result.popupUrl = popup.url();
      result.navigatedAway = true;
      await popup.close().catch(() => {});
    }

    await page.waitForTimeout(800);
    await maybeReturnToBase(page, result);
    await page.screenshot({ path: after, fullPage: true });
  } catch (error) {
    result.status = 'failed';
    result.error = error instanceof Error ? error.message : String(error);
    await page.screenshot({ path: after, fullPage: true }).catch(() => {});
    await safeGoto(page, BASE_URL).catch(() => {});
  }

  return result;
}

async function run() {
  ensureDir(OUT_ROOT);
  const browser = await chromium.launch({ headless: true });

  const finalReport = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    outputRoot: OUT_ROOT,
    viewportResults: [],
    mcpNote:
      'Playwright MCP resources were not exposed in this runtime. Equivalent Playwright browser automation was used for QA.',
  };

  try {
    for (const viewport of VIEWPORTS) {
      const viewportDir = path.join(OUT_ROOT, viewport.name);
      ensureDir(viewportDir);

      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });
      const page = await context.newPage();

      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];
      const badResponses = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push({
            text: msg.text(),
            location: msg.location(),
          });
        }
      });

      page.on('pageerror', (error) => {
        pageErrors.push({ message: error.message, stack: error.stack || '' });
      });

      page.on('requestfailed', (request) => {
        failedRequests.push({
          url: request.url(),
          method: request.method(),
          failure: request.failure() ? request.failure().errorText : 'unknown',
        });
      });

      page.on('response', (response) => {
        const status = response.status();
        if (status >= 400) {
          badResponses.push({
            url: response.url(),
            status,
            statusText: response.statusText(),
            method: response.request().method(),
          });
        }
      });

      await safeGoto(page, BASE_URL);
      const fullPage = path.join(viewportDir, 'full-page.png');
      await page.screenshot({ path: fullPage, fullPage: true });

      const inventory = await collectInventory(page);
      const searchTests = await runSearchTests(page, viewportDir);
      const formTests = await runFormTests(page, inventory.forms, viewportDir);
      const mediaTests = await runMediaTests(page, inventory.media, viewportDir);

      const interactions = [];
      for (let i = 0; i < inventory.items.length; i += 1) {
        const result = await testInteractiveItem(page, inventory.items[i], viewportDir, i);
        interactions.push(result);
      }

      await context.close();

      finalReport.viewportResults.push({
        viewport,
        fullPageScreenshot: fullPage,
        inventoryCount: inventory.items.length,
        formsCount: inventory.forms.length,
        mediaCount: inventory.media.length,
        brokenImages: inventory.brokenImages,
        suspiciousClickables: inventory.suspiciousClickables,
        searchTests,
        formTests,
        mediaTests,
        interactions,
        consoleErrors,
        pageErrors,
        failedRequests,
        badResponses,
      });
    }
  } finally {
    await browser.close();
  }

  const reportPath = path.join(OUT_ROOT, 'qa-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(finalReport, null, 2), 'utf8');
  console.log(`QA report generated: ${reportPath}`);
}

run().catch((error) => {
  console.error('QA run failed.');
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
});
