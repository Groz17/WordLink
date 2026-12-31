(function () {
  var startScreen = document.getElementById('ss');
  var menu = document.createElement('main');
  var box = document.createElement('div');
  var choices = document.createElement('div');
  var status = document.createElement('p');
  var style = document.createElement('style');

  style.textContent = [
    '#languageMenu .sbox{width:min(620px,calc(100% - 2rem));}',
    '.wl-options{position:relative;z-index:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.8rem;margin-top:1.5rem}',
    '.wl-choice{display:flex;min-height:142px;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;padding:1rem .7rem;border:1px solid var(--bd);border-radius:14px;background:rgba(255,255,255,.03);color:var(--tx);font:inherit;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}',
    '.wl-choice:hover,.wl-choice:focus-visible{background:rgba(232,184,75,.1);border-color:var(--acc);transform:translateY(-2px);outline:none}',
    '.wl-choice:disabled{cursor:wait;opacity:.65}',
    '.wl-native{font-size:1.4rem;font-weight:700;color:var(--acc)}',
    '.wl-name{font-size:.9rem;font-weight:600}',
    '.wl-progress{display:flex;width:100%;align-items:center;gap:.45rem;margin-top:.3rem}',
    '.wl-progress-track{height:5px;flex:1;overflow:hidden;border-radius:999px;background:var(--bd)}',
    '.wl-progress-fill{height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--ok),var(--acc));transition:width .25s ease}',
    '.wl-progress-label{min-width:2.5rem;color:var(--txm);font-size:.72rem;text-align:right}',
    '.wl-progress-empty{color:var(--txm);font-size:.72rem}',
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

  function addLanguageChoice(language) {
    var button = document.createElement('button');
    var nativeName = document.createElement('span');
    var name = document.createElement('span');
    var progress = document.createElement('span');
    var track = document.createElement('span');
    var fill = document.createElement('span');
    var label = document.createElement('span');
    button.className = 'wl-choice';
    button.type = 'button';
    button.dataset.language = language.code;
    nativeName.className = 'wl-native';
    nativeName.textContent = language.nativeName;
    name.className = 'wl-name';
    name.textContent = language.name;
    progress.className = 'wl-progress';
    progress.setAttribute('aria-label', language.name + ' learning progress');
    track.className = 'wl-progress-track';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(language.roundCount));
    fill.className = 'wl-progress-fill';
    label.className = 'wl-progress-label';
    var saved = window.WordLinkProgress.load(language.code, language.roundCount);
    if (!saved.ok) {
      label.classList.add('wl-progress-empty');
      label.textContent = 'Unavailable';
      track.setAttribute('aria-label', 'Progress unavailable');
      track.setAttribute('aria-valuenow', '0');
      fill.style.width = '0%';
    } else if (!saved.hasProgress) {
      label.classList.add('wl-progress-empty');
      label.textContent = 'Not started';
      track.setAttribute('aria-label', 'Not started');
      track.setAttribute('aria-valuenow', '0');
      fill.style.width = '0%';
    } else {
      var roundsReached = saved.round + 1;
      var percent = Math.round(roundsReached / language.roundCount * 100);
      label.textContent = percent + '%';
      track.setAttribute('aria-label', percent + '% complete');
      track.setAttribute('aria-valuenow', String(roundsReached));
      fill.style.width = percent + '%';
    }
    track.appendChild(fill);
    progress.append(track, label);
    button.append(nativeName, name, progress);
    button.addEventListener('click', function () {
      selectLanguage(language, button);
    });
    choices.appendChild(button);
  }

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
