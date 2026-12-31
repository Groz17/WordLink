const fs = require('node:fs');
const path = require('node:path');

const languageCodePattern = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const languageFields = [
  'code',
  'name',
  'nativeName',
  'title',
  'fontFamily',
  'description'
];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function buildLanguageIndex(dataDirectory, outputFile) {
  const files = fs.readdirSync(dataDirectory, { withFileTypes: true })
    .filter(function (entry) {
      return entry.isFile() && entry.name.endsWith('.json');
    })
    .map(function (entry) {
      return entry.name;
    })
    .sort();

  if (files.length === 0) {
    throw new Error('No language JSON files found in ' + dataDirectory);
  }

  const languages = files.map(function (fileName) {
    const code = path.basename(fileName, '.json');
    const filePath = path.join(dataDirectory, fileName);
    if (!languageCodePattern.test(code)) {
      throw new Error('Invalid language filename: ' + fileName);
    }

    let data;
    try {
      data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (error) {
      throw new Error('Could not parse ' + filePath + ': ' + error.message);
    }

    const language = data && data.language;
    if (!language || language.code !== code ||
        !languageFields.every(function (field) {
          return isNonEmptyString(language[field]);
        })) {
      throw new Error('Invalid language metadata in ' + filePath);
    }

    if (!Array.isArray(data.rounds) || data.rounds.length === 0 ||
        !data.rounds.every(function (round) {
          return round && isNonEmptyString(round.n) &&
            Array.isArray(round.p) && round.p.length > 0 &&
            round.p.every(function (pair) {
              return Array.isArray(pair) && pair.length === 3 &&
                pair.every(isNonEmptyString);
            });
        })) {
      throw new Error('Invalid rounds in ' + filePath);
    }

    const indexEntry = languageFields.reduce(function (item, field) {
      item[field] = language[field];
      return item;
    }, {});
    indexEntry.roundCount = data.rounds.length;
    return indexEntry;
  });

  fs.writeFileSync(outputFile, JSON.stringify(languages, null, 2) + '\n');
  return languages;
}

if (require.main === module) {
  const repositoryRoot = path.resolve(__dirname, '..');
  buildLanguageIndex(
    path.join(repositoryRoot, 'Data'),
    path.join(repositoryRoot, 'language-index.json')
  );
}

module.exports = { buildLanguageIndex };
