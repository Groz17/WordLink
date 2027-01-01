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
const saveRoundSource = gameHtml.match(
  /function saveRS\(\) \{[\s\S]*?\n\}/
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

test('refreshes the landing-page progress when a round is completed', function () {
  let refreshedLanguage;
  const context = {
    S: {
      round: 4,
      rStates: [],
      matched: new Set([0]),
      rAtt: 6,
      rCor: 6,
      done: new Set()
    },
    R: [{ p: [] }, { p: [] }, { p: [] }, { p: [] }, { p: [{}] }],
    window: {
      languageCode: 'bn',
      WordLinkProgress: {
        markCompleted: function (languageCode, round, roundCount) {
          assert.equal(languageCode, 'bn');
          assert.equal(round, 4);
          assert.equal(roundCount, 5);
          return true;
        }
      },
      refreshLanguageProgress: function (languageCode) {
        refreshedLanguage = languageCode;
      }
    }
  };

  vm.runInNewContext(saveRoundSource + '\nsaveRS();', context);
  assert.equal(refreshedLanguage, 'bn');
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

test('shows the highest reached round in the language card label', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function updateLanguageProgress\(button, progress, language\) \{[\s\S]*?\n  \}/)[0];
  const values = new Map([
    ['wordlink.currentRound.fa', '130'],
    ['wordlink.completedRounds.fa', '[]']
  ]);
  const button = {
    attributes: {},
    setAttribute: function (name, value) {
      this.attributes[name] = value;
    }
  };
  const progress = {};
  const context = {
    window: {
      WordLinkProgress: createProgress({
        getItem: function (key) {
          return values.has(key) ? values.get(key) : null;
        },
        setItem: function (key, value) {
          values.set(key, value);
        }
      })
    }
  };

  vm.runInNewContext(
    helper + '\nupdateLanguageProgress(button, progress, language);',
    Object.assign(context, {
      button: button,
      progress: progress,
      language: { code: 'fa', name: 'Persian', roundCount: 200 }
    })
  );

  assert.equal(progress.textContent, '66% · 131 / 200 rounds reached');
  assert.equal(
    button.attributes['aria-label'],
    'Persian, 131 of 200 rounds reached, 66 percent'
  );
});

test('refreshes the language card count and fill from reached rounds', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function refreshLanguageProgress\(languageCode\) \{[\s\S]*?\n  \}/)[0];
  const choice = {
    button: {
      classList: {
        toggle: function (name, enabled) {
          this[name] = enabled;
        }
      }
    },
    fill: { style: {} },
    language: { code: 'bn', roundCount: 200 },
    progress: {}
  };
  const context = {
    languageChoices: { bn: choice },
    updateLanguageProgress: function (button, progress, language) {
      assert.equal(button, choice.button);
      assert.equal(progress, choice.progress);
      assert.equal(language, choice.language);
      progress.textContent = '10% · 20 / 200 rounds reached';
      return { rounds: [19], reachedCount: 20, ok: true };
    }
  };

  assert.equal(
    vm.runInNewContext(
      helper + '\nrefreshLanguageProgress("bn");',
      context
    ),
    true
  );
  assert.equal(choice.progress.textContent, '10% · 20 / 200 rounds reached');
  assert.equal(choice.fill.style.height, '10%');
  assert.equal(choice.button.classList['wl-choice-empty'], false);
});

test('refreshes the language card when the current-round storage key changes', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function refreshLanguageProgressForStorageKey\(key\) \{[\s\S]*?\n  \}/)[0];
  const refreshed = [];
  const context = {
    refreshAllLanguageProgress: function () {
      refreshed.push('all');
    },
    refreshLanguageProgress: function (languageCode) {
      refreshed.push(languageCode);
    }
  };

  vm.runInNewContext(
    helper + '\nrefreshLanguageProgressForStorageKey("wordlink.currentRound.fa");',
    context
  );
  vm.runInNewContext(
    helper + '\nrefreshLanguageProgressForStorageKey(null);',
    context
  );

  assert.deepEqual(refreshed, ['fa', 'all']);
});

test('refreshes language cards from localStorage while the landing menu is visible', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function refreshVisibleLanguageProgress\(\) \{[\s\S]*?\n  \}/)[0];
  let refreshCount = 0;
  let menuHidden = false;
  const context = {
    menu: {
      classList: {
        contains: function (name) {
          assert.equal(name, 'hid');
          return menuHidden;
        }
      }
    },
    refreshAllLanguageProgress: function () {
      refreshCount++;
    }
  };
  const refreshVisible = vm.runInNewContext(
    helper + '\nrefreshVisibleLanguageProgress;',
    context
  );

  refreshVisible();
  menuHidden = true;
  refreshVisible();
  assert.equal(refreshCount, 1);
});

test('fills the rectangular language card to the reached-round level', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function createLiquidFill\(language, reachedRounds\) \{[\s\S]*?\n  \}/)[0];
  const fill = vm.runInNewContext(
    helper + '\ncreateLiquidFill(language, reachedRounds);',
    {
      document: {
        createElement: function (name) {
          return {
            name: name,
            attributes: {},
            style: {},
            setAttribute: function (key, value) {
              this.attributes[key] = value;
            }
          };
        }
      },
      language: { code: 'bn', roundCount: 200 },
      reachedRounds: 50
    }
  );

  assert.equal(fill.name, 'span');
  assert.equal(fill.className, 'wl-liquid-fill');
  assert.equal(fill.attributes['aria-hidden'], 'true');
  assert.equal(fill.style.height, '25%');
});

test('uses a rectangular card container with a wavy liquid surface', function () {
  const languageMenu = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  );
  const cardStyles = languageMenu.match(/'\.wl-choice\{[^']+'/)[0];
  const waveStyles = languageMenu.match(/'\.wl-liquid-fill::before,[^']+'/)[0];

  assert.match(cardStyles, /overflow:hidden/);
  assert.match(cardStyles, /border-radius:14px/);
  assert.match(waveStyles, /border-radius:45%/);
  assert.doesNotMatch(languageMenu, /wl-liquid-badge|createLiquidBadge/);
});

test('language content stays above the liquid fill', function () {
  const languageMenu = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  );
  const contentStyles = languageMenu.match(/'\.wl-choice-content\{[^']+'/)[0];
  const liquidStyles = languageMenu.match(/'\.wl-liquid-fill\{[^']+'/)[0];

  assert.match(contentStyles, /z-index:1/);
  assert.match(liquidStyles, /z-index:0/);
});

test('respects reduced motion for the rectangular liquid wave', function () {
  const languageMenu = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  );
  const reducedMotionStyles = languageMenu.match(
    /'@media\(prefers-reduced-motion:reduce\)\{[^']+'/
  )[0];

  assert.match(reducedMotionStyles, /wl-liquid-fill/);
  assert.match(reducedMotionStyles, /animation:none/);
});

/* Old circular badge tests are intentionally replaced by rectangle-fill checks. */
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
