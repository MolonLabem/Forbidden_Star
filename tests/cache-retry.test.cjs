const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const [broken, error] of [
  ['data/rnb.json', /правила RNB/],
  ['data/render-profiles.json', /профили рендеринга/],
  ['data/prepared-templates.json', /манифест готовых шаблонов/]
]) {
  test('invalid ' + broken + ' is retried once without dropping valid requests', async () => {
    const responses = {
      'data/rnb.json': {schemaVersion: 1, cards: {}, factions: {}},
      'data/render-profiles.json': {schemaVersion: 1, profiles: {}},
      'data/prepared-templates.json': {schemaVersion: 1, assets: {}}
    };
    const calls = [];
    const site = vm.createContext({
      AbortController, setTimeout, clearTimeout,
      async fetch(url) {
        const invalid = url === broken && !calls.includes(url);
        calls.push(url);
        return {ok: true, text: async () => JSON.stringify(invalid ? {} : responses[url])};
      }
    });
    // Exercise the site's browser loaders. CommonJS preloads profiles from disk.
    for (const script of ['cache', 'modes', 'faction-data', 'catalog']) {
      const file = path.join(__dirname, '../page/script', script + '.js');
      vm.runInContext(fs.readFileSync(file, 'utf8'), site, {filename: file});
    }
    const load = broken === 'data/rnb.json' ? () => site.FSModes.load('rnb') : site.FSCatalog.loadProfiles;
    await assert.rejects(load(), error);
    await Promise.all([load(), load()]);
    await load();
    assert.equal(calls.filter(url => url === broken).length, 2);
    assert.equal(calls.length, broken === 'data/rnb.json' ? 2 : 3);
  });
}
