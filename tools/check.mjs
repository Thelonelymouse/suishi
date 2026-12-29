// SPDX-License-Identifier: GPL-3.0-only
// Run with Node.js 18+. No packages, browser or server required.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, sep } from 'node:path';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const themes = ['spring', 'boat', 'moon', 'hill'];
const pages = ['index', ...themes, 'card'].map(name => name + '.html');
const read = path => readFileSync(resolve(root, path), 'utf8');
const html = new Map(pages.map(page => [page, read(page)]));
const assets = new Set();
let links = 0;

function checkAsset(file, address) {
  assert(!/^(?:[a-z]+:|\/)/i.test(address), 'Expected a relative URL: ' + address);
  const [target, fragment] = address.split('#');
  const filename = target.split('?')[0];
  const path = filename ? resolve(root, dirname(file), filename) : resolve(root, file);
  assert(path.startsWith(root.endsWith(sep) ? root : root + sep));
  assert(statSync(path).isFile(), 'Missing ' + address + ' in ' + file);
  if (fragment) assert(read(path).includes('id="' + fragment + '"'), 'Missing ' + address);
  assets.add(path);
  links++;
}

for (const [file, source] of html) {
  assert(source.includes('lang="zh-CN"') && source.includes('charset="utf-8"'));
  assert(!source.includes('\uFFFD'));
  const ids = [...source.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, file + ': duplicate id');
  assert.equal((source.match(/aria-current="page"/g) || []).length, 1, file);
  for (const [, address] of source.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    assert(address, 'Empty URL in ' + file);
    if (address.startsWith('data:image/svg+xml;base64,')) {
      assert(address === 'data:image/svg+xml;base64,' +
        readFileSync(resolve(root, 'images/seal.svg')).toString('base64'));
      continue;
    }
    checkAsset(file, address);
  }
  for (const [tag] of source.matchAll(/<img\b[^>]*>/g)) assert(tag.includes(' alt='), tag);
  for (const other of pages) assert(source.includes('href="' + other + '"'), file + ' → ' + other);
}
for (const [, address] of read('css/main.css').matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
  checkAsset('css/main.css', address);
}
for (const asset of assets) {
  if (asset.endsWith('.js')) new Script(read(asset), {filename:asset});
}
const packed = read('js/posters.js').match(/Object\.freeze\(([\s\S]*)\);/);
assert(packed, 'Missing postcard payload');
const posters = JSON.parse(packed[1]);
for (const key of themes) {
  const bytes = readFileSync(resolve(root, 'images', key + '.webp'));
  assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
  assert(posters[key] === 'data:image/webp;base64,' + bytes.toString('base64'),
    'Stale postcard for ' + key + '. Run node tools/pack.mjs');
}
console.log('OK: %d pages, %d local references, %d postcard themes.', pages.length, links, themes.length);
