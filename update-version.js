'use strict';
// docs の中身を変えたら、公開する前に実行する:  node update-version.js
// 中身から版の番号を作って sw.js に書き込む。番号が変わらないと、iPadに新しい版が届かない
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const DOCS = path.join(__dirname, 'docs');
const SW = path.join(DOCS, 'sw.js');
const files = fs.readdirSync(DOCS).filter((f) => f !== 'sw.js' && !f.startsWith('.')).sort();

const hash = createHash('sha256');
for (const f of files) {
  const data = fs.readFileSync(path.join(DOCS, f));
  // 改行コードの違いだけで番号が変わらないようにする
  hash.update(f).update(f.endsWith('.png') ? data : data.toString('utf8').replace(/\r\n/g, '\n'));
}
const version = hash.digest('hex').slice(0, 12);

const before = fs.readFileSync(SW, 'utf8');
const after = before
  .replace(/^const VERSION = .*;$/m, `const VERSION = '${version}';`)
  .replace(/^const FILES = .*;$/m, `const FILES = ${JSON.stringify(files)};`);
if (!after.includes(`'${version}'`)) throw new Error('sw.js を書き換えられませんでした');
fs.writeFileSync(SW, after);
console.log(before === after ? `変更なし: ${version}` : `更新しました: ${version}`);
