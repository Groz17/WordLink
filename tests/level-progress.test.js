const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'level-progress.js'),
  'utf8'
);
const gameHtml = fs.readFileSync(
  path.join(__dirname, '..', 'index.html'),
  'utf8'
);
const progressUiSource = gameHtml.match(
  /function updateProgressUI\(\) \{[\s\S]*?\n\}/
)[0];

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
    { round: 12, ok: true, hasProgress: true }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('fr', 200))),
    { round: 0, ok: true, hasProgress: false }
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
    { round: 0, ok: true, hasProgress: false }
  );
  saved = '';
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.load('bn', 200))),
    { round: 0, ok: true, hasProgress: false }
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
    { round: 0, ok: false, hasProgress: false }
  );
  assert.equal(progress.save('bn', 12), false);
});

test('shows the saved round and a continue action on the start screen', function () {
  const elements = {
    progressNote: {
      classList: {
        toggle: function (name, enabled) {
          this[name] = enabled;
        }
      }
    },
    startBtn: {}
  };
  const context = {
    window: {
      languageCode: 'bn',
      WordLinkProgress: {
        load: function () {
          return { round: 12, ok: true };
        }
      }
    },
    R: Array(200),
    $: function (id) {
      return elements[id];
    }
  };
  vm.runInNewContext(progressUiSource + '\nupdateProgressUI();', context);

  assert.equal(elements.progressNote.textContent, 'Saved in this browser · Round 13 of 200');
  assert.equal(elements.startBtn.textContent, 'Continue Round 13');
  assert.equal(elements.progressNote.classList.error, false);
});

test('explains when browser storage is unavailable', function () {
  const elements = {
    progressNote: {
      classList: {
        toggle: function (name, enabled) {
          this[name] = enabled;
        }
      }
    },
    startBtn: {}
  };
  const context = {
    window: {
      languageCode: 'bn',
      WordLinkProgress: {
        load: function () {
          return { round: 0, ok: false };
        }
      }
    },
    R: Array(200),
    $: function (id) {
      return elements[id];
    }
  };
  vm.runInNewContext(progressUiSource + '\nupdateProgressUI();', context);

  assert.equal(
    elements.progressNote.textContent,
    'Browser storage is unavailable; progress cannot be saved.'
  );
  assert.equal(elements.startBtn.textContent, 'Start Learning');
  assert.equal(elements.progressNote.classList.error, true);
});
