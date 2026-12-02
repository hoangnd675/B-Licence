import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');

test('application shell loads the Three.js app and canvas', () => {
  assert.match(html, /id="app"/);
  assert.match(html, /id="world"/);
  assert.match(html, /src\/app\.js/);
});

test('all three camera modes are available', () => {
  for (const mode of ['data-camera="1"', 'data-camera="2"', 'data-camera="3"']) assert.ok(html.includes(mode));
  assert.match(app, /state\.camera===1/);
  assert.match(app, /state\.camera===2/);
  assert.match(app, /camera\.position\.lerp/);
});

test('11 exam lessons and extra parallel parking practice exist', () => {
  assert.match(app, /Xuất phát/);
  assert.match(app, /Đường vòng quanh co chữ S/);
  assert.match(app, /Ghép xe ngang/);
  assert.match(app, /Thay đổi số trên đường thẳng và về đích/);
});

test('touch input and browser selection blocking are enabled', () => {
  assert.match(app, /pointerdown/);
  assert.match(app, /pointermove/);
  assert.match(app, /pointerup/);
  assert.match(app, /contextmenu/);
  assert.match(app, /selectstart/);
  assert.match(css, /-webkit-touch-callout:none/);
  assert.match(css, /touch-action:none/);
});

test('vehicle, signals, reverse guide and scoring logic are wired', () => {
  assert.match(app, /Math\.tan\(state\.steer/);
  assert.match(app, /guideLeft/);
  assert.match(app, /state\.hazard/);
  assert.match(app, /state\.score/);
  assert.match(html, /data-gear="R"/);
  assert.match(html, /id="handbrake"/);
});
