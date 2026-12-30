// Cloudflare Pages: publish only the files needed by the browser.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const files = [
  'index.html', 'style.css', 'data.js', 'migration.js', 'muscle.js', 'app.js',
  'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'
];
const assets = new Map(files.map(name => [name, fs.readFileSync(path.join(root, name))]));
const hash = crypto.createHash('sha256');
for (const [name, content] of assets) hash.update(name + '\0').update(content);
const version = hash.digest('hex').slice(0, 16);

// Every changed app asset gets a new offline cache, even if sw.js was not edited.
const worker = assets.get('sw.js').toString('utf8');
const stamped = worker.replace(/const CACHE = PREFIX \+ '[^'\r\n]+';/, "const CACHE = PREFIX + 'build-" + version + "';");
if (stamped === worker) throw new Error('Service worker cache marker not found');
assets.set('sw.js', Buffer.from(stamped));
assets.set('404.html', Buffer.from('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ページが見つかりません</title><h1>ページが見つかりません</h1><p><a href="/">GYM LOGへ戻る</a></p></html>'));
fs.rmSync(dist, {recursive: true, force: true});
fs.mkdirSync(dist);
for (const [name, content] of assets) fs.writeFileSync(path.join(dist, name), content);
console.log('Cloudflare Pages build:', assets.size, 'public files, cache', version);
