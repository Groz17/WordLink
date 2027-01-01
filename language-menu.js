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
    '.wl-choice{display:flex;min-height:188px;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;padding:1rem .7rem;border:1px solid var(--bd);border-radius:14px;background:rgba(255,255,255,.03);color:var(--tx);font:inherit;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}',
    '.wl-choice:hover,.wl-choice:focus-visible{background:rgba(232,184,75,.06);border-color:var(--acc);transform:translateY(-2px);outline:none}',
    '.wl-choice:disabled{cursor:wait;opacity:.65}',
    '.wl-liquid-badge{display:block;width:76px;height:76px;overflow:visible}',
    '.wl-liquid-base{fill:rgba(255,255,255,.035)}',
    '.wl-liquid-water{fill:rgba(45,212,191,.42)}',
    '.wl-liquid-wave{fill:rgba(45,212,191,.5);animation:wl-liquid-wave 5s linear infinite}',
    '.wl-liquid-outline{fill:none;stroke:var(--tx);stroke-opacity:.8;stroke-width:2}',
    '@keyframes wl-liquid-wave{to{transform:translateX(-100px)}}',
    '@media(prefers-reduced-motion:reduce){.wl-liquid-wave{animation:none}}',
    '.wl-choice-content{display:flex;flex-direction:column;align-items:center;gap:.2rem}',
    '.wl-native{font-size:1.4rem;font-weight:700;color:var(--acc)}',
    '.wl-name{font-size:.9rem;font-weight:600}',
    '.wl-progress{color:var(--txm);font-size:.72rem}',
    '.wl-progress-empty{color:var(--txm)}',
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

  function updateLanguageProgress(button, progress, language) {
    var completed = window.WordLinkProgress.loadCompleted(
      language.code,
      language.roundCount
    );
    if (!completed.ok) {
      progress.textContent = 'Progress unavailable';
      button.setAttribute('aria-label', language.name + ', progress unavailable');
      return completed
    }

    var completedCount = completed.rounds.length;
    var percent = Math.round(completedCount / language.roundCount * 100);
    progress.textContent = percent + '% · ' + completedCount + ' / ' +
      language.roundCount + ' rounds';
    button.setAttribute(
      'aria-label',
      language.name + ', ' + completedCount + ' of ' + language.roundCount +
        ' rounds completed, ' + percent + ' percent'
    );
    return completed
  }

  function createLiquidBadge(language, completedRounds) {
    var svgNamespace = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNamespace, 'svg');
    var clip = document.createElementNS(svgNamespace, 'clipPath');
    var clipCircle = document.createElementNS(svgNamespace, 'circle');
    var liquid = document.createElementNS(svgNamespace, 'g');
    var background = document.createElementNS(svgNamespace, 'circle');
    var water = document.createElementNS(svgNamespace, 'path');
    var wave = document.createElementNS(svgNamespace, 'path');
    var outline = document.createElementNS(svgNamespace, 'circle');
    var clipId = 'wl-liquid-' + language.code;
    var ratio = completedRounds / language.roundCount;
    var level = 100 - ratio * 100;

    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'wl-liquid-badge');
    svg.setAttribute('aria-hidden', 'true');
    clip.setAttribute('id', clipId);
    clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
    clipCircle.setAttribute('cx', '50');
    clipCircle.setAttribute('cy', '50');
    clipCircle.setAttribute('r', '47');
    clip.appendChild(clipCircle);
    liquid.setAttribute('clip-path', 'url(#' + clipId + ')');

    background.setAttribute('cx', '50');
    background.setAttribute('cy', '50');
    background.setAttribute('r', '47');
    background.setAttribute('class', 'wl-liquid-base');

    var surface = Math.max(2, Math.min(98, level));
    var path = completedRounds === 0
      ? 'M 0 100 H 100 V 100 Z'
      : 'M -100 ' + surface +
      ' Q -50 ' + (surface - 5) + ' 0 ' + surface +
      ' T 100 ' + surface + ' T 200 ' + surface +
      ' T 300 ' + surface + ' L 300 100 H -100 Z';
    water.setAttribute('d', path);
    water.setAttribute('class', 'wl-liquid-water');
    wave.setAttribute('d', path);
    wave.setAttribute('class', 'wl-liquid-wave');
    outline.setAttribute('cx', '50');
    outline.setAttribute('cy', '50');
    outline.setAttribute('r', '47');
    outline.setAttribute('class', 'wl-liquid-outline');

    liquid.append(background, water, wave);
    svg.append(clip, liquid, outline);
    return svg
  }

  function addLanguageChoice(language) {
    var button = document.createElement('button');
    var nativeName = document.createElement('span');
    var name = document.createElement('span');
    var progress = document.createElement('span');
    button.className = 'wl-choice';
    button.type = 'button';
    button.dataset.language = language.code;
    nativeName.className = 'wl-native';
    nativeName.textContent = language.nativeName;
    name.className = 'wl-name';
    name.textContent = language.name;
    progress.className = 'wl-progress';
    var completed = updateLanguageProgress(button, progress, language);
    button.append(createLiquidBadge(
      language,
      completed.ok ? completed.rounds.length : 0
    ), nativeName, name, progress);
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
