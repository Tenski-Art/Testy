/* Test dymny w prawdziwej przeglądarce (Playwright + Chromium).
 * Uruchomienie: npm test   (opcjonalnie SHOTS=/ścieżka/do/katalogu zapisuje zrzuty ekranu)
 */
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert/strict');

const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const shots = process.env.SHOTS;
let passed = 0;

async function step(name, fn) {
  try {
    await fn();
    passed++;
    console.log('  ok  ' + name);
  } catch (err) {
    console.error('  FAIL ' + name + '\n       ' + err.message);
    process.exitCode = 1;
  }
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const page = await context.newPage();

  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));

  await page.goto(url);
  const code = (panel) => page.locator(`#panel-${panel} [data-code]`).innerText();
  const toastHas = (re) => page.waitForFunction(
    (src) => new RegExp(src).test(document.querySelector('#toast').textContent),
    re.source, { timeout: 3000 });
  const shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };

  console.log('Mini Design Tools: smoke');

  await step('zakładki przełączają panele i hash', async () => {
    for (const name of ['gradient', 'shadow', 'contrast', 'palette']) {
      await page.click(`#tab-${name}`);
      assert.equal(await page.locator(`#panel-${name}`).isVisible(), true, name + ' widoczny');
      assert.equal(await page.locator('.panel:visible').count(), 1, 'tylko jeden panel');
      assert.equal(new URL(page.url()).hash, '#' + name);
    }
  });

  await step('strzałki na klawiaturze zmieniają zakładkę', async () => {
    await page.click('#tab-gradient');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getAttribute('#tab-shadow', 'aria-selected'), 'true');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.getAttribute('#tab-gradient', 'aria-selected'), 'true');
  });

  await step('gradient: domyślny CSS, typ, kąt, dodawanie i usuwanie punktów', async () => {
    await page.click('#tab-gradient');
    assert.match(await code('gradient'), /^background: linear-gradient\(135deg, #6366f1 0%, #ec4899 100%\);$/);

    await page.locator('#panel-gradient #g-angle').fill('90');
    assert.match(await code('gradient'), /linear-gradient\(90deg,/);

    await page.click('#panel-gradient [data-type="radial"]');
    assert.match(await code('gradient'), /radial-gradient\(circle at center,/);
    assert.equal(await page.locator('#panel-gradient [data-angle]').isHidden(), true, 'kąt ukryty dla radialnego');

    await page.click('#panel-gradient [data-type="conic"]');
    assert.match(await code('gradient'), /conic-gradient\(from 90deg at 50% 50%,/);

    await page.click('#panel-gradient [data-add]');
    assert.equal(await page.locator('#panel-gradient .stop').count(), 3);
    assert.match(await code('gradient'), / 50%/, 'nowy punkt w środku luki');

    for (let i = 0; i < 5; i++) {
      if (await page.locator('#panel-gradient [data-add]').isEnabled()) await page.click('#panel-gradient [data-add]');
    }
    assert.equal(await page.locator('#panel-gradient .stop').count(), 6, 'maks. 6 punktów');
    assert.equal(await page.locator('#panel-gradient [data-add]').isDisabled(), true);

    while ((await page.locator('#panel-gradient .stop').count()) > 2) {
      await page.locator('#panel-gradient .stop .icon').first().click();
    }
    assert.equal(await page.locator('#panel-gradient .stop .icon').first().isDisabled(), true, 'min. 2 punkty');
  });

  await step('gradient: preset i losowanie dają poprawny CSS', async () => {
    await page.click('#panel-gradient .chip:has-text("Zorza")');
    assert.equal(await page.locator('#panel-gradient .stop').count(), 3);
    assert.match(await code('gradient'), /#0f2027 0%, #2c5364 50%, #6dd5ed 100%/);
    await page.click('#panel-gradient [data-type="linear"]');
    await page.click('#panel-gradient [data-random]');
    assert.match(await code('gradient'), /^background: linear-gradient\(\d+deg, #[0-9a-f]{6} 0%, #[0-9a-f]{6} 100%\);$/);
    const bg = await page.locator('#panel-gradient [data-preview]').evaluate((el) => el.style.background);
    assert.match(bg, /linear-gradient/);
  });

  await step('gradient: kopiowanie do schowka', async () => {
    await page.click('#panel-gradient [data-random]');
    await page.click('#panel-gradient [data-copy]');
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    if (clip !== null) assert.equal(clip, await code('gradient'));
    await toastHas(/Skopiowano CSS/);
  });

  await step('cień: domyślny, warstwy, inset, preset', async () => {
    await page.click('#tab-shadow');
    assert.equal(await code('shadow'), 'box-shadow: 0px 8px 24px 0px rgba(0, 0, 0, 0.2);');

    await page.click('#panel-shadow [data-add]');
    assert.equal(await page.locator('#panel-shadow .layer').count(), 2);
    assert.match(await code('shadow'), /^box-shadow:\n  .+,\n  .+;$/s);

    await page.locator('#panel-shadow .layer').first().locator('[data-inset]').check();
    assert.match(await code('shadow'), /inset 0px 8px/);

    await page.locator('#panel-shadow .layer').first().locator('[data-key="x"]').fill('12');
    assert.match(await code('shadow'), /inset 12px 8px/);

    await page.click('#panel-shadow .chip:has-text("Warstwowy")');
    assert.equal(await page.locator('#panel-shadow .layer').count(), 3);
    const applied = await page.locator('#panel-shadow [data-box]').evaluate((el) => el.style.boxShadow);
    assert.equal(applied.match(/rgba\(/g).length, 3, 'trzy cienie zastosowane do pudełka');

    await page.click('#panel-shadow .chip:has-text("Neumorfizm")');
    assert.match(await code('shadow'), /-9px -9px 16px 0px rgba\(255, 255, 255, 0\.55\)/);

    while ((await page.locator('#panel-shadow .layer').count()) > 1) {
      await page.locator('#panel-shadow .layer .icon').first().click();
    }
    assert.equal(await page.locator('#panel-shadow .layer .icon').first().isDisabled(), true, 'min. 1 warstwa');
    await shot('shadow');
  });

  await step('kontrast: poprawne wartości WCAG', async () => {
    await page.click('#tab-contrast');
    const set = async (which, hex) => {
      await page.locator(`#panel-contrast [data-${which}-text]`).fill(hex);
    };
    const ratio = async () => page.locator('#panel-contrast [data-ratio]').innerText();
    const badge = (i) => page.locator('#panel-contrast .badge').nth(i);

    await set('fg', '#000000'); await set('bg', '#ffffff');
    assert.equal(await ratio(), '21.00');
    for (let i = 0; i < 5; i++) assert.match(await badge(i).getAttribute('class'), /pass/);

    await set('fg', '#777777'); // znany przypadek: ~4.48:1 na bieli, nie zalicza AA
    assert.equal(await ratio(), '4.48');
    assert.match(await badge(0).getAttribute('class'), /fail/, 'AA tekst normalny nie zalicza');
    assert.match(await badge(2).getAttribute('class'), /pass/, 'AA tekst duży zalicza');

    await set('fg', '#fff');   // skrót 3-cyfrowy
    await set('bg', '#fff');
    assert.equal(await ratio(), '1.00');

    await set('fg', 'zzz');    // niepoprawny hex nie psuje stanu
    assert.equal(await page.getAttribute('#panel-contrast [data-fg-text]', 'aria-invalid'), 'true');
    assert.equal(await ratio(), '1.00');
  });

  await step('kontrast: zamiana i automatyczna poprawka do AA', async () => {
    const t = (w) => page.locator(`#panel-contrast [data-${w}-text]`);
    await t('fg').fill('#777788');
    await t('bg').fill('#ffffff');
    await page.click('#panel-contrast [data-swap]');
    assert.equal(await t('fg').inputValue(), '#ffffff');
    assert.equal(await t('bg').inputValue(), '#777788');
    await page.click('#panel-contrast [data-swap]');

    await page.click('#panel-contrast [data-fix]');
    const ratio = Number(await page.locator('#panel-contrast [data-ratio]').innerText());
    assert.ok(ratio >= 4.5, 'po poprawce kontrast >= 4.5, jest ' + ratio);
    assert.equal(await t('bg').inputValue(), '#ffffff', 'tło bez zmian');
    assert.match(await code('contrast'), /^color: #[0-9a-f]{6};\nbackground-color: #ffffff;$/);
    await shot('contrast');
  });

  await step('paleta: 5 kolorów, harmonie, kopiowanie, losowanie', async () => {
    await page.click('#tab-palette');
    assert.equal(await page.locator('#panel-palette .swatch').count(), 5);
    assert.match(await code('palette'), /^:root \{\n(  --color-\d: #[0-9a-f]{6};\n){5}\}$/);

    const before = await code('palette');
    await page.selectOption('#panel-palette [data-harmony]', 'complementary');
    assert.notEqual(await code('palette'), before, 'harmonia zmienia paletę');

    await page.locator('#panel-palette [data-text]').fill('#ff0000');
    await page.selectOption('#panel-palette [data-harmony]', 'tetradic');
    const hexes = await page.locator('#panel-palette .swatch strong').allInnerTexts();
    assert.equal(hexes.length, 5);
    assert.equal(new Set(hexes).size, 5, 'wszystkie kolory różne');
    hexes.forEach((h) => assert.match(h, /^#[0-9a-f]{6}$/));

    await page.locator('#panel-palette .swatch').first().click();
    await toastHas(new RegExp('Skopiowano ' + hexes[0]));

    await page.click('#panel-palette [data-random]');
    assert.match(await page.locator('#panel-palette [data-text]').inputValue(), /^#[0-9a-f]{6}$/);
    await shot('palette');
  });

  await step('układ mobilny nie wylewa się poza ekran', async () => {
    await page.setViewportSize({ width: 390, height: 800 });
    for (const name of ['gradient', 'shadow', 'contrast', 'palette']) {
      await page.click(`#tab-${name}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 0, `${name}: poziomy overflow ${overflow}px`);
    }
    await page.click('#tab-gradient');
    await shot('mobile-gradient');
  });

  await step('brak błędów w konsoli', async () => {
    assert.deepEqual(problems, []);
  });

  if (shots) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.click('#tab-gradient');
    await shot('gradient');
  }

  await browser.close();
  console.log(`\n${passed} kroków zaliczonych` + (process.exitCode ? ', są błędy' : ''));
})();
