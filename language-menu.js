(function () {
  var startScreen = document.getElementById('ss');
  var menu = document.createElement('main');
  var box = document.createElement('div');
  var choices = document.createElement('div');
  var status = document.createElement('p');
  var style = document.createElement('style');
  var languageChoices = Object.create(null);

  style.textContent = [
    '#languageMenu .sbox{width:min(620px,calc(100% - 2rem));}',
    '.wl-options{position:relative;z-index:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.8rem;margin-top:1.5rem}',
    '.wl-choice{position:relative;isolation:isolate;display:flex;min-height:188px;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;overflow:hidden;padding:1rem .7rem;border:1px solid var(--bd);border-radius:14px;background:rgba(255,255,255,.03);color:var(--tx);font:inherit;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}',
    '.wl-choice:hover,.wl-choice:focus-visible{border-color:var(--acc);transform:translateY(-2px);outline:none}',
    '.wl-choice:disabled{cursor:wait;opacity:.65}',
    '.wl-choice-content{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:.35rem}',
    '.wl-liquid-fill{position:absolute;z-index:0;right:0;bottom:0;left:0;height:var(--progress);background:rgba(45,212,191,.16);transition:height .8s cubic-bezier(.2,.8,.2,1)}',
    '.wl-liquid-fill::before,.wl-liquid-fill::after{position:absolute;right:-50%;left:-50%;height:20px;border-radius:45%;content:""}',
    '.wl-liquid-fill::before{top:-10px;background:rgba(45,212,191,.28);animation:wl-liquid-wave 6s linear infinite}',
    '.wl-liquid-fill::after{top:-7px;background:rgba(45,212,191,.16);animation:wl-liquid-wave 9s linear infinite reverse}',
    '.wl-choice-empty .wl-liquid-fill{display:none}',
    '.wl-choice-empty .wl-liquid-fill{display:none}',
    '@keyframes wl-liquid-wave{to{transform:translateX(50%)}}',
    '@media(prefers-reduced-motion:reduce){.wl-liquid-fill,.wl-liquid-fill::before,.wl-liquid-fill::after{animation:none;transition:none}}',
    '.wl-native{font-size:1.4rem;font-weight:700;color:var(--acc)}',
    '.wl-name{font-size:.9rem;font-weight:600}',
    '.wl-status{min-height:1.4em;margin:.8rem 0 0;color:var(--txm);font-size:.85rem}'
  ].join('');
  document.head.appendChild(style);
  document.title = 'WordLink';

  menu.id = 'languageMenu';
  menu.className = 'screen';
  menu.setAttribute('aria-labelledby', 'languageHeading');
  box.className = 'sbox';

  var logo = document.createElement('div');
  logo.className = 'logo';
  logo.textContent = 'WordLink';
  logo.style.fontFamily = "'Outfit',sans-serif";

  var heading = document.createElement('h1');
  heading.id = 'languageHeading';
  heading.className = 'stit';
  heading.textContent = 'Choose a language';

  var subtitle = document.createElement('p');
  subtitle.className = 'ssub';
  subtitle.textContent = 'Select a vocabulary to start learning';

  choices.className = 'wl-options';
  status.className = 'wl-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Loading languages…';

  function updateLanguageProgress(button, language) {
    var current = window.WordLinkProgress.load(
      language.code,
      language.roundCount
    );
    var completed = window.WordLinkProgress.loadCompleted(
      language.code,
      language.roundCount
    );
    if (!current.ok || !completed.ok) {
      button.setAttribute('aria-label', language.name + ', progress unavailable');
      return { rounds: [], reachedCount: 0, ok: false }
    }

    var reachedCount = current.hasProgress ? current.round + 1 : 0;
    completed.rounds.forEach(function (round) {
      reachedCount = Math.max(reachedCount, round + 1);
    });
    var percent = Math.round(reachedCount / language.roundCount * 100);
    button.setAttribute(
      'aria-label',
      language.name + ', ' + reachedCount + ' of ' + language.roundCount +
        ' rounds reached, ' + percent + ' percent'
    );
    return { rounds: completed.rounds, reachedCount: reachedCount, ok: true }
  }

  function createLiquidFill(language, reachedRounds) {
    var fill = document.createElement('span');
    var ratio = reachedRounds / language.roundCount;
    var percent = Math.round(ratio * 100);
    fill.className = 'wl-liquid-fill';
    fill.setAttribute('aria-hidden', 'true');
    fill.style.height = percent + '%';
    return fill
  }

  function addLanguageChoice(language) {
    var button = document.createElement('button');
    var nativeName = document.createElement('span');
    var name = document.createElement('span');
    var content = document.createElement('span');
    button.className = 'wl-choice';
    button.type = 'button';
    button.dataset.language = language.code;
    nativeName.className = 'wl-native';
    nativeName.textContent = language.nativeName;
    name.className = 'wl-name';
    name.textContent = language.name;
    content.className = 'wl-choice-content';
    content.append(nativeName, name);
    var fill = createLiquidFill(language, 0);
    button.append(fill, content);
    languageChoices[language.code] = {
      button: button,
      fill: fill,
      language: language
    };
    refreshLanguageProgress(language.code);
    button.addEventListener('click', function () {
      selectLanguage(language, button);
    });
    choices.appendChild(button);
  }

  function refreshLanguageProgress(languageCode) {
    var choice = languageChoices[languageCode];
    if (!choice) return false;

    var completed = updateLanguageProgress(
      choice.button,
      choice.language
    );
    choice.button.classList.toggle(
      'wl-choice-empty',
      !completed.ok || completed.reachedCount === 0
    );
    choice.fill.style.height = Math.round(
      completed.reachedCount / choice.language.roundCount * 100
    ) + '%';
    return completed.ok;
  }

  function refreshAllLanguageProgress() {
    Object.keys(languageChoices).forEach(refreshLanguageProgress);
  }

  function refreshVisibleLanguageProgress() {
    if (!menu.classList.contains('hid')) refreshAllLanguageProgress();
  }

  function refreshLanguageProgressForStorageKey(key) {
    if (key === null) {
      refreshAllLanguageProgress();
      return;
    }

    var prefixes = ['wordlink.currentRound.', 'wordlink.completedRounds.'];
    prefixes.forEach(function (prefix) {
      if (key.indexOf(prefix) === 0) {
        refreshLanguageProgress(key.slice(prefix.length));
      }
    });
  }

  function showLanguageMenu() {
    var buttons = choices.querySelectorAll('button');
    buttons.forEach(function (button) {
      button.disabled = false;
    });
    status.textContent = '';
    document.body.classList.remove('rtl-language');
    document.title = 'WordLink';
    document.documentElement.lang = 'en';
    startScreen.classList.add('hid');
    menu.classList.remove('hid');
    refreshAllLanguageProgress();
    var activeButton = window.languageCode &&
      languageChoices[window.languageCode] &&
      languageChoices[window.languageCode].button;
    var targetButton = activeButton || buttons[0];
    if (targetButton) targetButton.focus();
  }

  window.refreshLanguageProgress = refreshLanguageProgress;
  window.showLanguageMenu = showLanguageMenu;
  window.addEventListener('storage', function (event) {
    refreshLanguageProgressForStorageKey(event.key);
  });
  window.addEventListener('focus', refreshAllLanguageProgress);
  window.setInterval(refreshVisibleLanguageProgress, 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refreshAllLanguageProgress();
  });

  box.append(logo, heading, subtitle, choices, status);
  menu.appendChild(box);
  document.body.insertBefore(menu, startScreen);
  startScreen.classList.add('hid');

  menu.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') event.stopPropagation();
  });

  fetch('language-index.json')
    .then(function (response) {
      if (!response.ok) throw new Error('Could not load the language list.');
      return response.json();
    })
    .then(function (languages) {
      var codes = new Set();
      var valid = Array.isArray(languages) && languages.length > 0 &&
        languages.every(function (language) {
          var isValid = language && typeof language.code === 'string' &&
            /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(language.code) &&
            typeof language.name === 'string' &&
            typeof language.nativeName === 'string' &&
            typeof language.title === 'string' &&
            typeof language.fontFamily === 'string' &&
            typeof language.description === 'string' &&
            Number.isSafeInteger(language.roundCount) &&
            language.roundCount > 0 &&
            !codes.has(language.code);
          if (isValid) codes.add(language.code);
          return isValid;
        });
      if (!valid) throw new Error('The language list is invalid.');

      languages.forEach(addLanguageChoice);
      status.textContent = '';
    })
    .catch(function (error) {
      status.textContent = error.message || 'Could not load the language list.';
    });

  function selectLanguage(language, selectedButton) {
    var buttons = choices.querySelectorAll('button');
    buttons.forEach(function (button) {
      button.disabled = true;
    });
    status.textContent = 'Loading ' + language.name + '…';

    fetch('Data/' + language.code + '.json')
      .then(function (response) {
        if (!response.ok) throw new Error('Could not load this language.');
        return response.json();
      })
      .then(function (data) {
        if (!data.language || data.language.code !== language.code ||
            !Array.isArray(data.rounds) || data.rounds.length === 0 ||
            !data.rounds.every(function (round) {
              return round && typeof round.n === 'string' &&
                Array.isArray(round.p) && round.p.length > 0 &&
                round.p.every(function (pair) {
                  return Array.isArray(pair) && pair.length === 3;
                });
            })) {
          throw new Error('The language data is invalid.');
        }

        window.R = data.rounds;
        window.gameTitle = data.language.title;
        window.languageCode = language.code;
        window.updateProgressUI();
        document.body.classList.toggle(
          'rtl-language',
          language.code === 'ar' || language.code === 'fa'
        );
        document.title = data.language.title;
        document.documentElement.lang = language.code;

        startScreen.querySelector('.logo').textContent = data.language.nativeName;
        startScreen.querySelector('.logo').style.fontFamily =
          "'" + data.language.fontFamily + "',sans-serif";
        startScreen.querySelector('.stit').textContent = data.language.title;
        startScreen.querySelector('.ssub').textContent = data.language.description;
        startScreen.querySelector('.how li').textContent =
          'The highlighted ' + data.language.name + ' word is your current pick';

        var stats = startScreen.querySelectorAll('.sst-v');
        stats[0].textContent = data.rounds.length;
        stats[1].textContent = data.rounds.reduce(function (total, round) {
          return total + round.p.length;
        }, 0);

        var gameBrand = document.querySelector('.hbrand .hb-bn');
        gameBrand.textContent = data.language.nativeName;
        gameBrand.style.fontFamily = "'" + data.language.fontFamily + "',sans-serif";
        document.getElementById('lLbl').textContent = data.language.name;
        document.querySelectorAll('.cb,.wi-bn').forEach(function (element) {
          element.style.fontFamily = "'" + data.language.fontFamily + "',sans-serif";
        });

        menu.classList.add('hid');
        startScreen.classList.remove('hid');
      })
      .catch(function (error) {
        status.textContent = error.message || 'Could not load this language.';
        buttons.forEach(function (button) {
          button.disabled = false;
        });
        selectedButton.focus();
      });
  }
})();
