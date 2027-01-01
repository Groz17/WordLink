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

test('shows the completed-round percentage in the language card label', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function updateLanguageProgress\(button, progress, language\) \{[\s\S]*?\n  \}/)[0];
  const button = {
    attributes: {},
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

  assert.equal(progress.textContent, '1% · 2 / 200 rounds');
  assert.equal(
    button.attributes['aria-label'],
    'Bengali, 2 of 200 rounds completed, 1 percent'
  );
});

test('builds a clipped circular liquid fill at the completed-round level', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function createLiquidBadge\(language, completedRounds\) \{[\s\S]*?\n  \}/)[0];
  const context = {
    document: {
      createElementNS: function (namespace, name) {
        return {
          namespace: namespace,
          name: name,
          attributes: {},
          children: [],
          setAttribute: function (key, value) {
            this.attributes[key] = value;
          },
          appendChild: function (child) {
            this.children.push(child);
          },
          append: function () {
            this.children.push.apply(this.children, arguments);
          }
        };
      }
    }
  };
  const badge = vm.runInNewContext(
    helper + '\ncreateLiquidBadge(language, completedRounds);',
    Object.assign(context, {
      language: { code: 'bn', roundCount: 200 },
      completedRounds: 50
    })
  );

  assert.equal(badge.name, 'svg');
  assert.equal(badge.attributes.viewBox, '0 0 100 100');
  const clip = badge.children[0];
  const liquid = badge.children[1];
  const outline = badge.children[2];
  const water = liquid.children[1];
  assert.equal(clip.attributes.clipPathUnits, 'userSpaceOnUse');
  assert.match(water.attributes.d, /Q -50 70 0 75/);
  assert.equal(outline.attributes.r, '47');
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
