const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('all runtime HUD elements referenced by the game exist in the page', () => {
  const html = read('index.html');
  const required = [
    'game-canvas', 'center-message', 'message-title', 'message-subtitle', 'message-action',
    'status', 'style-button', 'audio-button', 'pause-button', 'clock',
    'player-health', 'enemy-health', 'player-stamina', 'enemy-stamina',
    'player-balance', 'enemy-balance'
  ];
  for (const id of required) assert.match(html, new RegExp(`id=["']${id}["']`), `missing #${id}`);
});

test('all three opponent styles are reachable through keyboard and visible control', () => {
  const html = read('index.html');
  const main = read('src/main.ts');
  assert.match(html, /id="style-button"/);
  assert.match(main, /if\(e\.code==='KeyT'\)cycleOpponentStyle\(\)/);
  assert.match(main, /opponentStyle=opponentStyle==='counterpuncher'\?'pressure'/);
});

test('desktop wrapper and frontend versions agree', () => {
  const pkg = JSON.parse(read('package.json'));
  const tauri = JSON.parse(read('src-tauri/tauri.conf.json'));
  assert.equal(pkg.version, '0.5.0');
  assert.equal(tauri.version, pkg.version);
  assert.equal(tauri.build.frontendDist, '../dist');
});

test('browser entry point and responsive touch controls are present', () => {
  const html = read('index.html');
  const css = read('src/style.css');
  assert.match(html, /<script type="module" src="\/src\/main\.ts"><\/script>/);
  for (const action of ['jab','cross','hook','uppercut','block','slip','body','up','left','down','right']) {
    assert.match(html, new RegExp(`data-action="${action}"`));
  }
  assert.match(css, /@media\(max-width:700px\)/);
  assert.match(css, /touch-action:none/);
});

test('renderer and simulation retain a fixed-step update and context-loss pause path', () => {
  const main = read('src/main.ts');
  assert.match(main, /const FIXED=1\/60/);
  assert.match(main, /while\(accumulator>=FIXED&&steps<5\)/);
  assert.match(main, /webglcontextlost/);
  assert.match(main, /camera\.position\.x-=lastShakeX/);
});
