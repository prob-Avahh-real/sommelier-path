/* 酒途 · 组装层
 * 真实时钟、随机、路由、表单、导入导出、传感器接线。业务规则都在 engine.js。
 */
(function () {
  'use strict';
  const D = window.SP.Data;
  const E = window.SP.Engine;
  const UI = window.SP.UI;
  const Store = window.SP.Store;
  const CFG = D.CONFIG;

  const app = document.getElementById('app');
  const importInput = document.getElementById('import-file');

  let state = null;
  let ui = null;
  let toastTimer = null;

  // ---------- 基础 ----------
  function parseView() {
    const h = String(location.hash || '').replace('#', '');
    return UI.NAV.some(function (n) { return n.id === h; }) ? h : 'today';
  }
  function watchRequested() {
    try {
      return new URLSearchParams(location.search).get('watch') === '1' ||
        (window.innerWidth <= 300 && window.innerHeight <= 420);
    } catch (e) {
      return false;
    }
  }
  function viewLabel() {
    const n = UI.NAV.filter(function (x) { return x.id === ui.view; })[0];
    return n ? n.label : '今日';
  }
  function save() {
    state.meta = Object.assign({}, state.meta, { lastSavedAt: Date.now() });
    const ok = Store.save(CFG.storageKey, state);
    if (!ok && !ui.storageWarned) {
      ui.storageWarned = true;
      toast('本地存储不可用，本次进度只在内存中', 'warn');
    }
    return ok;
  }
  function toast(text, tone) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.className = 'toast show' + (tone ? ' ' + tone : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3000);
  }
  function after(message, achievements) {
    if (achievements && achievements.length) {
      toast((message ? message + ' · ' : '') + '成就「' + achievements.map(function (a) { return a.name; }).join('、') + '」', 'gold');
    } else if (message) {
      toast(message);
    }
  }
  function render(top) {
    const y = top ? 0 : window.scrollY;
    ui.now = Date.now();
    if (state.profile.onboarded) {
      const d = E.ensureDaily(state, ui.now);
      if (d.newDay) save();
      if (ui.watchMode && !ui.watch) startWatch();
    }
    app.innerHTML = UI.render(state, ui);
    window.scrollTo(0, y);
    document.title = state.profile.onboarded ? (CFG.shortName + ' · ' + viewLabel()) : CFG.appName;
  }

  // ---------- 路由 ----------
  function navigate(view) {
    if (!UI.NAV.some(function (n) { return n.id === view; })) return;
    ui.view = view;
    ui.session = null;
    ui.blind = null;
    ui.noteForm = false;
    ui.noteView = null;
    history.replaceState(null, '', '#' + view);
    render(true);
  }
  function resetUi() {
    ui.view = 'today';
    ui.session = null;
    ui.blind = null;
    ui.watch = null;
    ui.watchMode = false;
    ui.noteForm = false;
    ui.noteView = null;
    ui.libraryCat = 'all';
    history.replaceState(null, '', location.pathname);
  }

  // ---------- 复习 ----------
  function startReview() {
    const q = E.buildReviewQueue(state, { now: Date.now() });
    if (!q.cardIds.length) { toast('暂时没有可复习的卡片'); return; }
    ui.session = { cardIds: q.cardIds, index: 0, flipped: false, results: [], startXp: state.profile.xp };
    ui.blind = null;
    ui.noteForm = false;
    ui.noteView = null;
    save();
    render(true);
  }
  function flipCard() {
    if (!ui.session || ui.session.flipped) return;
    ui.session.flipped = true;
    render();
  }
  function gradeCard(grade) {
    if (!ui.session || !ui.session.flipped) return;
    const id = ui.session.cardIds[ui.session.index];
    const res = E.reviewCard(state, id, Number(grade), Date.now());
    if (!res.ok) { toast('这张卡出了点问题，已跳过'); ui.session.index++; ui.session.flipped = false; render(); return; }
    ui.session.results.push({ cardId: id, grade: Number(grade), xp: res.xp, isNew: res.isNew });
    ui.session.index++;
    ui.session.flipped = false;
    save();
    render(ui.session.index >= ui.session.cardIds.length);
    if (res.achievements.length) after('+' + res.xp + ' XP', res.achievements);
  }
  function exitSession() {
    ui.session = null;
    ui.blind = null;
    save();
    render(true);
  }

  // ---------- 盲品 ----------
  function startBlind() {
    const qs = E.buildBlindQuestions(state, {
      now: Date.now(), limit: CFG.session.blindLimit,
      rng: E.makeRng('blind|' + Date.now() + '|' + Math.random())
    });
    ui.blind = {
      questions: qs, index: 0, selected: null, answered: false,
      revealed: 1, results: [], startXp: state.profile.xp, summary: null, feedback: null
    };
    ui.session = null;
    ui.noteForm = false;
    ui.noteView = null;
    save();
    render(true);
  }
  function selectBlind(index) {
    if (!ui.blind || ui.blind.answered) return;
    ui.blind.selected = Number(index);
    render();
  }
  function answerBlind(index) {
    const b = ui.blind;
    if (!b || b.answered) return;
    const q = b.questions[b.index];
    if (!q) return;
    const chosen = Number(index);
    b.selected = chosen;
    const res = E.answerBlind(state, q, chosen, Date.now());
    b.answered = true;
    b.feedback = res;
    b.results.push(res.correct);
    save();
    render();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        const fb = document.querySelector('.feedback');
        if (fb) fb.scrollIntoView({ block: 'nearest' });
      });
    }
    if (res.achievements.length) after(res.correct ? '+' + res.xp + ' XP' : '记下这个线索', res.achievements);
  }
  function revealClue() {
    if (!ui.blind || ui.blind.answered) return;
    const q = ui.blind.questions[ui.blind.index];
    if (!q) return;
    const max = Math.min(q.clues.length, 2 + E.extraHints(state));
    ui.blind.revealed = Math.min(max, (ui.blind.revealed || 1) + 1);
    render();
  }
  function nextBlind() {
    const b = ui.blind;
    if (!b || !b.answered) return;
    if (b.index + 1 < b.questions.length) {
      b.index++;
      b.selected = null;
      b.answered = false;
      b.revealed = 1;
      b.feedback = null;
      render(true);
      return;
    }
    const correct = b.results.filter(Boolean).length;
    const fin = E.finishBlindSession(state, { correct: correct, total: b.questions.length }, Date.now());
    b.summary = {
      correct: correct,
      total: b.questions.length,
      xp: state.profile.xp - b.startXp,
      perfect: fin.perfect
    };
    save();
    render(true);
    if (fin.achievements.length) after('', fin.achievements);
  }

  // ---------- 手表 ----------
  function startWatch() {
    const qs = E.buildBlindQuestions(state, {
      now: Date.now(), limit: 3,
      rng: E.makeRng('watch|' + Date.now() + '|' + Math.random())
    });
    ui.watch = {
      questions: qs, index: 0, selected: 0, answered: false,
      feedback: null, results: [], startXp: state.profile.xp, summary: null
    };
  }
  function watchMove(delta) {
    if (!ui.watch || ui.watch.answered) return;
    const n = ui.watch.questions[ui.watch.index].options.length;
    ui.watch.selected = (ui.watch.selected + delta + n) % n;
    render();
  }
  function watchConfirm() {
    const w = ui.watch;
    if (!w) return;
    if (!w.answered) {
      const q = w.questions[w.index];
      if (!q) return;
      const res = E.answerBlind(state, q, w.selected == null ? 0 : w.selected, Date.now());
      w.answered = true;
      w.feedback = res;
      w.results.push(res.correct);
      save();
      render();
      if (res.achievements.length) after('', res.achievements);
      return;
    }
    if (w.index + 1 < w.questions.length) {
      w.index++;
      w.selected = 0;
      w.answered = false;
      w.feedback = null;
      render(true);
      return;
    }
    const correct = w.results.filter(Boolean).length;
    const fin = E.finishBlindSession(state, { correct: correct, total: w.questions.length }, Date.now());
    w.summary = {
      correct: correct,
      total: w.questions.length,
      xp: state.profile.xp - w.startXp,
      perfect: fin.perfect
    };
    save();
    render(true);
    if (fin.achievements.length) after('', fin.achievements);
  }

  // ---------- 任务 / 技能 ----------
  function claimQuest(id) {
    const res = E.claimQuest(state, id, Date.now());
    if (!res.ok) {
      if (res.reason === 'incomplete') toast('还差 ' + (res.target - res.progress) + ' 步，继续练');
      else if (res.reason === 'claimed') toast('这个任务已经领过了');
      else toast('任务已更新，看看新的今日修行');
      render();
      return;
    }
    save();
    render();
    after('+' + res.xp + ' XP · ' + res.quest.title, res.achievements);
  }
  function unlockSkill(id) {
    const res = E.unlockSkill(state, id, Date.now());
    if (!res.ok) {
      if (res.reason === 'level') toast('需要达到 ' + res.required + ' 级');
      else if (res.reason === 'points') toast('技能点不足，还差 ' + (res.need - res.have) + ' 点');
      else if (res.reason === 'requires') toast('前置技能还没点亮');
      else if (res.reason === 'already_unlocked') toast('这个技能已经悟了');
      else toast('暂时无法解锁');
      return;
    }
    save();
    render();
    after('已悟「' + res.node.name + '」 · +' + res.xp + ' XP', res.achievements);
  }

  // ---------- 笔记 ----------
  function openNoteForm() {
    ui.noteForm = true;
    ui.noteView = null;
    ui.session = null;
    ui.blind = null;
    render(true);
  }
  function closeNoteForm() {
    ui.noteForm = false;
    render(true);
  }
  function openNote(id) {
    ui.noteView = id;
    ui.noteForm = false;
    render(true);
  }
  function closeNote() {
    ui.noteView = null;
    render(true);
  }
  function deleteNote(id) {
    if (!window.confirm('删除这篇品鉴笔记？此操作不可撤销。')) return;
    const res = E.deleteNote(state, id);
    if (!res.ok) { toast('笔记不存在'); return; }
    ui.noteView = null;
    save();
    render(true);
    toast('笔记已删除');
  }
  function saveNote(form) {
    const fd = new FormData(form);
    const structure = {};
    ['sweetness', 'acidity', 'tannin', 'body', 'alcohol', 'finish'].forEach(function (k) {
      structure[k] = Number(fd.get(k) || 0);
    });
    const input = {
      wine: fd.get('wine'),
      producer: fd.get('producer'),
      vintage: fd.get('vintage'),
      type: fd.get('type'),
      region: fd.get('region'),
      grapes: fd.get('grapes'),
      rating: Number(fd.get('rating') || 0),
      aromas: fd.getAll('aroma'),
      structure: structure,
      pairing: fd.get('pairing'),
      notes: fd.get('notes')
    };
    const res = E.saveTastingNote(state, input, Date.now());
    if (!res.ok) { toast(res.reason === 'wine_required' ? '先写下酒名，再保存' : '保存失败'); return; }
    ui.noteForm = false;
    ui.noteView = res.note.id;
    save();
    render(true);
    after('这一杯已记下 · +' + res.xp + ' XP', res.achievements);
  }

  // ---------- 导入导出 ----------
  function exportText() {
    return JSON.stringify(E.exportPayload(state, Date.now()), null, 2);
  }
  function downloadExport() {
    const text = exportText();
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sommelier-path-' + E.dayKey(Date.now()) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('存档已导出 · 若没有下载，请用「复制存档」');
    } catch (e) {
      toast('导出失败，请用「复制存档」');
    }
  }
  async function copyExport() {
    const text = exportText();
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (err) { ok = false; }
    }
    toast(ok ? '存档已复制到剪贴板' : '复制失败，请用「导出存档」', ok ? '' : 'warn');
  }
  function importReason(reason) {
    if (reason === 'not_sommelier_path') return '这不是酒途的存档';
    if (reason === 'newer_version') return '存档来自更新版本，请升级后再导入';
    return '存档内容不完整';
  }
  function applyImport(text) {
    let payload;
    try { payload = JSON.parse(text); } catch (e) { toast('解析失败：不是有效的 JSON', 'warn'); return; }
    const res = E.validateImport(payload, Date.now());
    if (!res.ok) { toast(importReason(res.reason), 'warn'); return; }
    state = res.state;
    E.ensureDaily(state, Date.now());
    resetUi();
    save();
    render(true);
    toast('存档已恢复，继续你的酒标');
  }
  function pasteImport() {
    const text = window.prompt('粘贴酒途存档 JSON：');
    if (text) applyImport(text);
  }
  function resetAll() {
    if (!window.confirm('清空所有进度？此操作不可撤销。建议先导出存档。')) return;
    Store.clear(CFG.storageKey);
    state = E.createInitialState({ now: Date.now() });
    resetUi();
    render(true);
    toast('已清空，重新开始');
  }

  // ---------- 传感器 ----------
  const Hardware = (function () {
    let attached = false;
    let status = 'off';
    let readings = 0;
    let lastTilt = 0, lastTap = 0, lastShake = 0;
    let cb = {};

    function valid(v) {
      return v && typeof v.x === 'number' && typeof v.y === 'number' && typeof v.z === 'number';
    }
    function markReady() {
      readings++;
      if (readings === 6 && status !== 'ready') {
        status = 'ready';
        if (cb.onStatus) cb.onStatus(status);
      }
    }
    function onOrientation(e) {
      if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
      if (Math.abs(e.gamma) < 0.2 && Math.abs(e.beta) < 0.2) return; // 桌面常发全 0，不算有效读数
      markReady();
      const now = Date.now();
      if (now - lastTilt < 420) return;
      if (e.gamma < -14) { lastTilt = now; if (cb.onMove) cb.onMove(-1); }
      else if (e.gamma > 14) { lastTilt = now; if (cb.onMove) cb.onMove(1); }
    }
    function onMotion(e) {
      const a = e.acceleration;
      let mag = null;
      if (valid(a)) {
        mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
      } else if (valid(e.accelerationIncludingGravity)) {
        const g = e.accelerationIncludingGravity;
        mag = Math.abs(Math.sqrt(g.x * g.x + g.y * g.y + g.z * g.z) - 9.81);
      }
      if (mag === null || mag < 0.2) return;
      markReady();
      const now = Date.now();
      if (mag > 6 && now - lastTap > 700) {
        lastTap = now;
        if (cb.onTap) cb.onTap();
      }
      if (mag > 16 && now - lastShake > 1200) {
        lastShake = now;
        if (cb.onShake) cb.onShake();
      }
    }
    function attach() {
      if (attached || typeof window === 'undefined') return;
      attached = true;
      window.addEventListener('deviceorientation', onOrientation);
      window.addEventListener('devicemotion', onMotion);
      if (status === 'off') {
        status = 'waiting';
        if (cb.onStatus) cb.onStatus(status);
      }
    }
    function init(callbacks) {
      cb = callbacks || {};
      attach();
    }
    async function request() {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const r = await DeviceOrientationEvent.requestPermission();
          if (r !== 'granted') {
            status = 'denied';
            if (cb.onStatus) cb.onStatus(status);
            return status;
          }
        }
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          const r2 = await DeviceMotionEvent.requestPermission();
          if (r2 !== 'granted') {
            status = 'denied';
            if (cb.onStatus) cb.onStatus(status);
            return status;
          }
        }
        attach();
        return status;
      } catch (e) {
        status = 'denied';
        if (cb.onStatus) cb.onStatus(status);
        return status;
      }
    }
    return { init: init, request: request, status: function () { return status; } };
  })();

  function initHardware() {
    Hardware.init({
      onMove: function (d) {
        if (!ui.watchMode || !ui.watch) return;
        watchMove(d);
      },
      onTap: function () {
        if (!ui.watchMode) return;
        if (ui.watch && !ui.watch.answered) watchConfirm();
      },
      onShake: function () {
        if (!ui.watchMode || !ui.watch) return;
        if (ui.watch.answered) watchConfirm();
      },
      onStatus: function (s) {
        ui.hardware = s;
        if (ui.watchMode) render();
      }
    });
  }

  function enableSensors() {
    Hardware.request().then(function (s) {
      ui.hardware = s;
      render();
      if (s === 'denied') toast('传感器权限被拒绝，可在系统设置中开启', 'warn');
      else toast('传感器已监听；在手机上倾斜或轻敲试试');
    });
  }

  // ---------- 动作分发 ----------
  function handleAction(action, data) {
    switch (action) {
      case 'start-review': startReview(); break;
      case 'flip-card': flipCard(); break;
      case 'grade': gradeCard(Number(data.grade)); break;
      case 'exit-session': exitSession(); break;
      case 'start-blind': startBlind(); break;
      case 'answer-blind': if (!ui.blind || !ui.blind.answered) answerBlind(Number(data.index)); break;
      case 'reveal-clue': revealClue(); break;
      case 'next-blind': nextBlind(); break;
      case 'claim-quest': claimQuest(data.id); break;
      case 'unlock-skill': unlockSkill(data.id); break;
      case 'new-note': openNoteForm(); break;
      case 'cancel-note': closeNoteForm(); break;
      case 'open-note': openNote(data.id); break;
      case 'close-note': closeNote(); break;
      case 'delete-note': deleteNote(data.id); break;
      case 'library-filter':
        ui.libraryCat = data.cat || 'all';
        render();
        break;
      case 'export': downloadExport(); break;
      case 'copy-export': copyExport(); break;
      case 'import':
        if (importInput) importInput.click();
        break;
      case 'import-paste': pasteImport(); break;
      case 'reset': resetAll(); break;
      case 'watch-mode':
        ui.watchMode = true;
        history.replaceState(null, '', location.pathname + '?watch=1' + (location.hash || ''));
        startWatch();
        render(true);
        break;
      case 'exit-watch':
        ui.watchMode = false;
        history.replaceState(null, '', location.pathname + (location.hash || ''));
        render(true);
        break;
      case 'watch-select':
        if (ui.watch && !ui.watch.answered) {
          ui.watch.selected = Number(data.index);
          render();
        }
        break;
      case 'watch-prev': watchMove(-1); break;
      case 'watch-next': watchMove(1); break;
      case 'watch-confirm': watchConfirm(); break;
      case 'watch-restart':
        startWatch();
        render(true);
        break;
      case 'enable-sensors': enableSensors(); break;
      default: break;
    }
  }

  document.addEventListener('click', function (ev) {
    const target = ev.target;
    if (!target || !target.closest) return;
    const nav = target.closest('[data-nav]');
    if (nav) {
      ev.preventDefault();
      navigate(nav.getAttribute('data-nav'));
      return;
    }
    const el = target.closest('[data-action]');
    if (!el) return;
    ev.preventDefault();
    handleAction(el.getAttribute('data-action'), el.dataset);
  });

  document.addEventListener('submit', function (ev) {
    if (ev.target.id === 'onboarding-form') {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      E.completeOnboarding(state, { name: fd.get('name'), focus: fd.get('focus') }, Date.now());
      ui.view = 'today';
      ui.session = null;
      ui.blind = null;
      ui.noteForm = false;
      ui.noteView = null;
      save();
      render(true);
      const focus = D.FOCUS_OPTIONS.filter(function (f) { return f.id === state.profile.focus; })[0];
      toast('酒标已开启 · 先修' + (focus ? focus.name : '品鉴'));
      return;
    }
    if (ev.target.id === 'note-form') {
      ev.preventDefault();
      saveNote(ev.target);
    }
  });

  document.addEventListener('keydown', function (ev) {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('flashcard')) {
      ev.preventDefault();
      flipCard();
    }
  });

  if (importInput) {
    importInput.addEventListener('change', function () {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () { applyImport(String(reader.result || '')); };
      reader.onerror = function () { toast('文件读取失败', 'warn'); };
      reader.readAsText(file);
      importInput.value = '';
    });
  }

  window.addEventListener('hashchange', function () {
    const v = parseView();
    if (v !== ui.view) {
      ui.view = v;
      ui.session = null;
      ui.blind = null;
      ui.noteForm = false;
      ui.noteView = null;
      render(true);
    }
  });

  function registerSW() {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* offline cache is optional */ });
      });
    }
  }

  // ---------- 启动 ----------
  (function boot() {
    const now = Date.now();
    const saved = Store.load(CFG.storageKey);
    state = saved ? E.normalizeState(saved, now) : E.createInitialState({ now: now });
    if (state.profile.onboarded) E.ensureDaily(state, now);
    ui = {
      view: parseView(), now: now, session: null, blind: null, watch: null,
      noteForm: false, noteView: null, libraryCat: 'all',
      watchMode: watchRequested(), hardware: 'off', storageWarned: false
    };
    if (ui.watchMode && state.profile.onboarded) startWatch();
    render(true);
    initHardware();
    registerSW();
  })();
})();
