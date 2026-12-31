const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { buildLanguageIndex } = require('../scripts/build-language-index');

function createLanguage(code, name) {
  return {
    language: {
      code,
      name,
      nativeName: name,
      title: name + ' Link',
      fontFamily: 'Outfit',
      description: 'Learn ' + name
    },
    rounds: [{ n: 'Basics', p: [['word', 'meaning', 'translation']] }]
  };
}

test('discovers every language JSON file and generates its menu catalog', function (t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wordlink-languages-'));
  const dataDirectory = path.join(root, 'Data');
  const outputFile = path.join(root, 'language-index.json');
  fs.mkdirSync(dataDirectory);
  t.after(function () {
    fs.rmSync(root, { recursive: true, force: true });
  });

  ['bn', 'xy'].forEach(function (code) {
    fs.writeFileSync(
      path.join(dataDirectory, code + '.json'),
      JSON.stringify(createLanguage(code, code.toUpperCase()))
    );
  });

  const languages = buildLanguageIndex(dataDirectory, outputFile);
  assert.deepEqual(languages.map(function (language) {
    return language.code;
  }), ['bn', 'xy']);
  assert.deepEqual(languages.map(function (language) {
    return language.roundCount;
  }), [1, 1]);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(outputFile, 'utf8')),
    languages
  );
});
