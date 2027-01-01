# WordLink

## Language data

To add a language, add `Data/<code>.json` with its language metadata and rounds. The
Pages workflow validates all language files and generates the menu catalog
automatically. To preview locally, run `node scripts/build-language-index.js`
before serving the repository root.

## Progress

WordLink saves the current round in browser `localStorage` separately for each
language and resumes from that round when learning starts again. Completed
rounds are tracked separately. Each rectangular language card fills from the
bottom with a wave showing the highest round reached, including the saved
current round. The card count and fill refresh as rounds are reached and when
localStorage changes in another tab or while the landing page is open. The
start screen shows the saved round and a Continue button. Clearing the browser's
site data resets this progress.

## Translation references

The vocabulary is curated for WordLink; dictionary entries were consulted for
comparison, not copied wholesale.

- **German:** [WikDict English–German](https://www.wikdict.com/) (CC BY-SA 4.0)
  was consulted as a reference. Its candidate translations were not used as
  final entries.
- **Arabic:** [FreeDict English–Arabic](https://freedict.org/),
  [Arabic WordNet 2.0](https://www.globalwordnet.org/arabic-wordnet/), and
  [Open Multilingual Wordnet's Arabic Wiktionary mappings](https://omwn.org/)
  were consulted for comparison; their entries were curated rather than
  imported. For romanization, [Arabic First Words](https://flawless.studio/arabic-first-words/words/)
  [Kalimah's MSA vocabulary](https://kalimah-center.com/msa-arabic-vocabulary/),
  and [Ummi Teaches Me Arabic](https://ummiteachesmearabic.com/arabic-words/)
  were consulted.
- **Persian romanization:** [ReadNative's Persian vocabulary](https://readnative.org/most-common-words/persian/)
  and [Learn Farsi's themed vocabulary](https://www.learn-farsi.com/words/)
  were consulted for common words and phrases.
- **Hindi romanization:** Hindi forms are based on the original curated dataset;
  [ICU's Devanagari–Latin transform](https://unicode-org.github.io/icu/userguide/transforms/general/)
  was used to repair inconsistent nasal spellings.
- No external dictionary source was recorded for the French or Spanish datasets.
