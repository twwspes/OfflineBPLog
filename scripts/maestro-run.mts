import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const flows = {
  all: '.maestro',
  smoke: '.maestro/01-navigation.yaml',
  records: '.maestro/02-record-lifecycle.yaml',
  export: '.maestro/03-log-export.yaml',
} as const;

type Suite = keyof typeof flows;
type Platform = 'android' | 'ios';
type RunCommand = (program: string, args: string[]) => string;

export const parseMaestroArgs = (args: string[]) => {
  const [suite, flag, device, ...rest] = args;
  if (
    !suite ||
    !Object.hasOwn(flows, suite) ||
    flag !== '--device' ||
    !device ||
    rest.length
  ) {
    throw new Error(
      'Usage: npm run test:e2e[:smoke|:records|:export] -- --device <iOS-simulator-UUID|Android-AVD-name|ADB-emulator-serial>',
    );
  }
  return { suite: suite as Suite, device };
};

export const validateTestDevice = (
  device: string,
  run: RunCommand,
): { platform: Platform; id: string } => {
  if (/^emulator-\d+$/.test(device)) {
    if (run('adb', ['-s', device, 'get-state']).trim() !== 'device') {
      throw new Error('Start the selected Android emulator first.');
    }
    return { platform: 'android', id: device };
  }
  if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(device)) {
    const result = JSON.parse(
      run('xcrun', ['simctl', 'list', 'devices', 'booted', '-j']),
    ) as { devices: Record<string, { udid: string; state: string }[]> };
    if (
      Object.values(result.devices)
        .flat()
        .some(
          (simulator) =>
            simulator.udid.toLowerCase() === device.toLowerCase() &&
            simulator.state === 'Booted',
        )
    ) {
      return { platform: 'ios', id: device };
    }
    throw new Error('Start the selected iOS simulator first.');
  }
  const matches = run('adb', ['devices'])
    .split(/\r?\n/)
    .flatMap((line) => {
      const [serial, state] = line.trim().split(/\s+/);
      return /^emulator-\d+$/.test(serial) && state === 'device'
        ? [serial]
        : [];
    })
    .filter((serial) => {
      const [name] = run('adb', ['-s', serial, 'emu', 'avd', 'name']).split(
        /\r?\n/,
      );
      return name === device;
    });

  if (matches.length > 1) {
    throw new Error(
      `Multiple running emulators are named "${device}". Use their ADB serials to select one: ${matches.join(', ')}.`,
    );
  }
  if (!matches.length) {
    throw new Error(
      `No running Android emulator named "${device}". Start it first, or pass its ADB serial. Physical devices are not supported.`,
    );
  }
  return { platform: 'android', id: matches[0] };
};

export const maestroArgs = (suite: Suite, device: string, results: string) => [
  '--device',
  device,
  'test',
  flows[suite],
  '--format',
  'JUNIT',
  '--output',
  resolve(results, 'report.xml'),
  '--debug-output',
  resolve(results, 'debug'),
];

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const { suite, device } = parseMaestroArgs(process.argv.slice(2));
    const { platform, id } = validateTestDevice(device, (program, args) =>
      execFileSync(program, args, { encoding: 'utf8' }),
    );
    const results = resolve(
      root,
      'maestro-results',
      suite + '-' + new Date().toISOString().replace(/[:.]/g, '-'),
    );
    mkdirSync(results, { recursive: true });
    console.log(`Running ${suite} on ${platform} ${id}; artifacts: ${results}`);
    const result = spawnSync('maestro', maestroArgs(suite, id, results), {
      cwd: root,
      stdio: 'inherit',
      env: {
        ...process.env,
        MAESTRO_CLI_NO_ANALYTICS: 'true',
        MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: 'true',
      },
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : 'Maestro execution failed.',
    );
    process.exitCode = 1;
  }
}
