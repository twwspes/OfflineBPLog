// A native SDK change may need a new OTA runtime without a new store version.
export const matchesReleaseRuntime = (
  appVersion: string,
  runtimeVersion: unknown,
) =>
  typeof runtimeVersion === 'string' &&
  (runtimeVersion === appVersion ||
    (runtimeVersion.startsWith(`${appVersion}-`) &&
      /^expo[1-9]\d*$/.test(runtimeVersion.slice(appVersion.length + 1))));
