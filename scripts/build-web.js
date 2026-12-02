#!/usr/bin/env node
/* 酒途 · 静态产物构建：www/ = 入口 + 样式 + JS + PWA 资源。
 * 无打包器；构建后自检入口引用、Service Worker 资源与清单图标都存在。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');

function fail(msg) {
  console.error('✗ build-web: ' + msg);
  process.exit(1);
}
function copy(rel) {
  const src = path.join(root, rel);
  const dst = path.join(out, rel);
  if (!fs.existsSync(src)) fail('缺少源文件 ' + rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  if (!fs.existsSync(dst) || fs.statSync(dst).size === 0) fail('复制后为空 ' + rel);
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const required = [
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'sw.js'
];
required.forEach(copy);

const jsDir = path.join(root, 'js');
if (!fs.existsSync(jsDir)) fail('缺少 js/ 目录');
fs.readdirSync(jsDir).filter(function (f) { return f.endsWith('.js'); }).sort().forEach(function (f) {
  copy('js/' + f);
});

const iconDir = path.join(root, 'icons');
if (!fs.existsSync(iconDir)) fail('缺少 icons/ 目录（运行 scripts/make_icons.py）');
fs.readdirSync(iconDir).filter(function (f) { return /\.(png|svg)$/.test(f); }).sort().forEach(function (f) {
  copy('icons/' + f);
});

// 1) 入口里的本地资源必须存在
const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const refs = [];
const re = /(?:src|href)="([^"]+)"/g;
let m;
while ((m = re.exec(html))) refs.push(m[1]);
refs.forEach(function (ref) {
  if (/^(https?:|data:|#|mailto:)/.test(ref)) return;
  const p = path.join(out, ref.split('?')[0]);
  if (!fs.existsSync(p)) fail('入口引用了不存在的资源 ' + ref);
});

// 2) Service Worker 预缓存列表必须都存在
const sw = fs.readFileSync(path.join(out, 'sw.js'), 'utf8');
const assetBlock = /const ASSETS = \[([\s\S]*?)\];/.exec(sw);
if (!assetBlock) fail('sw.js 缺少 ASSETS 列表');
const assets = [];
const ar = /'([^']+)'/g;
while ((m = ar.exec(assetBlock[1]))) assets.push(m[1]);
if (!assets.length) fail('sw.js 的 ASSETS 为空');
assets.forEach(function (a) {
  if (a === './') return;
  if (!fs.existsSync(path.join(out, a))) fail('Service Worker 预缓存了不存在的资源 ' + a);
});

// 3) manifest 图标必须存在且可解析
const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.webmanifest'), 'utf8'));
if (!Array.isArray(manifest.icons) || manifest.icons.length < 3) fail('manifest 图标不足');
manifest.icons.forEach(function (i) {
  if (!fs.existsSync(path.join(out, i.src))) fail('manifest 图标不存在 ' + i.src);
});

const count = (function walk(dir) {
  let n = 0;
  fs.readdirSync(dir).forEach(function (f) {
    const p = path.join(dir, f);
    n += fs.statSync(p).isDirectory() ? walk(p) : 1;
  });
  return n;
})(out);

console.log('✓ build-web: www/ 就绪 (' + count + ' files, ' + assets.length + ' cached, ' + manifest.icons.length + ' icons)');
