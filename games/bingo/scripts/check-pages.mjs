import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = new URL(process.argv[2] || '/', 'https://pages.invalid/');
assert.equal(base.origin, 'https://pages.invalid');
assert.ok(base.pathname.endsWith('/'), 'Pages base must end in /');
const root = resolve(process.argv[3] || 'dist');

function withinBase(ref, relativeTo = base) {
  const url = new URL(ref, relativeTo);
  assert.equal(url.origin, base.origin, 'Expected a local static asset: ' + ref);
  assert.ok(url.pathname.startsWith(base.pathname), 'Asset escaped the Pages prefix: ' + ref);
  return url;
}

function assetPath(url) {
  return resolve(root, '.' + '/' + url.pathname.slice(base.pathname.length));
}

const html = await readFile(resolve(root, 'index.html'), 'utf8');
assert.ok(!html.includes('%BASE_URL%'), 'Vite did not replace the base placeholder');
const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
assert.ok(refs.some((ref) => ref.endsWith('.js')), 'Client entry script missing');
assert.ok(refs.some((ref) => ref.endsWith('.css')), 'Stylesheet missing');
for (const ref of refs) {
  assert.ok((await stat(assetPath(withinBase(ref)))).isFile(), 'Not a file: ' + ref);
}
const manifestRef = refs.find((ref) => ref.endsWith('.webmanifest'));
assert.ok(manifestRef, 'Missing web manifest');
const manifestUrl = withinBase(manifestRef);
const manifest = JSON.parse(await readFile(assetPath(manifestUrl), 'utf8'));
assert.equal(withinBase(manifest.scope, manifestUrl).pathname, base.pathname);
assert.equal(withinBase(manifest.start_url, manifestUrl).pathname, base.pathname);
assert.ok(manifest.icons?.length, 'Manifest icons missing');
for (const icon of manifest.icons) {
  assert.ok((await stat(assetPath(withinBase(icon.src, manifestUrl)))).isFile());
}
console.log('Pages artifact OK: client, stylesheet, icons and manifest under ' + base.pathname);
