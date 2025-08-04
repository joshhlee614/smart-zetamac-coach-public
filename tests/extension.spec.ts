import { test, expect, chromium } from '@playwright/test';
import path from 'path';

test.describe('Chrome Extension Tests', () => {
  test('loads extension and shows popup', async () => {
    const pathToExtension = path.join(__dirname, '../dist');
    
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
      ],
    });

    const page = await context.newPage();
    await page.goto('chrome://extensions/');
    
    const extensionCard = page.locator('[id*="smart-zetamac-coach"]').first();
    await expect(extensionCard).toBeVisible();
    
    await context.close();
  });

  test('content script injects into zetamac', async () => {
    const pathToExtension = path.join(__dirname, '../dist');
    
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
      ],
    });

    const page = await context.newPage();
    
    let consoleMessages: string[] = [];
    page.on('console', msg => {
      consoleMessages.push(msg.text());
    });

    await page.goto('https://arithmetic.zetamac.com/');
    await page.waitForTimeout(2000);
    
    expect(consoleMessages).toContain('Injected!');
    
    await context.close();
  });

  test('dashboard loads correctly', async () => {
    const pathToExtension = path.join(__dirname, '../dist');
    
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
      ],
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${await getExtensionId(context)}/dashboard/dashboard.html`);
    
    await expect(page.locator('h1')).toContainText('Smart Zetamac Coach');
    await expect(page.locator('text=Performance Analysis')).toBeVisible();
    
    await context.close();
  });
});

async function getExtensionId(context: any): Promise<string> {
  const page = await context.newPage();
  await page.goto('chrome://extensions/');
  
  const extensionId = await page.evaluate(() => {
    const cards = document.querySelectorAll('extensions-item');
    for (const card of cards) {
      const name = card.shadowRoot?.querySelector('#name')?.textContent;
      if (name?.includes('Smart Zetamac Coach')) {
        return card.getAttribute('id');
      }
    }
    return null;
  });
  
  await page.close();
  return extensionId || '';
}