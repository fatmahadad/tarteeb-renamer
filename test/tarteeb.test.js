'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { planRename, cleanPrefix, normalise, extensionOf, summary } = require('../lib/tarteeb');

const files = [
  { name: 'IMG_2024.jpg', size: 300, modifiedAt: '2024-01-03T10:00:00Z' },
  { name: 'IMG_2023.jpg', size: 100, modifiedAt: '2024-01-01T10:00:00Z' },
  { name: 'IMG_2025.jpg', size: 200, modifiedAt: '2024-01-02T10:00:00Z' },
];

test('names are numbered with padding and keep the extension', () => {
  const plan = planRename(files, { prefix: 'رحلة', pad: 2 });
  assert.deepStrictEqual(plan.renames.map((row) => row.to), [
    'رحلة-01.jpg',
    'رحلة-02.jpg',
    'رحلة-03.jpg',
  ]);
});

test('the separator can be changed', () => {
  const plan = planRename([files[0]], { prefix: 'رحلة', separator: '_', pad: 3 });
  assert.strictEqual(plan.renames[0].to, 'رحلة_001.jpg');
});

test('sorting by date follows the timestamps', () => {
  const plan = planRename(files, { prefix: 'x', sortBy: 'date', pad: 1 });
  assert.deepStrictEqual(plan.renames.map((row) => row.from), [
    'IMG_2023.jpg',
    'IMG_2025.jpg',
    'IMG_2024.jpg',
  ]);
});

test('sorting by size puts the biggest first', () => {
  const plan = planRename(files, { prefix: 'x', sortBy: 'size', pad: 1 });
  assert.deepStrictEqual(plan.renames.map((row) => row.from), [
    'IMG_2024.jpg',
    'IMG_2025.jpg',
    'IMG_2023.jpg',
  ]);
});

test('the start number is honoured', () => {
  const plan = planRename([files[0]], { prefix: 'x', startNumber: 7, pad: 2 });
  assert.strictEqual(plan.renames[0].to, 'x-07.jpg');
});

test('characters that file names cannot hold are stripped from the prefix', () => {
  assert.strictEqual(cleanPrefix('a/b:c*?"<>|d'), 'abcd');
  const plan = planRename([files[0]], { prefix: 'a/b', pad: 1 });
  assert.strictEqual(plan.renames[0].to, 'ab-1.jpg');
});

test('a file without an extension just gets the number', () => {
  const plan = planRename([{ name: 'README' }], { prefix: 'doc', pad: 1 });
  assert.strictEqual(plan.renames[0].to, 'doc-1');
  assert.strictEqual(extensionOf('README'), '');
});

test('extensions can be dropped or lowered', () => {
  const dropped = planRename([{ name: 'a.JPG' }], { prefix: 'p', pad: 1, keepExtension: false });
  assert.strictEqual(dropped.renames[0].to, 'p-1');
  const lowered = planRename([{ name: 'a.JPG' }], { prefix: 'p', pad: 1, lowerCaseExtension: true });
  assert.strictEqual(lowered.renames[0].to, 'p-1.jpg');
});

test('a planned name that another file already holds is reported', () => {
  const plan = planRename(
    [{ name: 'a.txt' }, { name: 'p-1.txt' }],
    { prefix: 'p', pad: 1 },
  );
  assert.ok(plan.warnings.some((warning) => warning.includes('p-1.txt')));
});

test('every planned name is unique across a long list', () => {
  const many = Array.from({ length: 50 }, (unused, index) => ({ name: `f${index}.jpg` }));
  const plan = planRename(many, { prefix: 'p', pad: 2 });
  const names = new Set(plan.renames.map((row) => row.to));
  assert.strictEqual(names.size, 50);
  assert.strictEqual(plan.warnings.length, 0);
});

test('an empty prefix says so', () => {
  const plan = planRename([files[0]], { prefix: '   ', pad: 1 });
  assert.strictEqual(plan.renames[0].to, '1.jpg');
  assert.ok(plan.warnings.length > 0);
});

test('no files makes an empty plan', () => {
  assert.deepStrictEqual(planRename([], { prefix: 'x' }), { renames: [], warnings: [] });
  assert.deepStrictEqual(planRename(null, { prefix: 'x' }), { renames: [], warnings: [] });
});

test('options are normalised within sensible limits', () => {
  const settings = normalise({ pad: 99, startNumber: -5 });
  assert.strictEqual(settings.pad, 6);
  assert.strictEqual(settings.startNumber, 0);
  assert.strictEqual(settings.separator, '-');
  assert.strictEqual(settings.sortBy, 'name');
});

test('the summary counts what would change and what would not', () => {
  const plan = planRename([{ name: 'a.jpg' }, { name: 'x-2.jpg' }], { prefix: 'x', pad: 1 });
  const totals = summary(plan);
  assert.strictEqual(totals.total, 2);
  assert.strictEqual(totals.changed, 1);
});
