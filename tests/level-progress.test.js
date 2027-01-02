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

test('exposes the highest reached round accessibly without duplicating the visual fill', function () {
  const helper = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  ).match(/function updateLanguageProgress\(button, language\) \{[\s\S]*?\n  \}/)[0];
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
    helper + '\nupdateLanguageProgress(button, language);',
    Object.assign(context, {
      button: button,
      language: { code: 'fa', name: 'Persian', roundCount: 200 }
    })
  );

  assert.equal(
    button.attributes['aria-label'],
    'Persian, 131 of 200 rounds reached, 66 percent'
  );
});

test('refreshes the language card fill from reached rounds', function () {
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
    language: { code: 'bn', roundCount: 200 }
  };
  const context = {
    languageChoices: { bn: choice },
    updateLanguageProgress: function (button, language) {
      assert.equal(button, choice.button);
      assert.equal(language, choice.language);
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

test('returns to the language menu from the end-of-game Home button', function () {
  assert.match(gameHtml, /id="homeBtn"[\s\S]*?>[\s\S]*Home[\s\S]*?<\/button>/);
  assert.match(
    gameHtml,
    /<button class="hbrand" id="homeBrand"[^>]*aria-label="Go to language selection"/
  );
  assert.match(
    gameHtml,
    /\$\(\'homeBrand\'\)\.addEventListener\('click', goHome\)/
  );

  const goHomeSource = gameHtml.match(/function goHome\(\) \{[\s\S]*?\n\}/)[0];
  let timerStopped = false;
  let menuShown = false;
  const createScreen = function () {
    const classes = new Set();
    return {
      classList: {
        add: function (name) {
          classes.add(name);
        },
        remove: function (name) {
          classes.delete(name);
        },
        contains: function (name) {
          return classes.has(name);
        }
      }
    };
  };
  const goOv = createScreen();
  const gs = createScreen();
  const ss = createScreen();

  vm.runInNewContext(goHomeSource + '\ngoHome();', {
    eTi: function () {
      timerStopped = true;
    },
    goOv: goOv,
    gs: gs,
    ss: ss,
    $: function () {
      return null;
    },
    window: {
      showLanguageMenu: function () {
        menuShown = true;
      }
    }
  });

  assert.equal(timerStopped, true);
  assert.equal(goOv.classList.contains('hid'), true);
  assert.equal(gs.classList.contains('hid'), true);
  assert.equal(ss.classList.contains('hid'), true);
  assert.equal(menuShown, true);
});

test('showLanguageMenu restores interactive language cards and refreshes progress', function () {
  const languageMenu = fs.readFileSync(
    path.join(__dirname, '..', 'language-menu.js'),
    'utf8'
  );
  const showMenuSource = languageMenu.match(
    /function showLanguageMenu\(\) \{[\s\S]*?\n  \}/
  )[0];
  const makeClassList = function (initial) {
    const classes = new Set(initial || []);
    return {
      add: function (name) {
        classes.add(name);
      },
      remove: function (name) {
        classes.delete(name);
      },
      contains: function (name) {
        return classes.has(name);
      }
    };
  };
  let focused = null;
  let refreshed = false;
  const bnButton = {
    disabled: true,
    focus: function () {
      focused = 'bn';
    }
  };
  const frButton = {
    disabled: true,
    focus: function () {
      focused = 'fr';
    }
  };
  const menu = { classList: makeClassList(['hid']) };
  const startScreen = { classList: makeClassList([]) };
  const status = { textContent: 'Loading French…' };
  const document = {
    title: 'French Link',
    documentElement: { lang: 'fr' },
    body: { classList: makeClassList(['rtl-language']) }
  };

  vm.runInNewContext(showMenuSource + '\nshowLanguageMenu();', {
    choices: {
      querySelectorAll: function () {
        return [bnButton, frButton];
      }
    },
    status: status,
    document: document,
    startScreen: startScreen,
    menu: menu,
    languageChoices: {
      bn: { button: bnButton },
      fr: { button: frButton }
    },
    window: { languageCode: 'fr' },
    refreshAllLanguageProgress: function () {
      refreshed = true;
    }
  });

  assert.equal(bnButton.disabled, false);
  assert.equal(frButton.disabled, false);
  assert.equal(status.textContent, '');
  assert.equal(document.title, 'WordLink');
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(document.body.classList.contains('rtl-language'), false);
  assert.equal(startScreen.classList.contains('hid'), true);
  assert.equal(menu.classList.contains('hid'), false);
  assert.equal(refreshed, true);
  assert.equal(focused, 'fr');
});
