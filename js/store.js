/* 酒途 · 持久化适配层
 * localStorage 可用则落盘；不可用则退回内存，并让调用方知道保存失败。
 */
(function (root) {
  'use strict';
  const memory = {};
  let ls = null;
  try {
    const probe = '__sommelier_probe__';
    root.localStorage.setItem(probe, '1');
    root.localStorage.removeItem(probe);
    ls = root.localStorage;
  } catch (e) {
    ls = null;
  }

  function load(key) {
    try {
      const raw = ls ? ls.getItem(key) : memory[key];
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function save(key, state) {
    let raw;
    try { raw = JSON.stringify(state); } catch (e) { return false; }
    if (ls) {
      try { ls.setItem(key, raw); return true; } catch (e) { memory[key] = raw; return false; }
    }
    memory[key] = raw;
    return false;
  }
  function clear(key) {
    try { if (ls) ls.removeItem(key); } catch (e) { /* ignore */ }
    delete memory[key];
  }
  function available() { return !!ls; }

  root.SP = root.SP || {};
  root.SP.Store = { load: load, save: save, clear: clear, available: available };
})(typeof window !== 'undefined' ? window : globalThis);
