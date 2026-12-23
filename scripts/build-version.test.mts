import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

await test('EAS owns production build numbering without incrementing preview or development builds', () => {
  const eas = JSON.parse(
    readFileSync(new URL('../eas.json', import.meta.url), 'utf8'),
  );
  assert.equal(eas.cli.appVersionSource, 'remote');
  assert.equal(eas.build.production.autoIncrement, true);
  for (const profile of ['preview', 'development']) {
    assert.ok(!eas.build[profile].autoIncrement);
  }
});
