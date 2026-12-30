import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  flattenScenario, gradeAnswer, parseQuestionId, parseSubjectId, pickQuestion, priorB, publicQuestion, subjectGroup, subjectId,
} from '../../server/contexts/learning/bank.js';
import { isValidVersion, parseAttempt } from '../../server/contexts/learning/attempt-input.js';

const SC = {
  id: 'L4.3-tdm-quiz', title: 'TDM', difficulty: 4,
  questions: [
    { stem: 'Câu 1?', choices: ['a', 'b', 'c'], answer: 1, explanation: 'vì b' },
    { stem: 'Hỏng', choices: ['a'], answer: 0 },
    { stem: 'Hỏng 2', choices: ['a', 'b'], answer: 5 },
    { stem: 'Câu 4?', choices: ['x', 'y'], answer: 0 },
  ],
};

test('bỏ câu hỏng, giữ đúng vị trí gốc của câu còn lại', () => {
  assert.deepEqual(flattenScenario(SC).map((q) => parseQuestionId(q.id).index), [0, 3]);
  assert.deepEqual(flattenScenario({ id: 'x' }), []);
});

test('bản gửi cho người học không lộ đáp án và lời giải', () => {
  const pub = publicQuestion(flattenScenario(SC)[0]);
  assert.deepEqual(Object.keys(pub).sort(), ['answers', 'id', 'lesson', 'question', 'question_type']);
  assert.ok(!JSON.stringify(pub).includes('vì b'));
});

test('chấm đúng/sai; đề đã đổi thì không chấm nhầm', () => {
  const p = parseQuestionId(flattenScenario(SC)[0].id);
  assert.equal(gradeAnswer(SC, p, '1').correct, true);
  const wrong = gradeAnswer(SC, p, '0');
  assert.equal(wrong.correct, false); assert.equal(wrong.correctText, 'b'); assert.equal(wrong.explanation, 'vì b');
  const edited = { ...SC, questions: [{ ...SC.questions[0], stem: 'Đề mới?' }] };
  assert.equal(gradeAnswer(edited, p, '1'), null);
  assert.equal(gradeAnswer({ ...SC, questions: [] }, p, '1'), null);
});

test('mã môn đi và về; từ chối mã lạ', () => {
  assert.deepEqual(parseSubjectId(subjectId('primary', 3, 'toan')), { domain: 'primary', grade: 3, group: 'toan' });
  assert.deepEqual(parseSubjectId(subjectId('pharmacy', null, 'duoc-ly')), { domain: 'pharmacy', grade: null, group: 'duoc-ly' });
  for (const bad of ['', 'tz:hacker:1:toan', "tz:primary:3:x' OR 1=1", null]) assert.equal(parseSubjectId(bad), null);
  assert.equal(subjectGroup('pharmacy', 'oncology')[0], 'duoc-lam-sang');
  assert.equal(subjectGroup('pharmacy', 'mã lạ')[0], 'khac');
  assert.deepEqual(subjectGroup('primary', 'htn'), subjectGroup('primary', 'hdtn'));
});

test('chọn câu: gần θ, bỏ câu vừa gặp và câu đã đúng, hết thì cho ôn lại', () => {
  const pool = [-1, 0, 1].map((b) => ({ id: `q${b}`, b0: b }));
  assert.equal(pickQuestion(pool, { theta: 1, near: 1 }).question.id, 'q1');
  assert.equal(pickQuestion(pool, { theta: 1, near: 1, exclude: new Set(['q1']) }).question.id, 'q0');
  assert.equal(pickQuestion(pool, { theta: 1, near: 1, mastered: new Set(['q1', 'q0']) }).question.id, 'q-1');
  assert.ok(pickQuestion(pool, { mastered: new Set(pool.map((q) => q.id)) }));
  assert.ok(pickQuestion(pool, { exclude: new Set(pool.map((q) => q.id)) }));
  assert.equal(pickQuestion([]), null);
  assert.equal(pickQuestion(pool, { theta: 0, near: 1, bOf: (id) => (id === 'q0' ? 3 : undefined) }).question.id === 'q0', false);
  assert.deepEqual([priorB(1), priorB(3), priorB(5), priorB(undefined)], [-1, 0, 1, 0]);
});

test('/api/attempts nhận mọi mã bài đang dùng thật', () => {
  for (const v of ['2d-arcade', 'L3.3-quiz-01', 'PS01-er-anaphylaxis', 'bp-measure', 'iv-infusion', 'lop2-ghep-van', 'PSN-quiz-1', 'it-ctf-web']) {
    assert.equal(isValidVersion(v), true, v);
  }
  for (const v of ['', ' ', '<script>', 'a/b', '../x', 'x'.repeat(81), null, 5]) assert.equal(isValidVersion(v), false, String(v));
});

test('/api/attempts nhận tên trường kiểu cũ, không mã hoá JSON hai lần', () => {
  const { value } = parseAttempt({ version: 'L1.1-a', score: 80.7, correct: 1, total: 2, duration_ms: 1200, level_n: 3, details: '{"stars":2}' });
  assert.deepEqual([value.score, value.durationMs, value.level], [80, 1200, 3]);
  assert.deepEqual(JSON.parse(value.details), { stars: 2 });
  assert.deepEqual(JSON.parse(parseAttempt({ version: 'a', score: 1, correct: 1, total: 1, details: { k: 1 } }).value.details), { k: 1 });
  assert.ok(parseAttempt({ version: 'quiz', score: '5' }).error);
  assert.ok(parseAttempt(undefined).error);
});
