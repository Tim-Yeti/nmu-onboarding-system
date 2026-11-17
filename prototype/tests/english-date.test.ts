import test from 'node:test';
import assert from 'node:assert/strict';
import {formatEnglishDate, parseEnglishDate} from '../lib/english-date.ts';
import {emptyFilters, filterTasks, taskEntries} from '../lib/task-filters.ts';
import type {Task} from '../lib/model.ts';

test('English date input round-trips ISO dates without timezone conversion', () => {
  for (const iso of ['2024-02-29', '2026-01-01', '2026-12-31']) {
    assert.equal(parseEnglishDate(formatEnglishDate(iso)), iso);
  }
  assert.equal(parseEnglishDate('2/9/2026'), '2026-02-09');
  assert.equal(formatEnglishDate('2026-11-18'), '11/18/2026');
  assert.equal(parseEnglishDate(''), '');
  assert.equal(parseEnglishDate('  '), '');
});

test('invalid or partial dates cannot become saved ISO dates', () => {
  for (const value of ['02/29/2025', '02/30/2026', '13/01/2026', '11/00/2026', '11/18/', '2026-11-18', '年/月/日']) {
    assert.equal(parseEnglishDate(value), null, value);
  }
});

test('English date boundaries preserve inclusive filtering and Calendar results', () => {
  const tasks = ['2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'].map((due, i) => ({id: String(i), programId: 'p', name: 'Task', role: '', due, owner: 'me', status: 'Not started'})) as Task[];
  const filters = {...emptyFilters, from: parseEnglishDate('11/18/2026')!, to: parseEnglishDate('11/19/2026')!};
  const result = filterTasks(tasks, [], filters);
  assert.deepEqual(result.map(t => t.due), ['2026-11-18', '2026-11-19']);
  assert.deepEqual(taskEntries(result, []).map(t => t.date), result.map(t => t.due));
  assert.equal(filterTasks(tasks, [], {...filters, from: '2026-11-20'}).length, 0);
  assert.equal(filterTasks(tasks, [], {...emptyFilters}).length, 4);
});
