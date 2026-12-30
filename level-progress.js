(function (root) {
  var keyPrefix = 'wordlink.currentRound.';

  function load(languageCode, roundCount) {
    try {
      var saved = root.localStorage.getItem(keyPrefix + languageCode);
      if (saved === null) return { round: 0, ok: true };

      var round = Number(saved);
      if (!/^(0|[1-9]\d*)$/.test(saved) ||
          !Number.isSafeInteger(round) || round >= roundCount) {
        return { round: 0, ok: true };
      }
      return { round: round, ok: true };
    } catch (error) {
      return { round: 0, ok: false };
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

  root.WordLinkProgress = {
    load: load,
    save: save
  };
})(window);
