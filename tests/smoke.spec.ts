import { test, expect } from '@playwright/test';

test('login → desktop → putaway listesi', async ({ page })=>{
  await page.goto('/');
  await page.fill('input[type=email]', process.env.TEST_USER_EMAIL!);
  await page.fill('input[type=password]', process.env.TEST_USER_PASS!);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/d/home');

  await page.goto('/m/rcv');
  await page.fill('input[placeholder="SKU tara"]', 'FG-100');
  await page.fill('input[placeholder="Qty"]', '5');
  await page.click('text=RCV Al');

  await page.goto('/d/asn/import'); // sayfa yüklendi mi?
  await expect(page.locator('text=ASN CSV İçe Aktar')).toBeVisible();
});

test('mobil: pack → pdf/zpl kuyruk', async ({ page })=>{
  await page.goto('/m/pack/run');
  await page.waitForSelector('text=Paketleme');
  await page.fill('input[placeholder="FROM (örn STAGE)"]', 'STAGE');
  await page.fill('input[placeholder="SKU tara"]', 'FG-100');
  await page.fill('input[placeholder="Qty"]', '1');
  await page.click('text=Pakete Ekle');
  await expect(page.locator('text=PDF')).toBeVisible();
});
