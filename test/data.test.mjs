import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('../js/data.js');

const CARD_CATS = DATA.CARD_CATEGORIES.map((c) => c.id);
const EFFECT_TYPES = new Set([
  'xp_kind', 'xp_attr', 'xp_card_cat', 'xp_blind_cat', 'extra_quest',
  'extra_hint', 'srs_ease', 'unlock', 'title', 'note_flat', 'blind_wrong_flat'
]);
const COND_TYPES = new Set(['stat', 'level', 'bestStreak', 'distinctAromas', 'skills', 'allAttrs']);
const QUEST_COUNTERS = new Set(['reviewed', 'newCards', 'blindAnswered', 'blindCorrect', 'notes', 'skills']);

test('content: 65 cards, unique ids, valid categories and fields', () => {
  assert.equal(DATA.CARDS.length, 65);
  const ids = new Set();
  for (const card of DATA.CARDS) {
    assert.ok(card.id && !ids.has(card.id), `duplicate card id: ${card.id}`);
    ids.add(card.id);
    assert.ok(CARD_CATS.includes(card.cat), `bad category: ${card.id}`);
    assert.ok(card.front && card.back && card.tip, `missing text: ${card.id}`);
    assert.ok(card.front.length <= 40, `front too long: ${card.id}`);
  }
});

test('content: blind questions are answerable and complete', () => {
  assert.equal(DATA.WINES.length, 16);
  const ids = new Set();
  for (const w of DATA.WINES) {
    assert.ok(w.id && !ids.has(w.id), `duplicate wine id: ${w.id}`);
    ids.add(w.id);
    assert.ok(['variety', 'region', 'tasting'].includes(w.cat), `bad wine cat: ${w.id}`);
    assert.equal(w.options.length, 4, `options: ${w.id}`);
    assert.ok(w.options.includes(w.answer), `answer not in options: ${w.id}`);
    assert.equal(new Set(w.options).size, 4, `duplicate options: ${w.id}`);
    assert.equal(w.clues.length, 3, `clues: ${w.id}`);
    assert.ok(w.prompt && w.explanation && w.wine, `missing copy: ${w.id}`);
    assert.ok([1, 2, 3].includes(w.difficulty), `difficulty: ${w.id}`);
  }
});

test('content: skill tree has valid prerequisites and no cycles', () => {
  assert.equal(DATA.SKILL_NODES.length, 18);
  const ids = new Set(DATA.SKILL_NODES.map((n) => n.id));
  assert.equal(ids.size, DATA.SKILL_NODES.length);
  for (const node of DATA.SKILL_NODES) {
    assert.ok(node.name && node.desc, `copy: ${node.id}`);
    assert.ok(node.cost >= 1 && node.levelReq >= 1);
    for (const req of node.requires) {
      assert.ok(ids.has(req), `missing prerequisite ${req} for ${node.id}`);
      assert.notEqual(req, node.id);
    }
    for (const e of node.effects) {
      assert.ok(EFFECT_TYPES.has(e.type), `unknown effect ${e.type} in ${node.id}`);
    }
  }
  const state = new Map();
  function visit(id) {
    if (state.get(id) === 1) throw new Error(`cycle at ${id}`);
    if (state.get(id) === 2) return;
    state.set(id, 1);
    DATA.SKILL_BY_ID[id].requires.forEach(visit);
    state.set(id, 2);
  }
  DATA.SKILL_NODES.forEach((n) => visit(n.id));
});

test('content: achievements use supported conditions and unique ids', () => {
  assert.equal(DATA.ACHIEVEMENTS.length, 14);
  const ids = new Set();
  for (const a of DATA.ACHIEVEMENTS) {
    assert.ok(!ids.has(a.id), `duplicate achievement: ${a.id}`);
    ids.add(a.id);
    assert.ok(a.name && a.desc && a.glyph);
    assert.ok(COND_TYPES.has(a.cond.type), `bad condition: ${a.id}`);
    assert.ok(a.cond.gte >= 1);
    assert.ok(a.rewardXp >= 0 && a.rewardSp >= 0);
  }
});

test('content: quest templates and aroma vocabulary are consistent', () => {
  assert.ok(DATA.QUEST_TEMPLATES.length >= 5);
  for (const q of DATA.QUEST_TEMPLATES) {
    assert.ok(QUEST_COUNTERS.has(q.counter), `quest counter: ${q.id}`);
    assert.ok(q.title.includes('{n}'));
    assert.ok(Number.isInteger(q.base) && q.base >= 1);
    assert.ok(Number.isInteger(q.xp) && q.xp > 0);
  }
  const tags = [];
  DATA.AROMA_GROUPS.forEach((g) => tags.push(...g.tags));
  assert.equal(tags.length, new Set(tags).size);
  assert.ok(tags.length >= 40);
  for (const tag of tags) assert.equal(DATA.AROMA_SET[tag], true);
  assert.equal(DATA.TIPS.length, 12);
  assert.equal(DATA.CONFIG.ranks.length, 6);
});
