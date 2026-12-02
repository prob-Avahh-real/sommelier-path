/* 酒途 · 渲染层
 * 只负责把状态渲染成 HTML；不修改状态、不读存储、不取当前时间（用 ui.now）。
 */
(function (root) {
  'use strict';
  const D = root.SP.Data;
  const E = root.SP.Engine;
  const CFG = D.CONFIG;

  const NAV = [
    { id: 'today', glyph: '今', label: '今日' },
    { id: 'training', glyph: '习', label: '训练' },
    { id: 'journal', glyph: '记', label: '笔记' },
    { id: 'growth', glyph: '长', label: '成长' },
    { id: 'stats', glyph: '数', label: '数据' }
  ];
  const CAT_NAME = {};
  D.CARD_CATEGORIES.forEach(function (c) { CAT_NAME[c.id] = c.name; });
  const CAT_GLYPH = {};
  D.CARD_CATEGORIES.forEach(function (c) { CAT_GLYPH[c.id] = c.glyph; });
  const ATTR = {};
  CFG.attributes.forEach(function (a) { ATTR[a.id] = a; });
  const ORDINAL = ['壹', '贰', '叁', '肆', '伍'];

  function esc(v) {
    return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct(n) { return Math.max(0, Math.min(100, Number(n) || 0)); }
  function monthDay(ts) {
    const d = new Date(ts);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function weekday(ts) {
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(ts).getDay()];
  }
  function fmtDay(day) {
    const p = String(day || '').split('-');
    if (p.length !== 3) return day || '';
    return Number(p[1]) + '月' + Number(p[2]) + '日';
  }
  function shortDay(day) {
    const p = String(day || '').split('-');
    return p.length === 3 ? p[1] + '.' + p[2] : day;
  }
  function fmtYear(ts) {
    return new Date(ts).getFullYear();
  }
  function dots(n, max) {
    const total = max || 5;
    let html = '<span class="dots" aria-label="' + n + ' / ' + total + '">';
    for (let i = 1; i <= total; i++) html += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return html + '</span>';
  }
  function bar(value, max) {
    return '<span class="bar"><span style="width:' + pct(value / (max || 5) * 100) + '%"></span></span>';
  }
  function btn(label, action, data, cls) {
    let attrs = ' data-action="' + esc(action) + '"';
    if (data) Object.keys(data).forEach(function (k) { attrs += ' data-' + k + '="' + esc(data[k]) + '"'; });
    return '<button type="button" class="' + (cls || 'btn btn-primary') + '"' + attrs + '>' + label + '</button>';
  }
  function headerLine(state, now) {
    return '<header class="topline"><span class="today-date">' + monthDay(now) + ' · ' + weekday(now) + '</span>' +
      '<span class="streak">连 ' + state.profile.streak + ' 天</span></header>';
  }
  function pageHead(kicker, title, sub, action) {
    return '<header class="page-head">' +
      '<div class="kicker">' + esc(kicker) + '</div>' +
      '<div class="page-title-row"><h1 class="page-title">' + esc(title) + '</h1>' + (action || '') + '</div>' +
      (sub ? '<p class="page-sub">' + esc(sub) + '</p>' : '') +
      '</header>';
  }
  function navBar(view) {
    return '<nav class="nav" aria-label="主导航">' + NAV.map(function (n) {
      return '<button type="button" class="nav-item' + (view === n.id ? ' active' : '') + '" data-nav="' + n.id + '" aria-current="' + (view === n.id ? 'page' : 'false') + '">' +
        '<span class="nav-glyph">' + n.glyph + '</span><span class="nav-label">' + n.label + '</span></button>';
    }).join('') + '</nav>';
  }

  // ---------- 首页 ----------
  function labelCard(state, now) {
    const info = E.levelInfo(state.profile.xp);
    const title = E.activeTitle(state);
    return '<article class="label-card">' +
      '<div class="label-brand"><span>' + esc(CFG.englishName) + '</span><span>EST. ' + fmtYear(state.profile.createdAt || now) + '</span></div>' +
      '<h1 class="label-name">' + esc(state.profile.name) + '</h1>' +
      '<div class="label-rank">第 ' + info.level + ' 级 · ' + esc(info.rank.name) + (title ? ' · ' + esc(title) : '') + '</div>' +
      '<div class="label-bar"><span style="width:' + info.pct + '%"></span></div>' +
      '<div class="label-meta"><span>' + info.intoXp + ' / ' + info.spanXp + ' XP</span><span>经验 ' + state.profile.xp + '</span></div>' +
      '<p class="label-motto">' + esc(info.rank.motto) + '</p>' +
      '<span class="label-seal" aria-hidden="true">' + esc(info.rank.short) + '</span>' +
      '</article>';
  }

  function questRow(state, item, i) {
    const q = item.quest;
    const done = item.done;
    const p = item.progress;
    let side;
    if (q.claimed) side = '<span class="quest-stamp">已领</span>';
    else if (done) side = '<button type="button" class="btn-claim" data-action="claim-quest" data-id="' + esc(q.id) + '">领取</button>';
    else side = '<span class="quest-count">' + p + '/' + q.target + '</span>';
    return '<div class="quest' + (q.claimed ? ' is-done' : '') + '">' +
      '<span class="quest-index">' + ORDINAL[i] + '</span>' +
      '<div class="quest-main">' +
      '<div class="quest-title">' + esc(q.title) + '</div>' +
      '<div class="quest-sub">' + esc(ATTR[q.attr] ? ATTR[q.attr].name : '') + ' +5 · ' + q.xp + ' XP</div>' +
      '<div class="quest-progress"><span style="width:' + pct(p / q.target * 100) + '%"></span></div>' +
      '</div>' +
      '<div class="quest-side">' + side + '</div>' +
      '</div>';
  }

  function renderToday(state, ui) {
    const now = ui.now;
    const o = E.overview(state, now);
    const reviewNum = o.dueCount > 0 ? o.dueCount : (o.newCount > 0 ? Math.min(CFG.session.newLimit, o.newCount) : '∞');
    const reviewLabel = o.dueCount > 0 ? '张到期' : (o.newCount > 0 ? '张新卡' : '自由复习');
    const claimed = o.quests.filter(function (x) { return x.quest.claimed; }).length;
    return '<div class="view view-today">' +
      headerLine(state, now) +
      labelCard(state, now) +
      '<div class="quick-row">' +
      '<button type="button" class="quick" data-action="start-review"><span class="quick-num">' + reviewNum + '</span><span class="quick-label">' + reviewLabel + '</span><span class="quick-sub">间隔复习</span></button>' +
      '<button type="button" class="quick" data-action="start-blind"><span class="quick-num">' + o.accuracy + '<small>%</small></span><span class="quick-label">盲品正确率</span><span class="quick-sub">盲品训练</span></button>' +
      '<button type="button" class="quick" data-action="new-note"><span class="quick-num">' + o.notes + '</span><span class="quick-label">篇笔记</span><span class="quick-sub">记一杯</span></button>' +
      '</div>' +
      (state.profile.skillPoints > 0 ? '<button type="button" class="skill-nudge" data-nav="growth"><span>有 ' + state.profile.skillPoints + ' 点可悟</span><strong>去技能树</strong></button>' : '') +
      '<section class="section">' +
      '<div class="section-head"><h2>今日修行</h2><span class="section-count">' + claimed + ' / ' + o.quests.length + ' 已领</span></div>' +
      '<div class="quest-list">' + o.quests.map(function (x, i) { return questRow(state, x, i); }).join('') + '</div>' +
      '</section>' +
      '<footer class="tip"><span class="tip-label">今日一句</span><p>' + esc(E.tipOfDay(now)) + '</p></footer>' +
      '</div>';
  }

  // ---------- 训练 ----------
  function renderTraining(state, ui) {
    const o = E.overview(state, ui.now);
    const filter = ui.libraryCat || 'all';
    const cards = D.CARDS.filter(function (c) { return filter === 'all' || c.cat === filter; });
    const chips = [{ id: 'all', name: '全部', glyph: '库' }].concat(D.CARD_CATEGORIES).map(function (c) {
      const count = c.id === 'all' ? D.CARDS.length : D.CARDS.filter(function (x) { return x.cat === c.id; }).length;
      return '<button type="button" class="chip' + (filter === c.id ? ' active' : '') + '" data-action="library-filter" data-cat="' + c.id + '">' + c.name + ' <small>' + count + '</small></button>';
    }).join('');
    const library = cards.map(function (c) {
      return '<details class="kb-card"><summary><span class="seal-mini">' + CAT_GLYPH[c.cat] + '</span><span class="kb-front">' + esc(c.front) + '</span></summary>' +
        '<div class="kb-body"><p>' + esc(c.back) + '</p><p class="kb-tip">' + esc(c.tip) + '</p></div></details>';
    }).join('');
    const labelGuide = E.hasUnlock(state, 'label_guide') ?
      '<section class="section"><div class="section-head"><h2>酒标速查</h2><span class="section-count">已解锁</span></div>' +
      '<div class="guide-list">' + D.LABEL_GUIDE.map(function (g) {
        return '<div class="guide-row"><strong>' + esc(g.term) + '</strong><p>' + esc(g.text) + '</p></div>';
      }).join('') + '</div></section>' : '';

    return '<div class="view">' +
      headerLine(state, ui.now) +
      pageHead('练习', '把手感练出来', '到期就复习，弱项就多练。') +
      '<section class="practice">' +
      '<div class="practice-copy"><span class="kicker">知识卡 · 间隔复习</span>' +
      '<h3>' + (o.dueCount > 0 ? o.dueCount + ' 张到期' : '从新卡开始') + '</h3>' +
      '<p>' + o.newCount + ' 张未学 · 共 ' + o.totalCards + ' 张</p></div>' +
      '<button type="button" class="btn btn-primary" data-action="start-review">开始复习</button>' +
      '</section>' +
      '<section class="practice">' +
      '<div class="practice-copy"><span class="kicker">盲品 · 线索推理</span>' +
      '<h3>' + o.accuracy + '% 正确率</h3><p>连中 ' + state.stats.currentBlindStreak + ' 题 · 最佳 ' + state.stats.bestBlindStreak + ' 题</p></div>' +
      '<button type="button" class="btn btn-primary" data-action="start-blind">开始 5 题</button>' +
      '</section>' +
      '<section class="section"><div class="section-head"><h2>六维掌握</h2><span class="section-count">属性等级</span></div>' +
      '<div class="mastery">' + o.attrs.map(function (a) {
        return '<div class="mastery-row"><span class="mastery-glyph">' + a.glyph + '</span>' +
          '<div class="mastery-main"><div class="mastery-top"><span>' + a.name + '</span><small>Lv.' + a.level + '</small></div>' + bar(a.pct, 100) + '</div>' +
          '<span class="mastery-xp">' + a.xp + '</span></div>';
      }).join('') + '</div></section>' +
      labelGuide +
      '<section class="section"><div class="section-head"><h2>知识库</h2><span class="section-count">' + cards.length + ' 张</span></div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="kb-list">' + library + '</div></section>' +
      '</div>';
  }

  // ---------- 笔记 ----------
  function renderJournal(state, ui) {
    const notes = state.notes;
    const body = notes.length === 0 ?
      '<div class="empty"><span class="empty-seal">杯</span><p>还没有笔记。<br>第一杯，从记住它的香气开始。</p>' +
      '<button type="button" class="btn btn-primary" data-action="new-note">记下第一杯</button></div>' :
      '<div class="note-list">' + notes.map(function (n) {
        const meta = [n.producer, n.vintage, n.region].filter(Boolean).join(' · ');
        const aromas = n.aromas.slice(0, 2).join(' / ');
        return '<button type="button" class="note-row" data-action="open-note" data-id="' + esc(n.id) + '">' +
          '<span class="note-date">' + shortDay(n.day) + '</span>' +
          '<span class="note-main"><strong>' + esc(n.wine) + '</strong><small>' + esc(meta || n.type || '—') + '</small></span>' +
          '<span class="note-side">' + dots(n.rating) + '<small>' + esc(aromas || '—') + '</small></span>' +
          '</button>';
      }).join('') + '</div>';
    return '<div class="view">' + headerLine(state, ui.now) +
      pageHead('品鉴', '我的杯子', notes.length + ' 篇记录，都是你自己的味觉坐标。',
        '<button type="button" class="btn btn-small" data-action="new-note">记一杯</button>') +
      body + '</div>';
  }

  function structureRow(label, v) {
    let cells = '';
    for (let i = 1; i <= 5; i++) cells += '<i class="' + (i <= v ? 'on' : '') + '"></i>';
    return '<div class="structure-item"><span>' + label + '</span><div class="mini-bar">' + cells + '</div><small>' + v + '/5</small></div>';
  }

  function renderNoteDetail(state, ui) {
    const n = state.notes.filter(function (x) { return x.id === ui.noteView; })[0];
    if (!n) return renderJournal(state, ui);
    const meta = [n.producer, n.vintage, n.type].filter(Boolean).join(' · ');
    return '<div class="view note-detail">' +
      '<header class="session-head"><button type="button" class="btn-icon" data-action="close-note" aria-label="返回笔记">←</button>' +
      '<span class="session-progress">品鉴笔记</span><button type="button" class="btn-icon danger" data-action="delete-note" data-id="' + esc(n.id) + '" aria-label="删除笔记">删</button></header>' +
      '<div class="detail-head"><span class="kicker">' + fmtDay(n.day) + '</span><h1>' + esc(n.wine) + '</h1>' +
      (meta ? '<p class="detail-sub">' + esc(meta) + '</p>' : '') +
      '<div class="detail-rating">' + dots(n.rating) + '<span>' + (n.rating ? n.rating + ' / 5' : '未评分') + '</span></div></div>' +
      (n.region || n.grapes ? '<div class="detail-facts">' +
        (n.region ? '<div><span>产区</span><strong>' + esc(n.region) + '</strong></div>' : '') +
        (n.grapes ? '<div><span>品种</span><strong>' + esc(n.grapes) + '</strong></div>' : '') +
        '</div>' : '') +
      (n.aromas.length ? '<section class="detail-section"><h3>香气</h3><div class="aroma-row">' + n.aromas.map(function (a) {
        return '<span class="aroma-tag">' + esc(a) + '</span>';
      }).join('') + '</div></section>' : '') +
      '<section class="detail-section"><h3>结构</h3><div class="structure-grid">' +
      structureRow('甜度', n.structure.sweetness || 0) +
      structureRow('酸度', n.structure.acidity || 0) +
      structureRow('单宁', n.structure.tannin || 0) +
      structureRow('酒体', n.structure.body || 0) +
      structureRow('酒精', n.structure.alcohol || 0) +
      structureRow('余味', n.structure.finish || 0) +
      '</div></section>' +
      (n.pairing ? '<section class="detail-section"><h3>配餐</h3><p>' + esc(n.pairing) + '</p></section>' : '') +
      (n.notes ? '<section class="detail-section"><h3>手记</h3><p class="note-prose">' + esc(n.notes) + '</p></section>' : '') +
      '</div>';
  }

  function renderNoteForm(state, ui) {
    const rating = [5, 4, 3, 2, 1].map(function (v) {
      return '<label class="rating-opt"><input type="radio" name="rating" value="' + v + '"' + (v === 4 ? ' checked' : '') + '><span>' + v + '</span></label>';
    }).join('');
    const aromas = D.AROMA_GROUPS.map(function (g) {
      return '<div class="aroma-group"><div class="aroma-group-name">' + esc(g.name) + '</div><div class="aroma-options">' +
        g.tags.map(function (t) {
          return '<label class="aroma-option"><input type="checkbox" name="aroma" value="' + esc(t) + '"><span>' + esc(t) + '</span></label>';
        }).join('') + '</div></div>';
    }).join('');
    const ranges = [
      ['sweetness', '甜度', 1], ['acidity', '酸度', 3], ['tannin', '单宁', 3],
      ['body', '酒体', 3], ['alcohol', '酒精感', 3], ['finish', '余味', 3]
    ].map(function (x) {
      return '<div class="range-row"><label for="r-' + x[0] + '">' + x[1] + '</label>' +
        '<input id="r-' + x[0] + '" type="range" name="' + x[0] + '" min="0" max="5" step="1" value="' + x[2] + '">' +
        '<span class="range-ends"><small>低</small><small>高</small></span></div>';
    }).join('');
    return '<div class="view note-form-view">' +
      '<header class="session-head"><button type="button" class="btn-icon" data-action="cancel-note" aria-label="取消">←</button>' +
      '<span class="session-progress">记一杯</span><button type="submit" form="note-form" class="btn-save">保存</button></header>' +
      '<form id="note-form" class="note-form" autocomplete="off">' +
      '<div class="form-title"><span class="kicker">品鉴记录</span><h1>这一杯，像什么？</h1></div>' +
      '<label class="field"><span>酒名 <b>*</b></span><input name="wine" maxlength="80" required placeholder="例如 Barolo Riserva"></label>' +
      '<div class="field-row"><label class="field"><span>酒庄</span><input name="producer" maxlength="80" placeholder="酒庄 / 生产者"></label>' +
      '<label class="field"><span>年份</span><input name="vintage" maxlength="8" inputmode="numeric" placeholder="2018"></label></div>' +
      '<div class="field-row"><label class="field"><span>类型</span><select name="type"><option value="">选择</option><option>红葡萄酒</option><option>白葡萄酒</option><option>桃红</option><option>起泡</option><option>甜酒</option><option>加强酒</option></select></label>' +
      '<label class="field"><span>产区</span><input name="region" maxlength="80" placeholder="例如 皮埃蒙特"></label></div>' +
      '<label class="field"><span>品种</span><input name="grapes" maxlength="120" placeholder="例如 内比奥罗"></label>' +
      '<div class="field"><span>评分</span><div class="rating">' + rating + '</div></div>' +
      '<div class="field"><span>香气</span><div class="aroma-groups">' + aromas + '</div></div>' +
      '<div class="field"><span>结构</span><div class="ranges">' + ranges + '</div></div>' +
      '<label class="field"><span>配餐</span><input name="pairing" maxlength="120" placeholder="例如 炖牛肉、硬质奶酪"></label>' +
      '<label class="field"><span>手记</span><textarea name="notes" rows="5" maxlength="2000" placeholder="颜色、香气、口感、结论……写你真正闻到的。"></textarea></label>' +
      '<button type="submit" class="btn btn-primary btn-block form-submit">保存这一杯</button>' +
      '<p class="fine">保存后会自动计入今日任务与品鉴属性。</p>' +
      '</form></div>';
  }

  // ---------- 成长 ----------
  function renderGrowth(state, ui) {
    const info = E.levelInfo(state.profile.xp);
    const ranks = CFG.ranks.map(function (r) {
      const current = info.rank.name === r.name;
      return '<div class="rank-row' + (current ? ' current' : '') + '"><span class="rank-level">Lv.' + r.minLevel + '</span>' +
        '<div><strong>' + r.name + '</strong><small>' + r.motto + '</small></div>' + (current ? '<em>此刻</em>' : '') + '</div>';
    }).join('');
    const branches = D.SKILL_BRANCHES.map(function (b) {
      const nodes = b.nodes.map(function (n) {
        const unlocked = state.skills.indexOf(n.id) >= 0;
        const levelOk = info.level >= n.levelReq;
        const reqOk = n.requires.every(function (id) { return state.skills.indexOf(id) >= 0; });
        const pointsOk = state.profile.skillPoints >= n.cost;
        const available = !unlocked && levelOk && reqOk && pointsOk;
        let status = '可悟';
        if (unlocked) status = '已悟';
        else if (!levelOk) status = '需 ' + n.levelReq + ' 级';
        else if (!reqOk) status = '前置未悟';
        else if (!pointsOk) status = '需 ' + n.cost + ' 点';
        const meta = n.cost + ' 点 · 需 ' + n.levelReq + ' 级' +
          (n.requires.length ? ' · 前置「' + n.requires.map(function (id) { return D.SKILL_BY_ID[id].name; }).join(' / ') + '」' : '');
        const inner = '<span class="node-seal">' + b.glyph + '</span><span class="node-body"><span class="node-name">' + n.name + '</span>' +
          '<span class="node-desc">' + n.desc + '</span><span class="node-meta">' + meta + '</span></span>' +
          '<span class="node-state">' + status + '</span>';
        if (unlocked) {
          return '<div class="skill-node unlocked">' + inner + '</div>';
        }
        return '<button type="button" class="skill-node ' + (available ? 'available' : 'locked') + '" data-action="unlock-skill" data-id="' + n.id + '">' + inner + '</button>';
      }).join('');
      return '<section class="branch"><div class="branch-head"><span class="branch-glyph">' + b.glyph + '</span><div><h3>' + b.name + '</h3><p>' + b.desc + '</p></div></div>' +
        '<div class="skill-nodes">' + nodes + '</div></section>';
    }).join('');
    const achievements = D.ACHIEVEMENTS.map(function (a) {
      const at = state.achievements[a.id];
      return '<div class="achievement' + (at ? ' unlocked' : '') + '"><span class="ach-glyph">' + a.glyph + '</span>' +
        '<div><strong>' + a.name + '</strong><p>' + a.desc + '</p><small>' + (at ? fmtDay(E.dayKey(at)) + ' 解锁' : '未解锁') + '</small></div></div>';
    }).join('');
    return '<div class="view">' + headerLine(state, ui.now) +
      pageHead('成长', '慢慢成为懂酒的人', '等级给技能点，技能改变你练习的效率。') +
      '<section class="growth-top"><div class="growth-level"><span class="kicker">当前酒标</span><strong>Lv.' + info.level + '</strong><p>' + info.rank.name + ' · ' + info.intoXp + ' / ' + info.spanXp + ' XP</p>' +
      '<div class="label-bar"><span style="width:' + info.pct + '%"></span></div></div>' +
      '<div class="skill-points"><span>技能点</span><strong>' + state.profile.skillPoints + '</strong><small>升级 +1</small></div></section>' +
      '<section class="section"><div class="section-head"><h2>等级之路</h2><span class="section-count">六阶</span></div><div class="rank-ladder">' + ranks + '</div></section>' +
      '<section class="section"><div class="section-head"><h2>技能树</h2><span class="section-count">' + state.skills.length + ' / ' + D.SKILL_NODES.length + ' 已悟</span></div>' + branches + '</section>' +
      '<section class="section"><div class="section-head"><h2>成就</h2><span class="section-count">' + Object.keys(state.achievements).length + ' / ' + D.ACHIEVEMENTS.length + '</span></div>' +
      '<div class="achievement-grid">' + achievements + '</div></section>' +
      '</div>';
  }

  // ---------- 数据 ----------
  function xpChart(series) {
    const W = 340, H = 132, L = 8, R = 8, T = 14, B = 24;
    const max = Math.max(10, Math.max.apply(null, series.map(function (s) { return s.xp; })));
    const bw = (W - L - R) / series.length;
    let bars = '';
    series.forEach(function (s, i) {
      const h = Math.round((s.xp / max) * (H - T - B));
      const x = L + i * bw + 2;
      const y = H - B - h;
      bars += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + (bw - 4).toFixed(1) + '" height="' + Math.max(1, h) + '" rx="1" class="chart-bar"><title>' + s.day + ' · ' + s.xp + ' XP</title></rect>';
      if (i % 3 === 0) {
        bars += '<text x="' + (x + (bw - 4) / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" class="chart-label">' + shortDay(s.day) + '</text>';
      }
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="最近十四天经验">' +
      '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" class="chart-axis"/>' + bars + '</svg>';
  }

  function renderStats(state, ui) {
    const o = E.overview(state, ui.now);
    const storage = root.SP.Store && root.SP.Store.available() ? '本机存储已连接' : '本机存储不可用';
    const hardware = { off: '未启用', waiting: '等待读数', ready: '传感器已就绪', denied: '权限被拒绝', unsupported: '设备不支持' }[ui.hardware] || '未启用';
    return '<div class="view">' + headerLine(state, ui.now) +
      pageHead('数据', '看见自己的进度', '数据只存本机，随时可导出。') +
      '<section class="metrics"><div class="metric"><span class="metric-num">' + state.stats.cardsReviewed + '</span><span class="metric-label">累计复习</span></div>' +
      '<div class="metric"><span class="metric-num">' + state.stats.notes + '</span><span class="metric-label">品鉴笔记</span></div>' +
      '<div class="metric"><span class="metric-num">' + o.accuracy + '<small>%</small></span><span class="metric-label">盲品正确率</span></div>' +
      '<div class="metric"><span class="metric-num">' + state.profile.streak + '</span><span class="metric-label">连续天数</span></div></section>' +
      '<section class="section"><div class="section-head"><h2>六维属性</h2><span class="section-count">总经验 ' + state.profile.xp + '</span></div>' +
      '<div class="mastery">' + o.attrs.map(function (a) {
        return '<div class="mastery-row"><span class="mastery-glyph">' + a.glyph + '</span>' +
          '<div class="mastery-main"><div class="mastery-top"><span>' + a.name + '</span><small>Lv.' + a.level + ' · ' + a.xp + ' XP</small></div>' + bar(a.pct, 100) + '</div>' +
          '<span class="mastery-xp">' + a.pct + '%</span></div>';
      }).join('') + '</div></section>' +
      '<section class="section"><div class="section-head"><h2>最近十四天</h2><span class="section-count">每日经验</span></div>' +
      '<div class="chart-wrap">' + xpChart(o.series) + '</div></section>' +
      '<section class="section"><div class="section-head"><h2>设置与备份</h2><span class="section-count">' + storage + '</span></div>' +
      '<div class="settings">' +
      '<button type="button" class="setting-row" data-action="export"><span>导出存档<small>下载完整 JSON</small></span><em>↓</em></button>' +
      '<button type="button" class="setting-row" data-action="copy-export"><span>复制存档<small>写入剪贴板</small></span><em>⧉</em></button>' +
      '<button type="button" class="setting-row" data-action="import"><span>导入存档<small>选择 JSON 文件</small></span><em>↑</em></button>' +
      '<button type="button" class="setting-row" data-action="import-paste"><span>粘贴导入<small>从文本恢复</small></span><em>⌘V</em></button>' +
      '<button type="button" class="setting-row" data-action="watch-mode"><span>手表模式<small>表盘答题 · 触屏 / 指环 / 手杖</small></span><em>⌚</em></button>' +
      '<button type="button" class="setting-row" data-action="enable-sensors"><span>启用传感器<small>' + hardware + '</small></span><em>◉</em></button>' +
      '<button type="button" class="setting-row danger" data-action="reset"><span>清空进度<small>不可撤销，请先导出</small></span><em>×</em></button>' +
      '</div></section>' +
      '<p class="fine">酒途 v' + CFG.version + ' · ' + esc(CFG.appName) + '<br>内容用于学习与个人记录，不替代认证课程。</p>' +
      '</div>';
  }

  // ---------- 会话：复习 ----------
  function renderReview(state, ui) {
    const s = ui.session;
    if (!s) return renderToday(state, ui);
    if (s.index >= s.cardIds.length) {
      const gained = state.profile.xp - s.startXp;
      const again = s.results.filter(function (r) { return r.grade < 3; }).length;
      return '<div class="view session"><header class="session-head"><button type="button" class="btn-icon" data-action="exit-session" aria-label="退出">×</button>' +
        '<span class="session-progress">本轮完成</span><span class="session-xp">+' + gained + ' XP</span></header>' +
        '<div class="summary"><span class="summary-seal">毕</span><h1>这一轮，复习完了</h1>' +
        '<p>看了 ' + s.results.length + ' 张卡' + (again ? '，其中 ' + again + ' 张需要再见一次。' : '，状态都不错。') + '</p>' +
        '<div class="summary-stats"><div><strong>' + s.results.length + '</strong><span>张卡片</span></div><div><strong>+' + gained + '</strong><span>经验</span></div><div><strong>' + state.profile.skillPoints + '</strong><span>技能点</span></div></div>' +
        '<div class="summary-actions"><button type="button" class="btn btn-primary" data-action="exit-session">回到今日</button>' +
        '<button type="button" class="btn btn-ghost" data-action="start-review">再来一组</button></div></div></div>';
    }
    const card = D.CARDS.filter(function (c) { return c.id === s.cardIds[s.index]; })[0];
    const gained = state.profile.xp - s.startXp;
    return '<div class="view session"><header class="session-head"><button type="button" class="btn-icon" data-action="exit-session" aria-label="退出">×</button>' +
      '<span class="session-progress">' + (s.index + 1) + ' / ' + s.cardIds.length + ' · ' + CAT_NAME[card.cat] + '</span>' +
      '<span class="session-xp">+' + gained + ' XP</span></header>' +
      '<div class="session-bar"><span style="width:' + pct((s.index) / s.cardIds.length * 100) + '%"></span></div>' +
      '<div class="flashcard" data-action="flip-card" role="button" tabindex="0" aria-label="翻面">' +
      '<span class="flash-cat">' + CAT_GLYPH[card.cat] + ' · ' + CAT_NAME[card.cat] + '</span>' +
      '<div class="flash-front">' + esc(card.front) + '</div>' +
      (s.flipped ? '<div class="flash-back"><p>' + esc(card.back) + '</p><p class="flash-tip">' + esc(card.tip) + '</p></div>' :
        '<div class="flash-hint">轻触翻面，先自己回答一次</div>') +
      '</div>' +
      (s.flipped ?
        '<div class="grade-row">' +
        '<button type="button" class="grade grade-again" data-action="grade" data-grade="0">忘记<small>明天再来</small></button>' +
        '<button type="button" class="grade grade-hard" data-action="grade" data-grade="3">困难<small>短间隔</small></button>' +
        '<button type="button" class="grade grade-good" data-action="grade" data-grade="4">记得<small>正常</small></button>' +
        '<button type="button" class="grade grade-easy" data-action="grade" data-grade="5">简单<small>拉长</small></button>' +
        '</div>' : '<button type="button" class="btn btn-primary btn-block" data-action="flip-card">查看答案</button>') +
      '<p class="session-note">进度会自动保存。先凭记忆回答，再翻面。</p></div>';
  }

  // ---------- 会话：盲品 ----------
  function renderBlind(state, ui) {
    const b = ui.blind;
    if (!b) return renderToday(state, ui);
    if (b.summary) {
      const sum = b.summary;
      const acc = sum.total ? Math.round(sum.correct / sum.total * 100) : 0;
      return '<div class="view session"><header class="session-head"><button type="button" class="btn-icon" data-action="exit-session" aria-label="退出">×</button>' +
        '<span class="session-progress">盲品结果</span><span class="session-xp">+' + sum.xp + ' XP</span></header>' +
        '<div class="summary"><span class="summary-seal">' + (sum.correct === sum.total ? '满' : '鉴') + '</span>' +
        '<h1>' + (sum.correct === sum.total ? '全中，漂亮' : '这一轮，记住了 ' + sum.correct + ' 题') + '</h1>' +
        '<p>' + sum.correct + ' / ' + sum.total + ' 正确 · ' + acc + '%' + (sum.perfect ? ' · 完美一轮' : '') + '</p>' +
        '<div class="summary-stats"><div><strong>' + sum.correct + '</strong><span>答对</span></div><div><strong>+' + sum.xp + '</strong><span>经验</span></div><div><strong>' + state.stats.currentBlindStreak + '</strong><span>当前连中</span></div></div>' +
        '<div class="summary-actions"><button type="button" class="btn btn-primary" data-action="exit-session">回到今日</button>' +
        '<button type="button" class="btn btn-ghost" data-action="start-blind">再来一轮</button></div></div></div>';
    }
    if (b.index >= b.questions.length) {
      return '<div class="view session"><header class="session-head"><button type="button" class="btn-icon" data-action="exit-session">×</button><span class="session-progress">盲品结果</span></header><div class="summary"><p>正在结算…</p></div></div>';
    }
    const q = b.questions[b.index];
    const maxClues = Math.min(q.clues.length, 2 + E.extraHints(state));
    const revealed = Math.min(b.revealed || 1, maxClues);
    const options = q.options.map(function (label, i) {
      let cls = 'option';
      if (b.answered) {
        if (i === q.answerIndex) cls += ' correct';
        else if (i === b.selected) cls += ' wrong';
      } else if (i === b.selected) cls += ' selected';
      return '<button type="button" class="' + cls + '" data-action="answer-blind" data-index="' + i + '"' + (b.answered ? ' disabled' : '') + '>' +
        '<span class="option-index">' + 'ABCD'[i] + '</span><span>' + esc(label) + '</span></button>';
    }).join('');
    const feedback = b.answered ? '<div class="feedback ' + (b.feedback.correct ? 'ok' : 'bad') + '">' +
      '<span class="feedback-mark">' + (b.feedback.correct ? '对' : '偏') + '</span>' +
      '<div><h3>' + esc(b.feedback.wine) + ' · ' + (b.feedback.correct ? '答对' : '答案是 ' + q.options[q.answerIndex]) + '</h3>' +
      '<p>' + esc(b.feedback.explanation) + '</p><small>+' + b.feedback.xp + ' XP</small></div></div>' : '';
    return '<div class="view session blind-view"><header class="session-head"><button type="button" class="btn-icon" data-action="exit-session" aria-label="退出">×</button>' +
      '<span class="session-progress">盲品 ' + (b.index + 1) + ' / ' + b.questions.length + '</span><span class="session-xp">+' + (state.profile.xp - b.startXp) + ' XP</span></header>' +
      '<div class="session-bar"><span style="width:' + pct(b.index / b.questions.length * 100) + '%"></span></div>' +
      '<div class="blind-card"><div class="blind-top"><span class="kicker">线索 ' + revealed + ' / ' + q.clues.length + ' · ' + '★'.repeat(q.difficulty) + '</span>' +
      '<h2>' + esc(q.prompt) + '</h2></div>' +
      '<ol class="clues">' + q.clues.slice(0, revealed).map(function (c, i) {
        return '<li><span class="clue-index">' + (i + 1) + '</span><span>' + esc(c) + '</span></li>';
      }).join('') + '</ol>' +
      (revealed < maxClues && !b.answered ? '<button type="button" class="btn btn-ghost btn-small reveal" data-action="reveal-clue">再给一条线索</button>' : '') +
      '<div class="options">' + options + '</div>' + feedback + '</div>' +
      (b.answered ? '<button type="button" class="btn btn-primary btn-block" data-action="next-blind">' + (b.index + 1 >= b.questions.length ? '查看结果' : '下一题') + '</button>' : '<p class="session-note">先定结构，再推品种与产区。</p>') +
      '</div>';
  }

  // ---------- 手表 ----------
  function renderWatch(state, ui) {
    const w = ui.watch;
    const rank = E.levelInfo(state.profile.xp).rank;
    if (!w) {
      return '<div class="watch"><div class="watch-top"><span>' + rank.short + '</span><span>连 ' + state.profile.streak + ' 天</span></div><p class="watch-q">准备题目…</p></div>';
    }
    if (w.summary) {
      return '<div class="watch"><div class="watch-top"><span>' + rank.short + '</span><span>连 ' + state.profile.streak + ' 天</span></div>' +
        '<div class="watch-summary"><strong>' + w.summary.correct + ' / ' + w.summary.total + '</strong><p>本轮盲品</p><span>+' + w.summary.xp + ' XP</span></div>' +
        '<button type="button" class="watch-btn primary" data-action="watch-restart">再来一组</button>' +
        '<button type="button" class="watch-exit" data-action="exit-watch">回到完整版</button></div>';
    }
    const q = w.questions[w.index];
    if (!q) return '<div class="watch"><p class="watch-q">题目走完了。</p><button type="button" class="watch-btn primary" data-action="watch-restart">再来一组</button></div>';
    const options = q.options.map(function (label, i) {
      let cls = 'watch-option';
      if (i === w.selected) cls += ' selected';
      if (w.answered) {
        if (i === q.answerIndex) cls += ' correct';
        else if (i === w.selected) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" data-action="watch-select" data-index="' + i + '">' + esc(label) + '</button>';
    }).join('');
    return '<div class="watch"><div class="watch-top"><span>' + rank.short + ' · ' + (w.index + 1) + '/' + w.questions.length + '</span><span>连 ' + state.profile.streak + ' 天</span></div>' +
      '<h2 class="watch-q">' + esc(q.prompt) + '</h2>' +
      '<p class="watch-clue">' + esc(q.clues[0]) + '</p>' +
      '<div class="watch-options">' + options + '</div>' +
      (w.answered ? '<div class="watch-feedback ' + (w.feedback.correct ? 'ok' : 'bad') + '">' + (w.feedback.correct ? '答对' : '答错') + ' · ' + esc(w.feedback.wine) + '</div>' :
        '<div class="watch-feedback hint">轻触选项，按确认作答</div>') +
      '<div class="watch-controls"><button type="button" class="watch-btn" data-action="watch-prev">◀</button>' +
      '<button type="button" class="watch-btn primary" data-action="watch-confirm">' + (w.answered ? '下一题' : '确认') + '</button>' +
      '<button type="button" class="watch-btn" data-action="watch-next">▶</button></div>' +
      '<div class="watch-foot"><span>' + ({ off: '传感器未启用', waiting: '等待读数', ready: '传感器就绪', denied: '权限被拒', unsupported: '不支持传感器' }[ui.hardware] || '') + '</span>' +
      '<button type="button" class="watch-exit" data-action="exit-watch">完整版</button></div></div>';
  }

  // ---------- 新手 ----------
  function renderOnboarding(state, ui) {
    const focus = D.FOCUS_OPTIONS.map(function (f, i) {
      return '<label class="focus-option"><input type="radio" name="focus" value="' + f.id + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><strong>' + f.name + '</strong><small>' + f.desc + '</small></span></label>';
    }).join('');
    return '<div class="onboard"><div class="onboard-inner">' +
      '<div class="onboard-seal">侍</div>' +
      '<p class="kicker">' + esc(CFG.englishName) + '</p>' +
      '<h1>红酒师<br><em>自我养成计划</em></h1>' +
      '<p class="onboard-lede">从今天起，把喜欢变成懂得。</p>' +
      '<form id="onboarding-form" class="onboard-form" autocomplete="off">' +
      '<label class="field"><span>你的名字</span><input name="name" maxlength="24" placeholder="刻在酒标上的名字（可留空）"></label>' +
      '<fieldset class="focus-set"><legend>先修哪一门？</legend><div class="focus-grid">' + focus + '</div></fieldset>' +
      '<button type="submit" class="btn btn-primary btn-block">开启我的酒标</button>' +
      '</form>' +
      '<p class="fine">每日 10 分钟 · 数据只存在本机 · 可导出备份</p>' +
      '</div></div>';
  }

  function renderShell(state, ui) {
    const view = ui.view || 'today';
    let content;
    if (view === 'training') content = renderTraining(state, ui);
    else if (view === 'journal') content = renderJournal(state, ui);
    else if (view === 'growth') content = renderGrowth(state, ui);
    else if (view === 'stats') content = renderStats(state, ui);
    else content = renderToday(state, ui);
    return '<div class="shell">' + content + navBar(view) + '</div>';
  }

  function render(state, ui) {
    if (!state.profile.onboarded) return renderOnboarding(state, ui);
    if (ui.watchMode) return renderWatch(state, ui);
    if (ui.noteForm) return renderNoteForm(state, ui);
    if (ui.noteView) return renderNoteDetail(state, ui);
    if (ui.session) return renderReview(state, ui);
    if (ui.blind) return renderBlind(state, ui);
    return renderShell(state, ui);
  }

  root.SP.UI = {
    render: render,
    esc: esc,
    NAV: NAV
  };
})(typeof window !== 'undefined' ? window : globalThis);
