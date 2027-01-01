(function (root) {
  var keyPrefix = 'wordlink.currentRound.';
  var completedKeyPrefix = 'wordlink.completedRounds.';

  function load(languageCode, roundCount) {
    try {
      var saved = root.localStorage.getItem(keyPrefix + languageCode);
      if (saved === null) return { round: 0, ok: true, hasProgress: false };

      var round = Number(saved);
      if (!/^(0|[1-9]\d*)$/.test(saved) ||
          !Number.isSafeInteger(round) || round >= roundCount) {
        return { round: 0, ok: true, hasProgress: false };
      }
      return { round: round, ok: true, hasProgress: true };
    } catch (error) {
      return { round: 0, ok: false, hasProgress: false };
    }
  }

  function save(languageCode, round) {
    try {
      root.localStorage.setItem(keyPrefix + languageCode, String(round));
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadCompleted(languageCode, roundCount) {
    try {
      var saved = root.localStorage.getItem(completedKeyPrefix + languageCode);
      if (saved === null) return { rounds: [], ok: true };

      var rounds = JSON.parse(saved);
      if (!Array.isArray(rounds) ||
          !rounds.every(function (round) {
            return Number.isSafeInteger(round) && round >= 0 && round < roundCount;
          })) {
        return { rounds: [], ok: true };
      }
      return { rounds: Array.from(new Set(rounds)), ok: true };
    } catch (error) {
      return { rounds: [], ok: false };
    }
  }

  function markCompleted(languageCode, round, roundCount) {
    if (!Number.isSafeInteger(round) || round < 0 || round >= roundCount) {
      return false;
    }
    var completed = loadCompleted(languageCode, roundCount);
    if (!completed.ok) return false;
    if (completed.rounds.indexOf(round) === -1) completed.rounds.push(round);
    completed.rounds.sort(function (a, b) {
      return a - b;
    });
    try {
      root.localStorage.setItem(
        completedKeyPrefix + languageCode,
        JSON.stringify(completed.rounds)
      );
      return true;
    } catch (error) {
      return false;
    }
  }

  root.WordLinkProgress = {
    load: load,
    save: save,
    loadCompleted: loadCompleted,
    markCompleted: markCompleted
  };
})(window);
