import test from 'node:test';
import assert from 'node:assert/strict';
import {initial, hex, contrast, readable, improve, hsl, fromHSL, colorName, generate, harmonies, exportPalette} from '../src/color.js';

test('Hex shorthand, whitespace and case normalize', () => {
  assert.equal(hex(' #abc '), '#AABBCC');
  assert.equal(hex('F003be'), '#F003BE');
  for (const bad of ['#12','abcdef00','zzzzzz','',null,'<img>']) assert.throws(() => hex(bad));
});
test('HSL wraps angles and renders channel extrema', () => {
  assert.equal(fromHSL(720,100,50), '#FF0000');
  assert.equal(fromHSL(-120,100,50), '#0000FF');
  assert.deepEqual(hsl('#0f0'), [120,100,50]);
  assert.equal(colorName('#fff'), 'Porcelain');
});
test('Contrast bounds, symmetry and a known near-threshold pair', () => {
  assert.equal(contrast('#000','#fff'), 21);
  assert.equal(contrast('#444','#444'), 1);
  assert.equal(contrast('#123','#fed'), contrast('#fed','#123'));
  assert.ok(contrast('#777','#fff') < 4.5);
  assert.ok(contrast('#767676','#fff') > 4.5);
});
test('Suggestions pass AA against light, midtone and dark surfaces', () => {
  for (let h = 0; h < 360; h += 20) {
    for (let l = 0; l <= 100; l += 10) {
      const bg = fromHSL(h,60,l);
      assert.ok(contrast(readable(bg), bg) >= 4.5);
      assert.ok(contrast(improve(bg,bg), bg) >= 4.5);
    }
  }
  assert.equal(improve('#fff', '#000'), '#FFFFFF');
});
test('Every harmony respects locked swatches and returns five valid colors', () => {
  const locks = [false,true,false,true,false];
  for (const mode of harmonies) {
    const output = generate(initial, locks, mode, () => 0.42);
    assert.equal(output.length, 5);
    assert.equal(output[1], initial[1]);
    assert.equal(output[3], initial[3]);
    assert.notEqual(output[0], initial[0]);
    assert.deepEqual(output.map(hex), output);
    assert.deepEqual(generate(initial, locks.map(() => true), mode), initial);
  }
});
test('CSS and JSON expose identical color tokens', () => {
  const json = JSON.parse(exportPalette(initial, 'json'));
  const css = exportPalette(initial, 'css');
  assert.deepEqual(Object.values(json), initial);
  for (const [key,color] of Object.entries(json)) assert.ok(css.includes('--' + key + ': ' + color + ';'));
  assert.throws(() => exportPalette(initial, 'html'));
  assert.throws(() => exportPalette(['#fff; bad'], 'css'));
});
