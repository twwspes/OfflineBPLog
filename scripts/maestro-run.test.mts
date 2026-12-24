import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';
import { test } from 'node:test';
import {
  maestroArgs,
  parseMaestroArgs,
  validateTestDevice,
} from './maestro-run.mts';

await test('Maestro requires an explicit virtual device and recognised suite', () => {
  assert.deepEqual(parseMaestroArgs(['smoke', '--device', 'emulator-5554']), {
    suite: 'smoke',
    device: 'emulator-5554',
  });
  assert.throws(() => parseMaestroArgs(['all']), /Usage/);
  assert.throws(
    () =>
      validateTestDevice('physical-device', () => {
        throw new Error('Device lookup should not be called');
      }),
    /Physical devices/,
  );
});

await test('Maestro verifies emulator and booted simulator before executing flows', () => {
  const udid = 'ABCD1234-ABCD-1234-ABCD-123456789ABC';
  assert.equal(
    validateTestDevice('emulator-5554', (program, args) => {
      assert.equal(program, 'adb');
      assert.deepEqual(args, ['-s', 'emulator-5554', 'get-state']);
      return 'device\n';
    }),
    'android',
  );
  assert.throws(
    () => validateTestDevice('emulator-5554', () => 'offline'),
    /Start the selected Android emulator/,
  );
  assert.equal(
    validateTestDevice(udid, (program, args) => {
      assert.equal(program, 'xcrun');
      assert.deepEqual(args, ['simctl', 'list', 'devices', 'booted', '-j']);
      return JSON.stringify({
        devices: { iOS: [{ udid, state: 'Booted' }] },
      });
    }),
    'ios',
  );
  assert.throws(
    () => validateTestDevice(udid, () => '{"devices":{}}'),
    /Start the selected iOS simulator/,
  );
});

await test('Maestro runs the chosen local flow, targeting only the specified device', () => {
  const results = resolve('maestro-results', 'test');
  assert.deepEqual(maestroArgs('records', 'emulator-5554', results), [
    '--device',
    'emulator-5554',
    'test',
    '.maestro/02-record-lifecycle.yaml',
    '--format',
    'JUNIT',
    '--output',
    resolve(results, 'report.xml'),
    '--debug-output',
    resolve(results, 'debug'),
  ]);
});
