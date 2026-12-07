# Expo SDK 58: local validation before release

BP Log uses Expo’s generated native projects. Work in a fresh checkout so
regeneration cannot erase manual changes in a developer’s existing `ios/` or
`android/` directory. Use a Node version allowed by `package.json`.

1. Run `npm ci`, `npx expo install --check`, `npx expo-doctor`,
   `npm run check`, and `npm test`.
2. Confirm the active Apple toolchain with `xcodebuild -version` and
   `xcrun --sdk iphoneos --show-sdk-version`. Regenerate with
   `npx expo prebuild --clean`, then run an iOS build (for example
   `npx expo run:ios --configuration Release`). Check launch and relaunch in
   Device Hub and verify the layout remains usable when its window is resized.
   Check the splash screen on a release build.
   The minimum supported iOS version is now 16.4.
3. Build Android for release as well as debug; SDK 58 enables R8 by default.
   Confirm the generated display-name resource and check that the app launches
   and renders charts in the release build. On both platforms check that the
   add/edit and date-filter modals open and dismiss correctly; applying or
   clearing a filter must return to the existing list, not open a second list.
4. On a dedicated simulator or emulator, save a synthetic reading (the blank
   form defaults to 113/79, pulse 63). Quit and relaunch, then verify all three
   values in the saved row. Use a second device state for an install-over test:
   save the row in an SDK 55 build, install SDK 58 without uninstalling or
   resetting app data, then confirm the same row is still present. Do not use
   real readings. Open charts, and separately import and re-export the
   built-in sample XLSX.
5. Before sending any build to a store, confirm the build numbers are unused.
   The package/store version and bundle identifiers are unchanged.
   The Expo Updates runtime is `2.7.0-expo58`, distinct from SDK 55’s
   `2.7.0`. Confirm the intended EAS channel before publishing any update;
   this upgrade does not change the existing channel or submit a build.

References: [Expo upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/),
[SDK 58 changes](https://expo.dev/blog/how-to-upgrade-to-sdk-58),
[React Navigation 7 migration](https://reactnavigation.org/docs/upgrading-from-6.x/),
[Expo Updates runtime versions](https://docs.expo.dev/eas-update/runtime-versions/).
