const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const dataDirectory = path.join(__dirname, '..', 'Data');
const template = JSON.parse(
  fs.readFileSync(path.join(dataDirectory, 'bn.json'), 'utf8')
);

test('all language datasets contain 200 aligned, complete rounds', function () {
  const files = fs.readdirSync(dataDirectory)
    .filter(function (fileName) {
      return fileName.endsWith('.json');
    })
    .sort();

  files.forEach(function (fileName) {
    const data = JSON.parse(
      fs.readFileSync(path.join(dataDirectory, fileName), 'utf8')
    );
    const code = path.basename(fileName, '.json');

    assert.equal(data.language.code, code, fileName + ' language code');
    assert.equal(data.rounds.length, 200, fileName + ' round count');
    assert.deepEqual(
      data.rounds.map(function (round) {
        return round.n;
      }),
      template.rounds.map(function (round) {
        return round.n;
      }),
      fileName + ' round names'
    );

    data.rounds.forEach(function (round, roundIndex) {
      assert.equal(round.p.length, 6, fileName + ' pairs in round ' + roundIndex);
      round.p.forEach(function (pair, pairIndex) {
        assert.equal(pair.length, 3, fileName + ' triple shape');
        pair.forEach(function (value) {
          assert.equal(typeof value, 'string');
          assert.ok(value.trim().length > 0, fileName + ' nonempty values');
        });
        const expectedTerm = code === 'hi' &&
          roundIndex === 111 && pairIndex === 0
          ? 'Hindi'
          : template.rounds[roundIndex].p[pairIndex][2];
        assert.equal(pair[2], expectedTerm, fileName + ' English term alignment');
      });
    });
  });
});
