import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');

test('application entry and canvas are present', () => {
  assert.match(html, /id="app"/);
  assert.match(html, /id="world"/);
  assert.match(html, /src\/main\.js/);
});

test('all requested camera views are wired', () => {
  for (const mode of ['cockpit', 'chase', 'top']) assert.ok(app.includes(mode));
});

test('STD and MT transmission modes are available', () => {
  assert.match(html, /value="std"/);
  assert.match(html, /value="mt"/);
  assert.match(app, /vehicle_type/);
});

test('Supabase persistence targets both application tables', () => {
  assert.match(app, /exam_attempts/);
  assert.match(app, /practice_progress/);
});

test('responsive touch layout is defined', () => {
  assert.match(css, /@media\(max-width:850px\)/);
});
