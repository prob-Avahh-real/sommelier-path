import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('../js/data.js');
const E = require('../js/engine.js');

const NOW = new Date(2026, 11, 2, 9, 0, 0).getTime(); // 2026-12-02 local
const DAY = 86400000;

function newState(name = '测试酒徒') {
  const s = E.createInitialState({ now: NOW });
  E.completeOnboarding(s, { name, focus: 'tasting' }, NOW);
  return s;
}

test('level curve and ranks are monotonic', () => {
  assert.equal(E.xpForLevel(1), 0);
  let prev = -1;
  for (let l = 1; l <= 30; l++) {
    const xp = E.xpForLevel(l);
    assert.ok(xp > prev, `level ${l} must increase`);
    prev = xp;
  }
  assert.equal(E.levelFromXp(0), 1);
  assert.equal(E.levelFromXp(E.xpForLevel(2) - 1), 1);
  assert.equal(E.levelFromXp(E.xpForLevel(2)), 2);
  assert.equal(E.levelFromXp(E.xpForLevel(10)), 10);
  assert.equal(E.rankForLevel(1).name, '闻香学徒');
  assert.equal(E.rankForLevel(10).name, '盲品术士');
  assert.equal(E.rankForLevel(20).name, '酒评宗师');
  assert.equal(E.attrInfo(0).level, 1);
  assert.equal(E.attrInfo(E.attrInfo(0).nextAtXp).level, 2);
});

test('onboarding seeds focus, first day and three quests', () => {
  const s = newState('阿岚');
  assert.equal(s.profile.onboarded, true);
  assert.equal(s.profile.name, '阿岚');
  assert.equal(s.profile.xp, 20);
  assert.equal(s.profile.skillPoints, 1);
  assert.equal(s.profile.streak, 1);
  assert.equal(s.profile.lastActiveDay, '2026-12-02');
  assert.equal(s.attrs.tasting, 60);
  assert.equal(s.daily.quests.length, 3);
  assert.equal(s.daily.quests[0].id.split('-')[0], '2026');
  assert.equal(s.stats.xpByDay['2026-12-02'], 20);
});

test('SRS schedule follows SM-2 style intervals and lapses', () => {
  const a = E.scheduleReview(null, 4, '2026-12-02', 0);
  assert.equal(a.interval, 1);
  assert.equal(a.reps, 1);
  assert.equal(a.due, '2026-12-03');
  assert.equal(a.ease, 2.52);

  const b = E.scheduleReview(a, 4, '2026-12-03', 0);
  assert.equal(b.interval, 3);
  assert.equal(b.reps, 2);
  assert.equal(b.due, '2026-12-06');

  const c = E.scheduleReview(b, 4, '2026-12-06', 0);
  assert.equal(c.interval, 8);
  assert.equal(c.reps, 3);

  const d = E.scheduleReview(c, 0, '2026-12-14', 0);
  assert.equal(d.interval, 1);
  assert.equal(d.reps, 0);
  assert.equal(d.lapses, 1);
  assert.equal(d.due, '2026-12-15');
  assert.ok(d.ease < c.ease);

  const boosted = E.scheduleReview(a, 4, '2026-12-03', 0.05);
  assert.ok(boosted.ease > b.ease);
});

test('review updates SRS, counters, XP and attributes once', () => {
  const s = newState();
  const card = DATA.CARDS.find((c) => c.cat === 'variety');
  const res = E.reviewCard(s, card.id, 4, NOW);
  assert.equal(res.ok, true);
  assert.equal(res.isNew, true);
  assert.equal(s.stats.cardsReviewed, 1);
  assert.equal(s.stats.newCards, 1);
  assert.equal(s.daily.counters.reviewed, 1);
  assert.equal(s.daily.counters.newCards, 1);
  assert.equal(s.profile.xp, 24);
  assert.ok(s.attrs[card.cat] >= 4);
  assert.equal(s.srs[card.id].due, '2026-12-03');

  const again = E.reviewCard(s, card.id, 0, NOW);
  assert.equal(again.isNew, false);
  assert.equal(s.daily.counters.reviewed, 2);
  assert.equal(s.daily.counters.newCards, 1);
  assert.equal(s.srs[card.id].reps, 0);
  assert.equal(s.srs[card.id].lapses, 1);
  assert.equal(E.reviewCard(s, 'missing-card', 4, NOW).reason, 'unknown_card');
});

test('review queue prioritises due cards then fresh cards', () => {
  const s = newState();
  const q1 = E.buildReviewQueue(s, { now: NOW, limit: 10 });
  assert.equal(q1.dueCount, 0);
  assert.equal(q1.newCount, 65);
  assert.equal(q1.cardIds.length, 4); // no due cards → respect the new-card limit

  const dueCards = DATA.CARDS.slice(0, 3);
  dueCards.forEach((c, i) => {
    s.srs[c.id] = { ease: 2.5, interval: 5, due: '2026-12-01', reps: 2, lapses: 0, lastGrade: 4, lastReviewed: '2026-11-25' };
  });
  const q2 = E.buildReviewQueue(s, { now: NOW, limit: 10 });
  assert.equal(q2.dueCount, 3);
  assert.equal(q2.cardIds.length, 7); // 3 due + 4 new limit
  assert.deepEqual(q2.cardIds.slice(0, 3).sort(), dueCards.map((c) => c.id).sort());

  const allSeen = newState();
  DATA.CARDS.forEach((c) => {
    allSeen.srs[c.id] = { ease: 2.5, interval: 10, due: '2026-12-20', reps: 3, lapses: 0, lastGrade: 4, lastReviewed: '2026-12-02' };
  });
  const q3 = E.buildReviewQueue(allSeen, { now: NOW, limit: 6 });
  assert.equal(q3.dueCount, 0);
  assert.equal(q3.free, true);
  assert.equal(q3.cardIds.length, 6);
});

test('daily quests are deterministic and claimable exactly once', () => {
  const s = newState();
  const again = newState();
  assert.deepEqual(s.daily.quests, again.daily.quests);
  const reviewQ = s.daily.quests.find((q) => q.kind === 'review');
  assert.ok(reviewQ);

  const early = E.claimQuest(s, reviewQ.id, NOW);
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'incomplete');

  s.daily.counters.reviewed = reviewQ.target;
  const xpBefore = s.profile.xp;
  const claimed = E.claimQuest(s, reviewQ.id, NOW);
  assert.equal(claimed.ok, true);
  assert.ok(s.profile.xp > xpBefore);
  assert.equal(reviewQ.claimed, true);
  assert.equal(E.claimQuest(s, reviewQ.id, NOW).reason, 'claimed');
  assert.equal(E.claimQuest(s, 'nope', NOW).reason, 'not_found');
});

test('blind sessions are unique, shuffled and scored', () => {
  const s = newState();
  const qs = E.buildBlindQuestions(s, { now: NOW, limit: 5, rng: E.makeRng('test-blind') });
  assert.equal(qs.length, 5);
  assert.equal(new Set(qs.map((q) => q.wineId)).size, 5);
  for (const q of qs) {
    const w = DATA.WINES.find((x) => x.id === q.wineId);
    assert.equal(q.options.length, 4);
    assert.ok(q.answerIndex >= 0 && q.answerIndex < 4);
    assert.equal(q.options[q.answerIndex], w.answer);
  }
  const first = qs[0];
  const right = E.answerBlind(s, first, first.answerIndex, NOW);
  assert.equal(right.correct, true);
  assert.equal(right.xp, 8);
  assert.equal(s.stats.blindAnswered, 1);
  assert.equal(s.stats.blindCorrect, 1);
  assert.equal(s.stats.currentBlindStreak, 1);

  const second = qs[1];
  const wrongIdx = (second.answerIndex + 1) % 4;
  const wrong = E.answerBlind(s, second, wrongIdx, NOW);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.xp, 3);
  assert.equal(s.stats.currentBlindStreak, 0);
  assert.equal(s.daily.counters.blindAnswered, 2);
  assert.equal(s.daily.counters.blindCorrect, 1);

  const perfect = E.finishBlindSession(s, { correct: 5, total: 5 }, NOW);
  assert.equal(perfect.perfect, true);
  assert.equal(s.stats.perfectDrills, 1);
  assert.equal(perfect.xp, 5);
  assert.equal(E.finishBlindSession(s, { correct: 4, total: 5 }, NOW).perfect, false);
});

test('tasting notes validate, score and feed statistics', () => {
  const s = newState();
  assert.equal(E.saveTastingNote(s, { wine: '   ' }, NOW).reason, 'wine_required');
  const res = E.saveTastingNote(s, {
    wine: 'Barolo Riserva',
    producer: '测试酒庄',
    vintage: '2018',
    type: '红',
    region: '皮埃蒙特',
    grapes: '内比奥罗',
    rating: 4,
    aromas: ['玫瑰', '焦油', '酸樱桃', '不存在的香气'],
    structure: { sweetness: 1, acidity: 5, tannin: 4, body: 3, alcohol: 4, finish: 5 },
    pairing: '炖牛肉',
    notes: '玫瑰与焦油，酸度高，单宁细密，余味很长。'
  }, NOW);
  assert.equal(res.ok, true);
  assert.equal(s.notes.length, 1);
  assert.equal(s.stats.notes, 1);
  assert.equal(s.daily.counters.notes, 1);
  assert.deepEqual(s.notes[0].aromas, ['玫瑰', '焦油', '酸樱桃']);
  assert.equal(res.xp, 36); // 20 + 6 aroma + 4 notes + 2 pairing + 2 region + 2 grapes
  assert.ok(s.achievements['a-first-note']);
  assert.ok(res.achievements.some((a) => a.id === 'a-first-note'));
  assert.equal(E.deleteNote(s, s.notes[0].id).ok, true);
  assert.equal(s.notes.length, 0);
});

test('skill unlock enforces level, prerequisites and points, then applies effects', () => {
  const s = newState();
  const first = E.unlockSkill(s, 'tasting-1', NOW);
  assert.equal(first.ok, true);
  assert.equal(s.profile.skillPoints, 0);
  assert.equal(s.profile.xp, 30); // 20 start + 10 skill
  assert.ok(E.xpMultiplier(s, 'note') > 1.1);

  const tooEarly = E.unlockSkill(s, 'blind-2', NOW);
  assert.equal(tooEarly.ok, false);
  assert.equal(tooEarly.reason, 'level');
  assert.equal(tooEarly.required, 5);

  s.profile.xp = E.xpForLevel(5);
  s.profile.skillPoints = 5;
  assert.equal(E.unlockSkill(s, 'tasting-2', NOW).ok, true);
  assert.equal(E.unlockSkill(s, 'blind-1', NOW).ok, true);
  const tooEarlyBlind3 = E.unlockSkill(s, 'blind-3', NOW);
  assert.equal(tooEarlyBlind3.ok, false);
  assert.equal(tooEarlyBlind3.reason, 'level');

  assert.equal(E.unlockSkill(s, 'blind-2', NOW).ok, true);
  assert.equal(E.extraHints(s), 1);

  s.profile.xp = E.xpForLevel(10);
  s.profile.skillPoints = 0;
  const noPoints = E.unlockSkill(s, 'blind-3', NOW);
  assert.equal(noPoints.ok, false);
  assert.equal(noPoints.reason, 'points');
  assert.equal(noPoints.need, 3);

  const noteXp = E.addActivity(s, { kind: 'note', base: 100, attrs: {}, now: NOW }).xp;
  assert.equal(noteXp, 115); // tasting-1: note +15%
});

test('achievements unlock once and reward skill points', () => {
  const s = newState();
  const before = s.profile.skillPoints;
  s.profile.bestStreak = 7;
  const unlocked = E.checkAchievements(s, NOW);
  assert.ok(unlocked.some((a) => a.id === 'a-streak-7'));
  assert.equal(s.profile.skillPoints, before + 1);
  assert.ok(s.achievements['a-streak-7']);
  assert.equal(E.checkAchievements(s, NOW).length, 0);
});

test('daily rollover maintains streak, resets counters and regenerates quests', () => {
  const s = newState();
  s.profile.streak = 4;
  s.daily.counters.reviewed = 7;
  const tomorrow = NOW + DAY;
  const r = E.ensureDaily(s, tomorrow);
  assert.equal(r.newDay, true);
  assert.equal(s.profile.streak, 5);
  assert.equal(s.profile.bestStreak, 5);
  assert.equal(s.profile.lastActiveDay, '2026-12-03');
  assert.equal(s.daily.counters.reviewed, 0);
  assert.notEqual(s.daily.quests[0].id, '2026-12-02-review');

  const afterGap = E.ensureDaily(s, NOW + 5 * DAY);
  assert.equal(afterGap.newDay, true);
  assert.equal(s.profile.streak, 1);
  assert.equal(s.profile.bestStreak, 5);
});

test('state normalization repairs partial saves and import validation is strict', () => {
  const partial = E.normalizeState({ profile: { name: '旧档', onboarded: true, xp: 120 } }, NOW);
  assert.equal(partial.profile.name, '旧档');
  assert.equal(partial.profile.onboarded, true);
  assert.equal(partial.attrs.variety, 0);
  assert.deepEqual(partial.notes, []);
  assert.deepEqual(partial.skills, []);
  assert.ok(partial.daily.counters);

  const s = newState();
  E.saveTastingNote(s, { wine: 'Chablis', aromas: ['湿石'], notes: '很矿物。' }, NOW);
  const payload = E.exportPayload(s, NOW);
  assert.equal(payload.app, 'sommelier-path');
  const imported = E.validateImport(JSON.parse(JSON.stringify(payload)), NOW);
  assert.equal(imported.ok, true);
  assert.equal(imported.state.notes.length, 1);
  assert.equal(imported.state.profile.xp, s.profile.xp);

  assert.equal(E.validateImport({ app: 'other', state: {} }, NOW).reason, 'not_sommelier_path');
  assert.equal(E.validateImport({ app: 'sommelier-path', version: 99, state: {} }, NOW).reason, 'newer_version');
  assert.equal(E.validateImport(null, NOW).reason, 'invalid_state');
});

test('overview and tip of day are stable and complete', () => {
  const s = newState();
  const o = E.overview(s, NOW);
  assert.equal(o.level.level, 1);
  assert.equal(o.attrs.length, 6);
  assert.equal(o.totalCards, 65);
  assert.equal(o.series.length, 14);
  assert.equal(o.quests.length, 3);
  assert.equal(o.todayXp, 20);
  assert.equal(E.tipOfDay(NOW), E.tipOfDay(NOW));
  assert.ok(E.tipOfDay(NOW).length > 5);
});

test('extra quest slot from skill increases daily quests', () => {
  const s = newState();
  s.profile.xp = E.xpForLevel(9);
  s.profile.skillPoints = 10;
  s.skills = ['tasting-1', 'tasting-2'];
  assert.equal(E.unlockSkill(s, 'tasting-3', NOW).ok, true);
  assert.equal(E.extraQuestSlots(s), 1);
  s.daily.day = null;
  E.ensureDaily(s, NOW + DAY);
  assert.equal(s.daily.quests.length, 4);
});
