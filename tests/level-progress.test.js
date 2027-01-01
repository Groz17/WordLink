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

test('tracks completed rounds once per language', function () {
  const values = new Map();
  const progress = createProgress({
    getItem: function (key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem: function (key, value) {
      values.set(key, value);
    }
  });

  assert.equal(progress.markCompleted('bn', 1, 200), true);
  assert.equal(progress.markCompleted('bn', 1, 200), true);
  assert.equal(progress.markCompleted('bn', 7, 200), true);
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.loadCompleted('bn', 200))),
    { rounds: [1, 7], ok: true }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(progress.loadCompleted('fr', 200))),
    { rounds: [], ok: true }
  );
  assert.equal(progress.markCompleted('bn', 200, 200), false);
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

test('fills the language card by completed rounds, not current round', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function updateLanguageProgress\(button, progress, language\) \{[\s\S]*?\n  \}/)[0];
  const button = {
    style: {
      setProperty: function (name, value) {
        this[name] = value;
      }
    },
    attributes: {},
    classes: new Set(),
    classList: {
      add: function (name) {
        button.classes.add(name);
      },
      toggle: function (name, enabled) {
        if (enabled) button.classes.add(name);
        else button.classes.delete(name);
      }
    },
    setAttribute: function (name, value) {
      this.attributes[name] = value;
    }
  };
  const progress = {};
  const context = {
    window: {
      WordLinkProgress: {
        loadCompleted: function (languageCode, roundCount) {
          assert.equal(languageCode, 'bn');
          assert.equal(roundCount, 200);
          return { rounds: [1, 7], ok: true };
        }
      }
    }
  };

  vm.runInNewContext(
    helper + '\nupdateLanguageProgress(button, progress, language);',
    Object.assign(context, {
      button: button,
      progress: progress,
      language: { code: 'bn', name: 'Bengali', roundCount: 200 }
    })
  );

  assert.equal(button.style['--progress'], '1%');
  assert.equal(progress.textContent, '2 / 200 rounds');
  assert.equal(
    button.attributes['aria-label'],
    'Bengali, 2 of 200 rounds completed, 1 percent'
  );
  assert.equal(button.classes.has('wl-choice-empty'), false);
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
