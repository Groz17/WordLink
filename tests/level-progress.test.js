const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'level-progress.js'),
  'utf8'
);

function createProgress(storage) {
  const context = {
    window: {
      localStorage: storage
    }
  };
  vm.runInNewContext(source, context);
  return context.window.WordLinkProgress;
}

test('saves and loads a separate current round for each language', function () {
  const values = new Map();
  const progress = createProgress({
    getItem: function (key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem: function (key, value) {
      values.set(key, value);
    }
  });

  assert.equal(progress.save('bn', 12), true);
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('bn', 200))),
    { round: 12, ok: true }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('fr', 200))),
    { round: 0, ok: true }
  );
});

test('ignores saved rounds outside the current language data', function () {
  let saved = '200';
  const progress = createProgress({
    getItem: function () {
      return saved;
    },
    setItem: function () {}
  });

  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('bn', 200))),
    { round: 0, ok: true }
  );
  saved = '';
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('bn', 200))),
    { round: 0, ok: true }
  );
});

test('reports when browser storage is unavailable', function () {
  const progress = createProgress({
    getItem: function () {
      throw new Error('storage denied');
    },
    setItem: function () {
      throw new Error('storage denied');
    }
  });

  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('bn', 200))),
    { round: 0, ok: false }
  );
  assert.equal(progress.save('bn', 12), false);
});
