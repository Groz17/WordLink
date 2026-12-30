# WordLink

## Language data

To add a language, add `Data/<code>.json` with its language metadata and rounds. The
Pages workflow validates all language files and generates the menu catalog
automatically. To preview locally, run `node scripts/build-language-index.js`
before serving the repository root.

## Progress

WordLink saves the current round in browser `localStorage` separately for each
language and resumes from that round when learning starts again. Clearing the
browser's site data resets this progress.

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
  imported.
- No external dictionary source was recorded for the French, Spanish, or
  Persian datasets.
