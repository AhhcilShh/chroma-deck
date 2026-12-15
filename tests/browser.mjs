import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {initial, contrast, exportPalette} from '../src/color.js';

const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({acceptDownloads:true, viewport:{width:1440,height:960}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => {if(msg.type() === 'error') errors.push(msg.text());});
  await page.goto(process.env.TEST_URL || 'http://127.0.0.1:4173/');
  const colors = () => page.locator('.hex span').allTextContents();
  await page.locator('.swatch').first().waitFor();
  assert.deepEqual(await colors(), initial);
  await page.locator('.lock').first().click();
  await page.selectOption('#mode','Monochrome');
  await page.click('#generate');
  const generated = await colors();
  assert.equal(generated[0], initial[0]);
  assert.notDeepEqual(generated, initial);
  await page.click('#undo');
  assert.deepEqual(await colors(), initial);
  await page.click('#redo');
  assert.deepEqual(await colors(), generated);
  await page.locator('.edit').first().click();
  await page.fill('#hex','oops');
  await page.getByRole('button',{name:'Apply color'}).click();
  assert.match(await page.locator('#error').textContent(), /hex color/);
  await page.fill('#hex','#abcded');
  await page.press('#hex','Enter');
  assert.equal((await colors())[0], '#ABCDED');
  await page.selectOption('#surface','0');
  assert.equal(await page.locator('#ratio').innerText(), '1.00:1');
  await page.click('#improve');
  const palette = await colors();
  assert.ok(contrast(palette[1],palette[0]) >= 4.5);
  await page.click('#swap');
  assert.equal(await page.inputValue('#ink'), '0');
  await page.click('#export');
  for (const format of ['css','json']) {
    await page.selectOption('#format',format);
    const download = page.waitForEvent('download');
    await page.click('#download');
    const file = await download;
    assert.equal(file.suggestedFilename(), 'chroma-deck.' + format);
    assert.equal(await readFile(await file.path(),'utf8'),exportPalette(palette,format));
  }
  await page.keyboard.press('Escape');
  await page.reload();
  assert.deepEqual(await colors(), palette);
  for (const width of [320,390,768,820,1024,1440]) {
    await page.setViewportSize({width,height:844});
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    assert.ok(fits, 'Layout overflows at ' + width);
    const card = await page.locator('.swatch').first().boundingBox();
    assert.ok(width <= 780 ? card.width > card.height : card.height > card.width);
  }
  assert.deepEqual(errors, []);
  console.log('Palette, locks, editing, undo, redo, contrast repair, exports, persistence and responsive layouts passed.');
} finally {
  await browser.close();
}
