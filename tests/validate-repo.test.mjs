import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRepo } from '../scripts/validate-repo.mjs';

test('repository passes all structural, manifest, and documentation checks', () => {
  const { errors, stats } = validateRepo();
  assert.deepEqual(errors, []);
  assert.ok(stats.builtinSkills >= 17);
  assert.ok(stats.externalEntries >= 2);
  assert.ok(stats.checkedLinks > 0);
});
